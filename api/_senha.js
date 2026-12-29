const { createHash, timingSafeEqual } = require('crypto');
const h = s => createHash('sha256').update(s).digest();
// devolve true se pode seguir; senão já responde o erro
module.exports = async (req, res) => {
  const certa = process.env.SENHA || '';
  if (certa.length < 8) { res.status(500).json({ code: 'senha_curta_ou_ausente' }); return false; }
  let veio = '';
  try { veio = decodeURIComponent(req.headers['x-senha'] || ''); } catch {}
  if (timingSafeEqual(h(veio), h(certa))) return true;
  await new Promise(r => setTimeout(r, 1500)); // atrasa tentativas
  res.status(401).json({ code: 'not_granted' });
  return false;
};
