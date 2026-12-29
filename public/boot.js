// Login + ponte entre o app e o Supabase/Vercel
(async () => {
  const el = id => document.getElementById(id);
  const msg = t => { el('lerr').textContent = t; };
  let sb;
  try {
    const cfg = await (await fetch('/api/config')).json();
    if (!cfg.url || !cfg.key) throw 0;
    sb = supabase.createClient(cfg.url, cfg.key);
  } catch { return msg('Configuração ausente: confira as variáveis na Vercel.'); }

  const erro = code => Object.assign(new Error(code), { code });
  const linha = r => ({ exists: !!r, data: () => r?.data, id: r?.path.split('/').pop() });
  let gravando = 0;

  const db = {
    doc: path => ({
      async set(data) {
        gravando++;
        try {
          const { error } = await sb.from('docs').upsert({ path, data, updated_at: new Date().toISOString() });
          if (error) throw error;
        } finally { gravando--; }
      },
      onSnapshot(cb, falha) {
        observar(async () => {
          const { data, error } = await sb.from('docs').select('path,data').eq('path', path).maybeSingle();
          if (error) throw error;
          if (!gravando) cb(linha(data));
        }, falha);
      }
    }),
    collection: nome => ({
      onSnapshot(cb, falha) {
        observar(async () => {
          const { data, error } = await sb.from('docs').select('path,data').like('path', nome + '/%').limit(1000);
          if (error) throw error;
          if (!gravando) cb({ docs: data.map(linha) });
        }, falha);
      }
    })
  };
  // carrega agora e de novo sempre que a aba volta a ficar visível
  function observar(ler, falha) {
    const rodar = () => ler().catch(e => falha && falha(e));
    rodar();
    document.addEventListener('visibilitychange', () => { if (!document.hidden) rodar(); });
  }

  const sample = async (prompt, o = {}) => {
    const { data: { session } } = await sb.auth.getSession();
    if (!session) throw erro('not_granted');
    const r = await fetch('/api/gerar', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + session.access_token },
      body: JSON.stringify({ prompt, webSearch: !!o.webSearch })
    });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw erro(j.code || 'erro_' + r.status);
    o.onText?.({ text: j.text });
    return { text: j.text };
  };
  sample.limits = async () => ({ webSearch: true });

  const downloads = {
    async save({ filename, data }) {
      const a = document.createElement('a');
      a.href = URL.createObjectURL(data);
      a.download = filename;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 60000);
    }
  };

  async function abrir() {
    msg('Carregando…');
    const { data, error } = await sb.from('docs').select('data').eq('path', 'dados/cnie').maybeSingle();
    if (error) return msg('Erro ao ler o banco: ' + error.message);
    if (!data) return msg('Sem acesso ou sem dados. Confira a tabela admins e o dados-privados.sql.');
    el('d').textContent = JSON.stringify(data.data);
    window.claude = { use: async n => ({ sample, downloads, db })[n] };
    const s = document.createElement('script');
    s.src = '/app.js';
    s.onload = () => { el('login').hidden = true; el('root').hidden = false; };
    s.onerror = () => msg('Falha ao carregar o app.');
    document.body.append(s);
  }

  el('entrar').onclick = async () => {
    el('entrar').disabled = true;
    msg('Entrando…');
    const { error } = await sb.auth.signInWithPassword({ email: el('email').value.trim(), password: el('senha').value });
    if (error) { el('entrar').disabled = false; return msg('E-mail ou senha incorretos.'); }
    abrir();
  };
  el('senha').onkeydown = e => { if (e.key === 'Enter') el('entrar').click(); };

  const { data: { session } } = await sb.auth.getSession();
  if (session) { el('entrar').disabled = true; abrir(); }
})();
