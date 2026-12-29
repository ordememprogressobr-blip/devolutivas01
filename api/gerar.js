const confere = require('./_senha');

module.exports = async (req, res) => {
  const falha = (status, code) => res.status(status).json({ code });
  if (req.method !== 'POST') return falha(405, 'metodo');
  if (!(await confere(req, res))) return;
  const { GEMINI_API_KEY, GEMINI_MODEL } = process.env;
  if (!GEMINI_API_KEY) return falha(500, 'sem_chave_gemini');
  const { prompt } = req.body || {};
  if (typeof prompt !== 'string' || !prompt || prompt.length > 60000) return falha(400, 'pedido_invalido');
  // cartas usam o modelo melhor; se a cota acabar, cai para o leve. O significado do nome vai direto no leve
  const leve = 'gemini-3.5-flash-lite';
  const modelos = prompt.length < 1000 ? [leve] : [GEMINI_MODEL || 'gemini-3.8-flash', leve];
  try {
    let r, j;
    for (const modelo of modelos) {
    r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${modelo}:generateContent`, {
      method: 'POST',
      headers: { 'x-goog-api-key': GEMINI_API_KEY.trim(), 'Content-Type': 'application/json' },
      body: JSON.stringify({ contents: [{ role: 'user', parts: [{ text: prompt }] }] })
    });
    j = await r.json();
      if (![404, 429, 503].includes(r.status)) break;
    }
    if (!r.ok) {
      console.error(r.status, j.error?.message);
      return falha(r.status, r.status === 429 ? 'rate_limited' : 'gemini_' + r.status);
    }
    const text = (j.candidates?.[0]?.content?.parts || []).filter(p => !p.thought).map(p => p.text || '').join('').trim();
    if (!text) return falha(502, 'resposta_vazia');
    res.status(200).json({ text });
  } catch (e) {
    console.error(e);
    falha(500, 'erro_servidor');
  }
};
