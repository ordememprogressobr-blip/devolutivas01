// Sem Supabase: as respostas vão criptografadas em dados.js e só a senha abre
(() => {
  const el = id => document.getElementById(id);
  const msg = t => { el('lerr').textContent = t; };
  const bytes = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
  let senha = '';

  async function decifrar() {
    const { salt, iv, ct } = window.CIFRADO;
    const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(senha), 'PBKDF2', false, ['deriveKey']);
    const chave = await crypto.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt: bytes(salt), iterations: 600000 },
      base, { name: 'AES-GCM', length: 256 }, false, ['decrypt']);
    return new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: bytes(iv) }, chave, bytes(ct)));
  }

  // geração com Gemini: precisa de SENHA e GEMINI_API_KEY na Vercel
  const chama = (rota, corpo) => fetch(rota, {
    method: 'POST',
    signal: AbortSignal.timeout(65000),
    headers: { 'Content-Type': 'application/json', 'x-senha': encodeURIComponent(senha) },
    body: JSON.stringify(corpo)
  });
  const falhou = async r => {
    const j = await r.json().catch(() => ({}));
    return Object.assign(new Error(), { code: j.code || 'erro_' + r.status });
  };
  const sample = async (prompt, o = {}) => {
    for (let n = 0; ; n++) {
      const r = await chama('api/gerar', { prompt, sistema: o.system, fundo: o.fundo, fluxo: true });
      if (r.ok) {
        const leitor = r.body.getReader(), dec = new TextDecoder();
        let text = '';
        for (;;) {
          const { done, value } = await leitor.read();
          if (done) return { text: text.trim() };
          text += dec.decode(value, { stream: true });
          o.onText?.({ text });
        }
      }
      const erro = await falhou(r);
      if (erro.code !== 'rate_limited' || n === 2) throw erro;
      o.onWait?.(35);
      await new Promise(ok => setTimeout(ok, 35000)); // limite por minuto do plano grátis
    }
  };
  window.respostasForms = async () => {
    const r = await chama('api/respostas', {});
    if (!r.ok) throw await falhou(r);
    return (await r.json()).linhas;
  };
  window.enviaEmail = async corpo => {
    const r = await chama('api/enviar', corpo);
    if (!r.ok) throw await falhou(r);
  };
  sample.limits = async () => ({ webSearch: false });
  const downloads = { async save({ filename, data }) {
    const a = document.createElement('a'); a.href = URL.createObjectURL(data); a.download = filename; a.click();
  } };

  // banco compartilhado (Supabase). Sem as variáveis na Vercel, o site salva só no navegador
  async function banco() {
    const lista = async () => {
      const r = await chama('api/db', { op: 'list' });
      if (!r.ok) throw await falhou(r);
      return (await r.json()).docs;
    };
    let inicio;
    try { inicio = await lista(); }
    catch (e) { if (e.code === 'sem_supabase' || e.code === 'erro_404') { window.semBanco = e.code; return; } inicio = e; }
    const ouvintes = [];
    let gravando = 0, versao = 0;
    const avisa = docs => ouvintes.forEach(o => {
      const meus = docs.filter(d => o.meu(d.path)), agora = JSON.stringify(meus);
      if (agora !== o.antes) { o.antes = agora; o.cb(meus); }
    });
    const busca = async () => {
      const v = versao;
      try {
        const docs = await lista();
        if (!gravando && v === versao) avisa(docs); // não desfaz o que acabou de ser salvo
      } catch (e) { ouvintes.forEach(o => { if (o.antes === undefined) o.erro?.(e); }); }
    };
    const ouve = (meu, cb, erro) => {
      ouvintes.push({ meu, cb, erro });
      if (ouvintes.length === 1) setTimeout(() => {
        if (Array.isArray(inicio)) avisa(inicio); else ouvintes.forEach(o => o.erro?.(inicio));
        setInterval(() => { if (!document.hidden) busca(); }, 20000);
      });
    };
    return {
      doc: path => ({
        async set(data) {
          gravando++; versao++;
          try {
            const r = await chama('api/db', { op: 'set', path, data });
            if (!r.ok) throw await falhou(r);
          } finally { gravando--; }
        },
        onSnapshot: (cb, erro) => ouve(p => p === path, d => cb({ exists: !!d[0], data: () => d[0]?.data }), erro)
      }),
      collection: nome => ({
        onSnapshot: (cb, erro) => ouve(p => p.startsWith(nome + '/'),
          d => cb({ docs: d.map(x => ({ id: x.path.slice(nome.length + 1), data: () => x.data })) }), erro)
      })
    };
  }

  async function abrir() {
    senha = el('senha').value;
    el('entrar').disabled = true;
    msg('Abrindo…');
    try { el('d').textContent = await decifrar(); }
    catch { el('entrar').disabled = false; return msg('Senha incorreta.'); }
    const db = await banco();
    window.claude = { use: async n => ({ sample, downloads, db })[n] };
    const s = document.createElement('script');
    s.src = 'app.js';
    s.onload = () => { el('login').hidden = true; el('root').hidden = false; };
    document.body.append(s);
  }
  el('entrar').onclick = abrir;
  el('senha').onkeydown = e => { if (e.key === 'Enter') abrir(); };
})();
