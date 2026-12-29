const confere = require('./_senha');

// Textos compartilhados no Supabase. A chave secreta fica só no servidor.
module.exports = async (req, res) => {
  const falha = (status, code) => res.status(status).json({ code });
  if (req.method !== 'POST') return falha(405, 'metodo');
  if (!(await confere(req, res))) return;
  const url = (process.env.SUPABASE_URL || '').trim().replace(/\/+$/, '');
  const { SUPABASE_SERVICE_KEY, SUPABASE_SERVICE_ROLE_KEY, SUPABASE_SECRET_KEY } = process.env; // os dois últimos vêm da integração Vercel-Supabase
  const chave = (SUPABASE_SERVICE_KEY || SUPABASE_SERVICE_ROLE_KEY || SUPABASE_SECRET_KEY || '').trim();
  if (!url || !chave) return falha(500, 'sem_supabase');
  const headers = { apikey: chave, 'Content-Type': 'application/json' };
  if (chave.startsWith('eyJ')) headers.Authorization = 'Bearer ' + chave; // chave service_role antiga
  const { op, path, data } = req.body || {};
  try {
    let r;
    if (op === 'list') r = await fetch(url + '/rest/v1/docs?select=path,data&order=path', { headers });
    else if (op === 'set' && /^(msgs|config)\/./.test(path || '') && data && typeof data === 'object')
      r = await fetch(url + '/rest/v1/docs?on_conflict=path', {
        method: 'POST',
        headers: { ...headers, Prefer: 'resolution=merge-duplicates,return=minimal' },
        body: JSON.stringify({ path, data, updated_at: new Date().toISOString() })
      });
    else return falha(400, 'pedido_invalido');
    if (!r.ok) { console.error(r.status, await r.text()); return falha(502, 'supabase_' + r.status); }
    res.setHeader('Cache-Control', 'no-store');
    res.status(200).json(op === 'list' ? { docs: await r.json() } : { ok: true });
  } catch (e) {
    console.error(e);
    falha(502, 'supabase_sem_acesso');
  }
};
