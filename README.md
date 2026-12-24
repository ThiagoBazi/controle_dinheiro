# Nosso Dinheiro · versão 15

Atualização do projeto existente. Comece aqui. Os demais guias e scripts antigos ficam como referência histórica.

## Atualizar com segurança

1. Guarde o ZIP anterior, faça backup do banco no Supabase e exporte seus dados no menu. O JSON é uma cópia para consulta, não restaura o banco inteiro.
2. No projeto Supabase que o site já usa, abra SQL Editor → New query. Revise e execute apenas ATIVAR_V15.sql. Cria nd_plan com políticas de acesso e acrescenta nd_ref e nd_split em expenses. Não recria o banco nem altera funções do WhatsApp. Presume a estrutura existente com IDs UUID. Se ocorrer erro, guarde a mensagem e pare. Não execute as migrações antigas.
3. Descompacte o ZIP. No GitHub, na raiz do projeto atual, atualize index.html, painel.css, painel.js, manifest.webmanifest, privacidade.html e sw.js juntos. Pode guardar também os arquivos de documentação e o código novo. Não envie o ZIP como arquivo do site. Mantenha o fluxo do GitHub Pages existente. Após publicar, recarregue a página duas vezes e confira a aba Planos.
4. Use o mesmo login de antes. Confira seu saldo e o extrato antes de lançar novos valores. No celular, use a opção do navegador de adicionar à tela inicial. O acesso ao banco exige internet.
5. Não publique novamente dynamic-action nem whatsapp-webhook. A cópia antiga no ZIP original pode diferir da função que você corrigiu diretamente no Supabase. Não sobrescreva a função que funciona.

## Primeiros passos

- Em Início, registre Meu salário e configure o dia em que recebe. Essa preferência e o tema são locais. O salário informado vale para o mês atual. O saldo livre considera entradas menos gastos pagos, pendências antigas em aberto e, no seu perfil, agenda pessoal vencida ou a vencer até o fim do mês. A projeção extrapola a média diária de gastos já pagos, inclusive contas pontuais. É uma estimativa.
- Novo gasto registra imediatamente. Para programar, use Planos → Agendar conta e escolha o número de meses, de 1 a 120. A agenda calcula as ocorrências ao abrir o app. Marque Pagar quando o dinheiro sair. Não cadastre a mesma despesa também em A pagar ou pelo WhatsApp. A opção A pagar tradicional ainda cria uma pendência sem data. O calendário sinaliza vencimentos dentro do app, sem notificações externas.
- Em Planos, adicione um cartão por apelido. Informe limite, fechamento e vencimento. Compras no dia do fechamento passam ao ciclo seguinte. Confira o cálculo com o emissor. Não há conexão com o banco. Navegue nos meses da agenda para conferir as faturas. Pague as parcelas individualmente. Excluir um pagamento reabre a parcela se a programação ainda existir. Excluir uma programação remove as ocorrências em aberto.
- Limites são mensais, pessoais e repetidos. Acompanhe os alertas a partir de 80%. Metas registram poupança informada manualmente e não movimentam o saldo. Repasses são registros de acertos já feitos fora do app.
- Em Novo gasto, Minha conta significa que o gasto é individual e visível ao espaço. Privado restringe a visualização entre membros do espaço. Somente novos gastos marcados assim recebem essa proteção. Dados anteriores, salários e entradas mantêm as permissões do banco atual. Para um casal, quem pagou registra a compra e escolhe a divisão. A divisão proporcional usa os salários informados no momento. O acerto mensal considera só os novos gastos divididos. Na aba Planos, os dados pessoais sempre pertencem à pessoa conectada.
- Saldo do WhatsApp mantém a regra anterior. Ele não considera gastos privados, agenda nova ou divisão proporcional. A visão conjunta do site exclui itens privados e compromissos pessoais agendados até o pagamento. A exportação JSON inclui informações privadas. Ocultar valores é uma conveniência visual, sem bloquear acesso aos dados.
- Extrato oferece busca, mês e categoria, além de CSV dos resultados. Gráficos mantém a análise dos seis últimos meses.

## Assistente

Consultas locais funcionam sem publicar serviços novos. Exemplos: “Quanto gastei com gasolina?”, “Qual meu saldo?”, “Posso gastar 150 reais?”. Use um único valor sem separador de milhar. A pesquisa usa descrição ou categoria. O assistente não altera dados.

Para interpretação opcional com IA, no Supabase → Authentication → Users copie seu UUID de usuário. Em Edge Functions → Secrets, adicione ND_AI_USERS com esse UUID (para vários, IDs separados por vírgulas). Mantenha OPENAI_API_KEY no Supabase. Não coloque chaves no GitHub. Crie uma nova função **nd-assistente** e cole o arquivo supabase/functions/nd-assistente/index.ts no editor. Publique apenas essa função. Ela valida o usuário pelo Supabase Auth e pela lista de IDs. Se usar CLI com o projeto vinculado, execute apenas supabase functions deploy nd-assistente. Confirme que um usuário sem permissão é rejeitado. Marque Usar IA no assistente e teste uma pergunta curta. A IA interpreta a pergunta e o site calcula a resposta com os dados da visão ativa. A chamada usa os créditos da API. Não digite informações sensíveis.

## Validação

Foram usados dados simulados no navegador e no PostgreSQL local. Para repetir o teste de interface, use Node com Playwright e Chromium instalado, execute CHROME_PATH=/caminho/do/chromium node smoke.cjs em Linux. Use node teste-whatsapp.mjs para o teste original. Teste em ambiente de homologação com suas políticas reais antes de compartilhar. Confira os perfis em dois logins, a visibilidade de uma despesa privada, as regras de inserção de gastos compartilhados e a baixa de uma parcela. Não duplique lançamentos de teste no banco real.
