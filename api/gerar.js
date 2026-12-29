const confere = require('./_senha');

module.exports = async (req, res) => {
  const falha = (status, code) => res.status(status).json({ code });
  if (req.method !== 'POST') return falha(405, 'metodo');
  if (!(await confere(req, res))) return;
  const { GEMINI_API_KEY, GEMINI_MODEL } = process.env;
  if (!GEMINI_API_KEY) return falha(500, 'sem_chave_gemini');
  const { prompt, sistema } = req.body || {};
  if (typeof prompt !== 'string' || !prompt || (sistema != null && typeof sistema !== 'string') || prompt.length + (sistema || '').length > 60000) return falha(400, 'pedido_invalido');
  // cartas usam o modelo melhor; se a cota acabar, cai para o leve. O significado do nome vai direto no leve
  const leve = 'gemini-3.5-flash-lite';
  const modelos = !sistema ? [leve] : [GEMINI_MODEL || 'gemini-3.8-flash', leve];
  try {
    let r;
    for (const modelo of modelos) {
      r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${modelo}:streamGenerateContent?alt=sse`, {
        method: 'POST',
        headers: { 'x-goog-api-key': GEMINI_API_KEY.trim(), 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...(sistema ? { systemInstruction: { parts: [{ text: sistema }] } } : {}),
          contents: [{ role: 'user', parts: [{ text: prompt }] }],
          // pensar menos = responder bem mais rápido (o padrão do 3.8 Flash é "medium")
          ...(modelo === leve ? {} : { generationConfig: { thinkingConfig: { thinkingLevel: 'low' } } })
        })
      });
      if (![404, 429, 503].includes(r.status)) break;
    }
    if (!r.ok) {
      console.error(r.status, await r.text());
      return falha(r.status, r.status === 429 ? 'rate_limited' : 'gemini_' + r.status);
    }
    // repassa o texto ao navegador conforme o Gemini escreve
    let resto = '', fim = '', veio = false;
    const dec = new TextDecoder();
    const trata = linha => {
      if (!linha.startsWith('data:')) return;
      const c = JSON.parse(linha.slice(5)).candidates?.[0];
      if (c?.finishReason) fim = c.finishReason;
      const t = (c?.content?.parts || []).filter(p => !p.thought).map(p => p.text || '').join('');
      if (!t) return;
      if (!veio) { veio = true; res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' }); }
      res.write(t);
    };
    for await (const pedaco of r.body) {
      const linhas = (resto + dec.decode(pedaco, { stream: true })).split('\n');
      resto = linhas.pop();
      linhas.forEach(trata);
    }
    trata(resto);
    if (!veio) return falha(502, 'resposta_vazia');
    if (fim !== 'STOP') return res.destroy(); // carta cortada não pode ser salva como pronta
    res.end();
  } catch (e) {
    console.error(e);
    if (res.headersSent) return res.destroy();
    falha(500, 'erro_servidor');
  }
};
