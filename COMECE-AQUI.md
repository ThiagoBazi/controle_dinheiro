> Atualização de 14/12/2026 — No projeto existente, abra Edge Functions → dynamic-action → Code. Substitua index.ts pelo arquivo supabase/functions/whatsapp-webhook/index.ts e clique em Deploy updates. Preserve o endpoint, os Secrets e o banco. Em Logs, procure ND POST recebido. O teste da Meta usa um ID fictício e pode registrar WA_PHONE_ID diferente. Para testar o fluxo real, envie VINCULAR pelo WhatsApp.

# Nosso Dinheiro • WhatsApp

Versão para teste privado sobre o app existente. A instalação é manual. Comece sem IA e valide um número antes de incluir outras pessoas.

## Atualização de um projeto já instalado

Se o SQL e os seis Secrets já foram cadastrados, vá direto à etapa 5. Preserve os valores existentes. O arquivo index.ts agora inclui o interpretador. Ao atualizar por cima de uma cópia local, remova o antigo parse.mjs da pasta dynamic-action. O teste atualizado e este guia também fazem parte da atualização.

## 1. Preparar no Windows

Extraia o ZIP em uma pasta separada. Abra a pasta que contém este guia no VS Code. O ZIP não contém histórico Git. Para preservar o histórico do seu clone, crie uma branch no clone limpo e copie para ele apenas index.html da raiz, sw.js, supabase/, teste-whatsapp.mjs, este guia e as regras do .gitignore. Preserve regras existentes. Não edite o HTML em .github/workflows. Não envie segredos para o GitHub.

No PowerShell, na raiz do projeto, com Node 24 e npm, execute

    node teste-whatsapp.mjs

O teste usa dados simulados. Não envia mensagens.

## 2. Instalar no Supabase

Faça backup do banco. Use primeiro um ambiente de teste com o mesmo esquema e dados fictícios. Confirme que SUPABASE_URL no index.html corresponde ao projeto escolhido. Se mudar de projeto, ajuste também a chave pública correspondente. A cópia local pode escrever no banco real.

No SQL Editor do projeto, abra uma nova consulta, cole o conteúdo inteiro de supabase/migrations/20261214000100_whatsapp.sql e execute uma vez. Não rode novamente os SQL antigos. A migração pressupõe o banco já usado pelo app com household_members, member_settings, expenses, pending_items, extra_income e households. Cria um esquema reservado e duas funções públicas com permissões distintas. Não apaga os lançamentos antigos.

## 3. Configurar a Meta

Em https://developers.facebook.com/apps/ crie ou abra seu app com o caso de uso WhatsApp e associe o portfólio empresarial. Na configuração da API, escolha o remetente de teste e valide seu celular como destinatário. Envie a mensagem de exemplo pelo painel. Guarde o número do remetente para conversar com ele. O ID do remetente é outro campo.

## 4. Segredos do servidor

No painel do Supabase, em Edge Functions → Secrets, cadastre estes nomes e respectivos valores sem aspas. Não cole essas chaves em arquivos do site, prints ou conversas.

| Nome | Valor |
|---|---|
| WA_PHONE_ID | Phone Number ID do remetente da Meta |
| WA_TOKEN | Token de acesso da API do WhatsApp |
| META_APP_SECRET | App Secret do aplicativo em Configurações básicas da Meta |
| WA_GRAPH_VERSION | Versão com v que aparece na URL de exemplo da Graph API no painel da Meta |
| WA_ALLOWED | Telefones pessoais autorizados, separados por vírgula, com país e DDD, só dígitos, exatamente como chegam no campo from da Meta |
| WA_VERIFY_TOKEN | Valor aleatório privado escolhido por você para verificar o webhook |

Para gerar o valor de WA_VERIFY_TOKEN, use no terminal

    node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"

A função espera SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY no ambiente da função hospedada. Nunca coloque a chave de serviço no HTML. A lista vazia bloqueia todos os números.

## 5. Publicar a função

### Pelo navegador

1. No Supabase, abra Edge Functions → Functions → Open Editor. Se já tiver uma função dynamic-action, abra o editor dela.
2. Use o nome exato dynamic-action. Substitua o exemplo de index.ts pelo conteúdo completo de supabase/functions/whatsapp-webhook/index.ts. Não cole o index.html.
3. Publique com Deploy. Nas configurações dessa função, desative a verificação JWT da plataforma apenas para dynamic-action e salve. A validação da assinatura da Meta permanece no código.
4. Confira se a função está publicada e copie a URL. Pule os comandos de terminal e siga para a configuração na Meta.

### Alternativa pelo terminal

Na pasta do guia, substitua SEU_PROJECT_REF pelo identificador do projeto Supabase. Não é uma chave.

    npx supabase login
    npx supabase functions deploy dynamic-action --project-ref SEU_PROJECT_REF --no-verify-jwt --use-api

Só este webhook recebe chamadas externas sem JWT. O código verifica a assinatura HMAC da Meta antes de processar mensagens. Não desative a autenticação de outras funções.

### Conexão com a Meta

Use a conta correspondente ao número de produção e um token autorizado para ela. Confira o aviso de publicação no painel da Meta antes de testar mensagens reais.

Na configuração de Webhooks do WhatsApp na Meta, use a URL

    https://SEU_PROJECT_REF.supabase.co/functions/v1/dynamic-action

Informe o mesmo WA_VERIFY_TOKEN, verifique e salve. Assine o campo messages na conta WhatsApp Business e confirme que o aplicativo está inscrito na conta do remetente.

## 6. Testar o fluxo completo

Abra o index.html da raiz com Live Server no VS Code, entre na conta e abra o menu WhatsApp. Pelo celular autorizado, envie VINCULAR ao número do assistente. Cole o código recebido no app em até 10 minutos. Nunca compartilhe o código. Cada pessoa precisa de login próprio e um telefone autorizado. Para remover, use Desvincular ou envie DESVINCULAR.

Teste com uma conta de teste. Cada mensagem reconhecida grava imediatamente.

| Mensagem | Resultado esperado |
|---|---|
| Saldo | Disponível individual após pendências |
| Coloquei 50 reais de gasolina | Despesa paga em Transporte |
| Recebi 300 de serviço | Entrada extra |
| A pagar 90 de internet | Pendência sem vencimento |
| Saldo | Aumento líquido de R$ 160 se não houve outros movimentos |

Confira os lançamentos e o responsável no app. Atualize a página se Realtime estiver desligado. Só publique as alterações na main após validar. A publicação do GitHub Pages não instala o SQL nem a função.

## 7. IA opcional

Sem chave, o sistema reconhece comandos por regras. Para interpretar frases mais livres, cadastre OPENAI_API_KEY nos Secrets do Supabase e, se desejar, OPENAI_MODEL com um modelo compatível com Chat Completions e JSON. Padrão gpt-4o-mini. A API é cobrada separadamente. Com essa opção, o texto das mensagens financeiras elegíveis é enviado à OpenAI. Avise os participantes antes de ativar e evite dados sensíveis. Remova a chave para voltar às regras. Verifique as classificações no app.

## Limites e manutenção

- Apenas texto, um movimento por mensagem, valor sem separador de milhares, mês da mensagem no horário de São Paulo. Não interpreta áudio, datas retroativas, parcelas ou comprovantes. Paguei cria nova despesa. Para quitar uma pendência existente, faça isso no app, evitando duplicidade.
- Reentregas com o mesmo ID são ignoradas. Se a confirmação falhar, confira o app antes de reenviar manualmente. Uma nova mensagem tem outro ID. Se o código não chegar, envie VINCULAR de novo.
- Se não responder, verifique os logs da função, o token da Meta, a assinatura de messages, a lista de telefones e o ID do remetente. Erro 403 sugere segredo ou token de verificação incorreto. Falha na API de IA pode ser isolada removendo a chave.
- Para operação contínua, use remetente registrado em produção e token de usuário do sistema com acesso ao ativo e whatsapp_business_messaging, sem expiração se disponível. Atualize WA_PHONE_ID, WA_TOKEN, lista e inscrições. O número e token de teste não garantem uso permanente. Monitore revogações, versões da API, cotas, pausas de hospedagem e custos. Não há garantia de número gratuito.
- Uso privado com lista de acesso. Retire números desativados e desvincule antes de trocar a linha. O banco guarda o vínculo e IDs de mensagens para evitar duplicação. Defina retenção antes de abrir ao público. Para suspender o recebimento, desative a assinatura de messages e remova WA_ALLOWED.
