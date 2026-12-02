# Varredura de metadados — revisão Gate0 de02/12/2026

## Evidências e problema

Implantação650a333/Edge4 autenticou o teste, criou job dry_run=true em14:15:06UTC,
mas worker encerrou com EarlyDrop e o job não finalizou. CPU reportada35ms não
indica estouroCPU. A causa exata do encerramento não foi provada; scanner atual
faz listagens recursivas sequenciais. Inventário atual:478pastas de currículos,
347pastas de documentos e1de mídias, além dos níveis superiores. Não repetir
ativação/purge para investigar. Tentativa interrompida preservada como FAILED.

## Contrato complementar

Ator:backend autenticado Guardian. Objetivo:completar diagnóstico de Storage dentro
do orçamento da requisição. Entrada/saída/permissão/RPC/retention/lote atuais.
Estado inicial:job válido; fluxo:lista páginas de metadados com concorrência
limitada, classifica apenas inventário completo e finaliza; erro/limite/timeout:
interrompe varredura e registra falha sanitizada, sem declarar sucesso parcial.
Mesmos estados RUNNING/SUCCESS/PARTIAL/FAILED e mesma fonte de verdade jobs/Storage.

Máximo8listagens simultâneas por bucket, buckets ainda sequenciais. Preservar
paginação1000, limite5000objetos e profundidade8. Limite atingido sem inventário
completo falha fechado. Orçamento35s para varredura, HTTP8s por chamada, com tempo
para persistir falha antes do limite60s da Vercel. Não aumentar plano/limites.
Erro/resultado sem caminhos, conteúdo, nomes de pessoas, chave ou tokens.

Nenhuma ação visual/novo status, aprovação de descarte, permissão ou arquivo
armazenado. Storage API permanece a fonte física; somente listagens, sem downloads.
Auditoria mantém tentativas anteriores e não zera livro de jobs. Idempotência e
claims SQL existentes não mudam. Concorrência apenas de leituras de metadados,
não do purge. Mobile/teclado não se aplicam à execução de backend.

Impacto:orquestração de rede no scanner e timeout do cliente; sem SQL/migração,
mudança de bucket, MIME, retenção, destinatário ou caminho arbitrário do chamador.
Qualquer classificação/escrita existente só acontece após inventário completo;
modo real continua desabilitado por configuração autorizada.

Gate0:APPROVED WITH CONDITIONS. Implementação corretiva necessária à validação
autorizada, com switches desligados e simulação. Testar árvore semelhante à real,
concorrência limitada,paginação,erros/limites,deadline e negação semI/O; repetir
suítes/tipos/lint/build e testar no Edge antes de publicar. Conclusão exige job
hospedado de simulação terminado e inventário/purge preservados. Se falhar, manter
falha, não apagar/recriar dados. Rollback restaura código mantendo modo seguro.
