# Devolutivas CNIE

## 1. Supabase (textos compartilhados)
1. SQL Editor: execute `supabase/schema.sql`.
2. Copie a Project URL e a chave **secreta** (`sb_secret_...` ou `service_role`). Ela vai só na Vercel, nunca no GitHub.
3. Na Vercel: `SUPABASE_URL` e `SUPABASE_SERVICE_KEY`. Redeploy.

## Trocar a senha
1. Abra `ferramentas/trocar-senha.html` no computador (duplo clique).
2. Escolha o `public/dados.js`, digite a senha atual e a nova, e baixe o novo `dados.js`.
3. Envie o novo arquivo para `public/` no GitHub, mude `SENHA` na Vercel para a mesma senha e faça Redeploy.

## 2. GitHub
Descompacte o zip e envie o conteúdo (não o zip) para um repositório **privado**.

## 3. Vercel
1. Add New > Project > importe o repositório. Framework: Other. Não precisa de build.
2. Environment Variables:
   - `SUPABASE_URL`
   - `SUPABASE_ANON_KEY`
   - `SENHA` (8 ou mais caracteres, a mesma que abre os dados)
   - `GEMINI_API_KEY` (aistudio.google.com)
   - `GEMINI_MODEL` (opcional)
   - `PLANILHA_URL` e `PLANILHA_TOKEN` (abaixo)

### Ligar as respostas do Forms
1. Na planilha de respostas: Extensões > Apps Script. Cole o conteúdo de `planilha/Codigo.gs` e salve.
2. Configurações do projeto > Propriedades do script: crie `TOKEN` com um texto aleatório de 20 ou mais caracteres.
3. Implantar > Nova implantação > App da Web. Executar como: **Eu**. Quem pode acessar: **Qualquer pessoa** (sem o token não sai nada).
4. Na Vercel: `PLANILHA_URL` = URL do app da Web (termina em `/exec`), `PLANILHA_TOKEN` = o mesmo TOKEN. Redeploy.
3. Deploy. Se mudar uma variável depois, faça Redeploy.

## 4. Teste
Entre, gere uma mensagem, salve, marque como revisada, recarregue a página e baixe o PDF.

## Envio por e-mail
1. O Forms precisa coletar o e-mail (coluna com "e-mail" no título).
2. Cole de novo o `planilha/Codigo.gs` no Apps Script. Escolha a função `doPost`, depois Implantar > Gerenciar implantações > editar > **Nova versão** > Implantar, e autorize o envio de e-mails.
   - Se a autorização não aparecer, crie no editor `function autorizar(){MailApp.getRemainingDailyQuota()}`, execute uma vez e publique outra Nova versão.
3. No site, use **Enviar por e-mail** ou marque **Enviar e-mail ao marcar revisada**. Os e-mails saem da conta que publicou o script, que tem limite diário.
