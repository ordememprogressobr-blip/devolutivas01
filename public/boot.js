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

  async function abrir() {
    senha = el('senha').value;
    el('entrar').disabled = true;
    msg('Abrindo…');
    try { el('d').textContent = await decifrar(); }
    catch { el('entrar').disabled = false; return msg('Senha incorreta.'); }
    window.claude = { use: async n => ({ sample, downloads })[n] };
    const s = document.createElement('script');
    s.src = 'app.js';
    s.onload = () => { el('login').hidden = true; el('root').hidden = false; };
    document.body.append(s);
  }
  el('entrar').onclick = abrir;
  el('senha').onkeydown = e => { if (e.key === 'Enter') abrir(); };
})();
