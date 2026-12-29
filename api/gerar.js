module.exports = async (req, res) => {
  const falha = (status, code) => res.status(status).json({ code });
  if (req.method !== 'POST') return falha(405, 'metodo');
  const { SUPABASE_URL, SUPABASE_ANON_KEY, ANTHROPIC_API_KEY, ANTHROPIC_MODEL } = process.env;
  if (!ANTHROPIC_API_KEY) return falha(500, 'sem_chave_anthropic');

  try {
    // só quem está na tabela admins pode gastar a chave
    const auth = await fetch(SUPABASE_URL + '/rest/v1/rpc/is_admin', {
      method: 'POST',
      headers: { apikey: SUPABASE_ANON_KEY, Authorization: req.headers.authorization || '', 'Content-Type': 'application/json' },
      body: '{}'
    });
    if (!auth.ok || (await auth.json()) !== true) return falha(403, 'not_granted');

    const { prompt, webSearch } = req.body || {};
    if (typeof prompt !== 'string' || !prompt || prompt.length > 60000) return falha(400, 'pedido_invalido');

    const r = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: { 'x-api-key': ANTHROPIC_API_KEY, 'anthropic-version': '2023-06-01', 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: ANTHROPIC_MODEL || 'claude-sonnet-5-6',
        max_tokens: 4000,
        messages: [{ role: 'user', content: prompt }],
        ...(webSearch ? { tools: [{ type: 'web_search_20250305', name: 'web_search', max_uses: 2 }] } : {})
      })
    });
    const j = await r.json();
    if (!r.ok) {
      console.error(r.status, j.error?.message);
      return falha(r.status, r.status === 429 ? 'rate_limited' : 'api_' + r.status);
    }
    let text = j.content.filter(b => b.type === 'text').map(b => b.text).join('').trim();
    // na pesquisa de nome, descarta comentários antes da frase final
    if (webSearch) {
      const nome = prompt.match(/começando por "([^"]+):"/)?.[1];
      const i = nome ? text.lastIndexOf(nome + ':') : -1;
      if (i >= 0) text = text.slice(i).split('\n')[0];
    }
    res.status(200).json({ text });
  } catch (e) {
    console.error(e);
    falha(500, 'erro_servidor');
  }
};
