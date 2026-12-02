# Dependências — revisão de segurança de02/12/2026

Complementa o contrato portal-guardian-auth.md. Preparação local autorizada por
Marcus; não inclui publicação, acesso a documentos, env de produção ou envios.

## Revisão antes da alteração

Problema:17 pacotes afetados no audit, com2críticos/7altos/8moderados, anteriores
ao candidato de autenticação. Ator:manutenção do backend. Objetivo:retirar os
achados mantendo estados, validações de negócio, URLs, destinatários e retenção.
Não há nova entrada, fila, estado, transição, permissão, confirmação ou interface.
Fontes de verdade continuam banco/contratos existentes; lock define dependências.

Impacto:NextSSR/cache/rotas, parserSMTP e validação Zod; ferramentas de lint/build
e dependências transitivas. Node22.23.3 e React19.2.7 atuais atendem aos requisitos
das versões escolhidas. Sem migração de banco, novo upload ou ciclo de arquivos.
Erro/interrupção será falha de validação local, sem deploy automático. Concorrência
e auditoria do Guardian não mudam. Responsividade/teclado não têm fluxo novo.

Gate0:APPROVED WITH CONDITIONS para atualização local. Preservar código funcional,
não usar audit fix --force, conferir dependências transitivas, repetir258 testes,
lint/tipos/build, compararHTTP local e reauditar o lock. Não publicar com achado
crítico/alto pendente; zeroaudit também não substitui homologação hospedada/humana.

## Baseline

BaseGit a6dddce5bf5ba2679a00a624c545958edcb14abe mais candidato auth anterior.
Repetição de258 testes, lint/tipos/build e10GETs contra build de produção local
aprovada. Testes usam fixtures/dublês/serialização localSMTP; nenhuma mensagem real.
Jornadas autenticadas com banco INNEURO real não foram exercitadas nem aprovadas.

## Plano

Next16.3.1→16.4.6; Nodemailer9.0.5→10.1.4; Zod4.4.3→4.6.6, versões exatas.
Alinhar eslint-config-next16.4.6. Atualizar transitivas vulneráveis dentro das
faixas compatíveis; se faixa antiga impedir correção, registrar override específico
e validar o consumidor. Não atualizar bibliotecas de negócio sem necessidade.

## Ajuste de compatibilidade

Primeira validação após atualização:258 testes, tipos e build aprovados; lint
encontrou uma regra nova de navegação interna em admin-password-setup. Revisão
complementar no contrato de usuários aprovada antes da correção. Navegação após
updateUser bem-sucedido usa useRouter.push/refresh; falhas e validações mantidas.
Nenhuma regra de lint desligada ou limite de avisos relaxado.

## Resultado local

Next16.4.6, Nodemailer10.1.4 e Zod4.6.6 fixados; eslint-config-next16.4.6 alinhado.
Transitivas corrigidas por audit fix compatível, sem force/override novo. Incluem
cross-spawn7.1.2, sharp0.35.6, js-yaml4.3.2 e source-map-js1.3.0. Node/React,
SQL, agenda, retenção, tamanho de lote e destinatários preservados.

Audit final:zero info/low/moderate/high/critical.258 testes, lint sem avisos,
tipos e build aprovados após ajuste de navegação. DezGETs locais de build de
produção preservaram status, redirecionamentos e cabeçalhos, incluindo401 do cron
sem credencial e proteção das páginas administrativas. Verificação usa aplicação
sem credenciais reais; jornadas autenticadas/hospedadas não são aprovadas por ela.

Não houve commit/push/deploy no INNEURO, alteração de segredos/switches/cron, envio
externo, acesso a documentos ou exclusão. Próxima etapa:autorização específica
para implantação coordenada em simulação, com capacidades destrutivas desligadas.
