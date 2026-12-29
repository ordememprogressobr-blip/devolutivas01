const confere = require('./_senha');

// Manda o PDF para o Apps Script, que envia pelo e-mail da conta dona da planilha
module.exports = async (req, res) => {
  const falha = (status, code) => res.status(status).json({ code });
  if (req.method !== 'POST') return falha(405, 'metodo');
  if (!(await confere(req, res))) return;
  const { PLANILHA_URL, PLANILHA_TOKEN } = process.env;
  if (!PLANILHA_URL || !PLANILHA_TOKEN) return falha(500, 'planilha_nao_configurada');
  const { para, nome, pdf, denovo, ass, assunto, corpo } = req.body || {};
  if (![para, nome, pdf].every(x => typeof x === 'string' && x)) return falha(400, 'pedido_invalido');
  try {
    const r = await fetch(PLANILHA_URL.trim(), { method: 'POST', body: JSON.stringify({ token: PLANILHA_TOKEN.trim(), acao: 'enviar', para, nome, pdf, ass: String(ass || '').slice(0, 500), assunto: String(assunto || '').slice(0, 200), corpo: String(corpo || '').slice(0, 5000), denovo: !!denovo }) });
    const j = await r.json().catch(() => null);
    if (!j?.ok) return falha(j?.erro === 'ja_enviado' ? 409 : 502, j?.erro || 'envio_sem_confirmacao');
    res.status(200).json({ ok: true });
  } catch (e) {
    console.error(e);
    falha(502, 'envio_sem_confirmacao');
  }
};
