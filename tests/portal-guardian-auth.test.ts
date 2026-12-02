import assert from "node:assert/strict";
import { after, beforeEach, test } from "node:test";

type Handler = (request: Request) => Promise<Response>;
const secret = "sb_secret_fixture_" + "a".repeat(32);
const publishable = "sb_publishable_fixture_" + "b".repeat(32);
const fixtureUrl = "https://guardian-fixture.invalid";
const fixtureRun = "00000000-0000-4000-8000-000000000001";
const names = [
  "SUPABASE_URL",
  "SUPABASE_SECRET_KEYS",
  "SUPABASE_PUBLISHABLE_KEYS",
  "SUPABASE_JWKS",
  "SUPABASE_SECRET_KEY",
  "SUPABASE_SERVICE_ROLE_KEY",
];
const saved = new Map(names.map((name) => [name, process.env[name]]));
const savedFetch = globalThis.fetch;
const runtime = globalThis as unknown as {
  Deno?: {
    env: { get(name: string): string | undefined };
    serve(handler: Handler): void;
  };
};
const savedDeno = runtime.Deno;
let handler: Handler;
let calls: Array<{ method: string; path: string; body: unknown }> = [];
let failLifecycle = false;
runtime.Deno = {
  env: { get: (name) => process.env[name] },
  serve: (value) => {
    handler = value;
  },
};
globalThis.fetch = async (input, init) => {
  const request = new Request(input, init);
  const url = new URL(request.url);
  assert.equal(
    url.origin,
    fixtureUrl,
    "nenhum acesso externo permitido pela fixture",
  );
  const body =
    request.method === "GET" ? null : JSON.parse(await request.text());
  calls.push({ method: request.method, path: url.pathname, body });
  let payload: unknown = [];
  let status = 200;
  if (url.pathname.endsWith("/portal_guardian_begin_job")) payload = fixtureRun;
  else if (url.pathname.endsWith("/portal_guardian_run_scheduling")) {
    if (failLifecycle) {
      status = 503;
      payload = { code: "fixture_unavailable" };
    } else payload = { eligible: 0, closed: 0 };
  } else if (url.pathname.endsWith("/portal_guardian_finish_job"))
    payload = true;
  else if (url.pathname === "/rest/v1/portal_guardian_settings")
    payload = { orphan_observation_days: 7 };
  return new Response(JSON.stringify(payload), {
    status,
    headers: { "content-type": "application/json" },
  });
};
await import("../supabase/functions/portal-guardian/index");

beforeEach(() => {
  calls = [];
  failLifecycle = false;
  for (const name of names) delete process.env[name];
  process.env.SUPABASE_URL = fixtureUrl;
  process.env.SUPABASE_SECRET_KEYS = JSON.stringify({
    default: secret,
    another: secret + "_other",
  });
  process.env.SUPABASE_PUBLISHABLE_KEYS = JSON.stringify({
    default: publishable,
  });
});
after(() => {
  globalThis.fetch = savedFetch;
  if (savedDeno) runtime.Deno = savedDeno;
  else delete runtime.Deno;
  for (const [name, value] of saved) {
    if (value === undefined) delete process.env[name];
    else process.env[name] = value;
  }
});
function request(headers: Record<string, string> = {}, method = "POST") {
  return new Request("https://caller-fixture.invalid/guardian", {
    method,
    headers,
    ...(method === "POST"
      ? { body: JSON.stringify({ dryRun: true, batchSize: 1 }) }
      : {}),
  });
}
async function denied(headers: Record<string, string>) {
  const response = await handler(request(headers));
  assert.equal(response.status, 401);
  assert.deepEqual(await response.json(), { error: "UNAUTHORIZED" });
  assert.equal(calls.length, 0, "rejeição anterior a banco/Storage/job");
  assert.match(response.headers.get("cache-control") ?? "", /no-store/);
}
test("chave sb_secret default válida executa simulação isolada sem excluir arquivos", async () => {
  const response = await handler(request({ apikey: secret }));
  assert.equal(response.status, 200);
  const result = await response.json();
  assert.equal(result.dryRun, true);
  assert.equal(result.runId, fixtureRun);
  assert.equal(result.bytesFreed, 0);
  assert.equal(
    calls.some((c) => c.path.endsWith("/portal_guardian_begin_job")),
    true,
  );
  assert.equal(
    calls.some((c) => c.path.endsWith("/portal_guardian_finish_job")),
    true,
  );
  assert.equal(
    calls.some((c) => c.method === "DELETE"),
    false,
  );
  for (const call of calls.filter((c) =>
    /begin_job|run_scheduling|claim_scheduling_documents/.test(c.path),
  )) {
    assert.equal((call.body as { p_dry_run: boolean }).p_dry_run, true);
  }
});
test("sem credencial nega antes de qualquer I/O", () => denied({}));
test("chave pública não autentica serviço", () =>
  denied({ apikey: publishable }));
test("prefixo sb_secret sem valor válido não autentica", () =>
  denied({ apikey: "sb_secret_forged" }));
test("chave de outro nome não amplia escopo default", () =>
  denied({ apikey: secret + "_other" }));
test("chave revogada deixa de autenticar", async () => {
  process.env.SUPABASE_SECRET_KEYS = JSON.stringify({
    default: secret + "_rotated",
  });
  await denied({ apikey: secret });
});
test("JWT de usuário não autentica serviço", () =>
  denied({
    authorization:
      "Bearer eyJhbGciOiJub25lIn0.eyJyb2xlIjoiYXV0aGVudGljYXRlZCJ9.",
  }));
test("JWT service_role forjado não autentica por claims decodificados", () => {
  const forged = Buffer.from(
    JSON.stringify({ role: "service_role", exp: 4102444800 }),
  ).toString("base64url");
  return denied({
    authorization: "Bearer eyJhbGciOiJub25lIn0." + forged + ".",
  });
});
test("método indevido é405 antes de qualquer I/O", async () => {
  const response = await handler(request({ apikey: secret }, "GET"));
  assert.equal(response.status, 405);
  assert.equal(calls.length, 0);
});
test("configuração sem chaves falha fechada e sanitizada", async () => {
  process.env.SUPABASE_SECRET_KEYS = "{}";
  const response = await handler(request({ apikey: secret }));
  assert.equal(response.status, 503);
  assert.deepEqual(await response.json(), { error: "GUARDIAN_NOT_CONFIGURED" });
  assert.equal(calls.length, 0);
});
test("configuração inválida não vaza chave ou detalhes do provedor", async () => {
  process.env.SUPABASE_SECRET_KEYS = "{invalid";
  const response = await handler(request({ apikey: secret }));
  assert.equal(response.status, 503);
  assert.equal((await response.text()).includes(secret), false);
  assert.equal(calls.length, 0);
});
test("falha após autenticação preserva resposta sanitizada e não exclui", async () => {
  failLifecycle = true;
  const response = await handler(request({ apikey: secret }));
  assert.equal(response.status, 500);
  assert.deepEqual(await response.json(), {
    error: "GUARDIAN_JOB_FAILED",
    runId: fixtureRun,
  });
  assert.equal(
    calls.some((c) => c.method === "DELETE"),
    false,
  );
  assert.equal(
    calls.some((c) => c.path.endsWith("/portal_guardian_finish_job")),
    true,
  );
});
