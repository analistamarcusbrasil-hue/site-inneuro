# Flow Contract — autenticação do Portal Guardian

Revisão Gate0 em02/12/2026; base a6dddce5bf5ba2679a00a624c545958edcb14abe.
Complementa portal-guardian.md. Escopo desta entrega: candidato local, sem publicar.

## PROBLEMA
Chamada real usa chave secreta nova, mas a função exige estrutura JWT antiga e
rejeita a chamada com401. Não remover autenticação para contornar o erro.

## ATOR
Backend autorizado do cron Vercel; operador responsável pela implantação futura.

## OBJETIVO
Autenticar identidade de serviço válida antes de qualquer consulta ou mutação.

## ENTRADA
POST de servidor, credencial secreta válida do projeto no cabeçalho apikey.

## PRÉ-CONDIÇÕES
Segredo existente nomeado default, provisionado pelo Supabase; autorização de
publicação futura separada. Antes de publicar, colocar Vercel em simulação,
confirmar switches destrutivos desativados e impedir otimizador no backend.
Nenhuma nova chave, concessão ou exposição de segredo faz parte desta preparação.

## ESTADO INICIAL
Pedido não autenticado, sem execução ou acesso ao banco/Storage.

## FLUXO PRINCIPAL
Validar método; autenticar serviço; verificar configuração; executar fluxo
existente. Chamada sem autorização nunca cria job ou cliente privilegiado.

## FLUXOS ALTERNATIVOS
Credencial ausente, inválida, de usuário, pública ou revogada:401 sem efeitos.
Configuração de ambiente incompleta:falha fechada, sem reutilizar sucesso.

## ESTADOS
RECEIVED, METHOD_DENIED, UNAUTHORIZED, AUTHENTICATED, JOB_EXISTING_FLOW.

## TRANSIÇÕES
RECEIVED → métodoPOST → autenticação → AUTHENTICATED → fluxo existente.
RECEIVED → método indevido → METHOD_DENIED; credencial inválida → UNAUTHORIZED.

| FROM | ACTION | TO | ALLOWED ROLE | CONFIRM? | REVERSIBLE? |
| --- | --- | --- | --- | --- | --- |
|RECEIVED|validar credencial|AUTHENTICATED|serviço autorizado|não|sem mutação|
|RECEIVED|rejeitar credencial|UNAUTHORIZED|qualquer chamada inválida|não|sem mutação|
|AUTHENTICATED|iniciar job|fluxo existente|serviço autorizado|governado pelo runbook|purge irreversível exige backup|

## SOURCE OF TRUTH
Identidades provisionadas pelo Supabase; configurações/jobs/tabelas existentes
continuam fonte de verdade operacional. Não confiar em claims apenas decodificados.

## REGRAS DE FILA
Filtros, retenção, claims, expiração e tentativas existentes preservados.

## PERMISSÕES
Somente chave secreta válida nomeada default; não aceitar toda chave por prefixo,
wildcard, chave pública, JWT de usuário ou JWT forjado. Segredo somente no backend.

## CONFIRMAÇÕES
Implementação local autorizada pela continuação. Publicação/ativação/descarte não
incluídos. Aprovação de descarte deve considerar lote e preservação INNEURO.

## AUDITORIA
Erros sanitizados, sem valor/prefixo individual de chave, CPF, caminhos ou conteúdo.
Não criar job para pedido rejeitado; histórico de simulação válida continua existente.

## FEEDBACK
401 para autenticação inválida,405 para método, erro sanitizado de configuração;
sucesso do handler preserva contrato atual. Não afirmar correção hospedada por teste local.

## ERROS
Queda/ambiente inválido falham fechados. Não repetir exclusões para testar auth.

## EMPTY STATE
Nenhuma fila/objeto novo. Job válido sem candidatos preserva resposta existente.

## CONCORRÊNCIA
Autenticação não concede lease. Concorrência e idempotência continuam nos claims
SQL. Requisições inválidas paralelas não abrem banco nem Storage.

## RESPONSIVIDADE
Fluxo servidor-servidor; sem mudança visual, mobile/teclado não se aplicam.

## CRITÉRIOS DE ACEITE
Testar credencial válida, ausente, pública, revogada/errada, JWT de usuário e JWT
forjado; método; configuração ausente; nenhuma I/O indevida. Cron envia chave no
cabeçalho adequado; proteção autenticada existe ao substituir verificação JWT.
Tipos, lint, testes e build locais; prova hospedada posterior em modo simulação.

## REDUNDÂNCIAS ENCONTRADAS
HIGH: parser manual de claims confunde formato com identidade e rejeita chave
nova. HIGH: ligar auth de rotina ativa pode disparar purge/otimizador; implantação
futura deve começar com capacidades desativadas e observar simulação.

## SIMPLIFICATION REPORT
Antes/depois:uma chamada cron e nenhuma interação humana adicional por rodada.
Nenhum status, fila, formulário, confirmação de usuário ou workflow duplicado.

## IMPACT ANALYSIS
Frontend/relatórios/banco/dados/migrações:sem alteração. Backend/integração:
autenticação e cabeçalho de serviço. Permissões:identidade secreta verificada,
sem autorização por payload decodificado. Auditoria:respostas sanitizadas.
Compatibilidade:cron e Edge devem migrar juntos em janela de simulação; clientes
legadosJWT não fazem parte do novo contrato. Rollback exige restaurar pacote
anterior e manter capacidades desligadas; nunca reativar para provar rollback.

## Storage & Retention Review
Mantidos bucket scheduling-documents e referências storage_path/preview_storage_path,
documentos sensíveis de agendamento sob responsável INNEURO, sem armazenamento novo,
MIME/tamanho/retention_due_at/status visual alterados. Remoção permanece pela API,
falhas/retry/ausentes/órfãos conforme contrato existente. Nenhum documento acessado.
Simulação sem mutações já feita no controle Kátia; backup INNEURO não comprovado.
Parada/rollback de publicação futura exigem preservar claims/histórico e switches
desligados. Mudança desta etapa não altera o ciclo de arquivos.

## RESULTADO
APPROVED WITH CONDITIONS

## IMPLEMENTATION HANDOFF
Preparar candidato local e testes do limite de autenticação; preservar regras,
dados e interface. Não publicar nem mudar ambiente real nesta etapa. Validar todos
os casos de negação sem I/O e sucesso em fixture isolada. Condição de implantação
é simulação/limpeza/otimizador desativados e autorização concreta posterior.
