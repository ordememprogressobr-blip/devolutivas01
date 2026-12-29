const confere = require('./_senha');

// Lê a planilha do Forms pelo Apps Script (a planilha continua privada)
module.exports = async (req, res) => {
  const falha = (status, code) => res.status(status).json({ code });
  if (req.method !== 'POST') return falha(405, 'metodo');
  if (!(await confere(req, res))) return;
  const { PLANILHA_URL, PLANILHA_TOKEN } = process.env;
  if (!PLANILHA_URL || !PLANILHA_TOKEN) return falha(500, 'planilha_nao_configurada');
  try {
    const r = await fetch(PLANILHA_URL.trim(), { method: 'POST', body: JSON.stringify({ token: PLANILHA_TOKEN.trim() }) });
    const j = await r.json().catch(() => null);
    if (!r.ok || !Array.isArray(j?.linhas)) return falha(502, j?.erro || 'planilha_sem_acesso');
    res.setHeader('Cache-Control', 'no-store');
    res.status(200).json({ linhas: j.linhas });
  } catch (e) {
    console.error(e);
    falha(502, 'planilha_sem_acesso');
  }
};
