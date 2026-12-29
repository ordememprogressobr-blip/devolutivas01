# Devolutivas CNIE

## 1. Supabase
1. Crie um projeto em supabase.com.
2. SQL Editor: abra `supabase/schema.sql`, troque o e-mail no final e execute.
3. SQL Editor: execute o `dados-privados.sql` (fica só com você, fora do GitHub).
4. Authentication > Users > Add user: crie o usuário com o mesmo e-mail (marque "Auto Confirm User").
5. Authentication > configurações de login: desligue novos cadastros ("Allow new users to sign up").
6. Copie a Project URL e a chave anon (ou publishable).

## 2. GitHub
Descompacte o zip e envie o conteúdo (não o zip) para um repositório **privado**.

## 3. Vercel
1. Add New > Project > importe o repositório. Framework: Other. Não precisa de build.
2. Environment Variables:
   - `SUPABASE_URL`
   - `SUPABASE_ANON_KEY`
   - `ANTHROPIC_API_KEY` (console.anthropic.com, cobrada à parte da assinatura do Claude)
3. Deploy. Se mudar uma variável depois, faça Redeploy.

## 4. Teste
Entre, gere uma mensagem, salve, marque como revisada, recarregue a página e baixe o PDF.
