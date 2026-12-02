# Correção de autenticação — candidato local de02/12/2026

Base a6dddce5bf5ba2679a00a624c545958edcb14abe, sem commit/push/deploy nesta
preparação. Contrato: product-flows/portal-guardian-auth.md.

## Diagnóstico e escopo

Chamada real02/12 06:59:46UTC usa chave secreta nova, chega à versão3 e recebe401.
Parser antigo exige três partesJWT e nunca aceita esse formato. Painel confirma
chave existente nomeada default, prefixo mascarado compatível com o chamador;
nenhum valor revelado, copiado ou trocado. Não é diagnóstico de todos os erros
históricos ou prova da configuração Vercel atual.

Caller passa chave existente em apikey. Edge usa @supabase/server1.10.0 e modo
secret, que valida default contra o ambiente Supabase antes de obter o cliente
administrativo. Chave pública/usuário/prefixo/claim decodificado não autorizam.
Dependência direta exata no npm e Deno, lock npm atualizado sem upgrades existentes.
Não há mudança em SQL, retenção, dados, lote ou otimizador.

## Publicação futura coordenada — não executada

Auditoria inicial identificou17 pacotes afetados (2críticos,7altos,8moderados),
anteriores à correção de autenticação. Na continuação local, dependências foram
corrigidas e audit retornou zero achados. Ver dependency-security-2026-12-02.md.
Essa validação local não substitui aprovação de publicação/homologação hospedada.

1. Obter autorização específica para publicar e operar somente em simulação.
2. Registrar deployment/código/configuração atuais sem valores secretos. Confirmar
   projeto Vercel vinculado ao INNEURO e chave default existente; não transferir
   credencial do navegador ou criar acesso novo.
3. Antes da correção remota, colocar PORTAL_GUARDIAN_EXECUTION_MODE diferente de
   active na Vercel e deixar switches auto_close_enabled, auto_purge_enabled,
   resume_optimizer_enabled e orphan_cleanup_enabled desligados. Confirmar que
   configuração já atingiu o deployment; ambiente alterado pode exigir redeploy.
   Não usar cron Run ou endpoint para descobrir se ainda está ativo.
4. Publicar Edge autenticada e caller apikey como mudança coordenada. verify_jwt
   false isolado nunca é correção: validação secret precisa estar no mesmo pacote.
   Falha intermediária deve negar acesso; não fazer fallback público/por prefixo.
5. Confirmar negações sem novo job. Simulação autorizada cria histórico, não é
   leitura pura. Confirmar resposta dryRun=true, zero exclusões/otimizações e
   persistência do job; conferir novamente inventário e referências.
6. Deixar o modo simulação e switches desligados ao terminar. Ativação de purge,
   retomada do otimizador e descarte dos506 documentos ficam fora dessa autorização.
   Exigem preservação/backup INNEURO e aprovação do lote atual.

## Parada e rollback

Manter simulação e switches desligados, preservar jobs/claims/metadados. Repor
pacote/configuração anterior de forma coordenada se auth falhar. Reversão pode
retornar401, mas não deve habilitar purge ou resetar estado. Arquivos já excluídos
não voltam por rollback de código; esta preparação não excluiu nenhum.

## Validação e limites

Baseline246 testes, lint/tipos/build; candidato258 testes, incluindo12 casos de
autenticação/falha, lint/tipos/build aprovados. Bundle e cinco requisições no
runtime Edge1.74.3 com credenciais fictícias aprovados; I/O de banco/Storage da
fixture é substituída localmente. Não comprova validação de chaves ou jobs no
ambiente hospedado, jornada humana, cobertura contínua ou economia efetiva.

Referências: [auth de serviço](https://supabase.com/docs/guides/functions/auth),
[ambiente provisionado](https://supabase.com/docs/guides/functions/secrets).
