// Cole em: planilha de respostas > Extensões > Apps Script
// Configurações do projeto > Propriedades do script: TOKEN = uma senha longa (a mesma da Vercel)
// rode uma vez no editor para autorizar
function autorizar() {
  SpreadsheetApp.getActiveSpreadsheet().getSheets();
  MailApp.getRemainingDailyQuota();
}

function doPost(e) {
  const sai = o => ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
  const token = PropertiesService.getScriptProperties().getProperty('TOKEN');
  let veio = '';
  try { veio = JSON.parse(e.postData.contents).token; } catch (x) {}
  if (!token || token.length < 20 || veio !== token) return sai({ erro: 'token_invalido' });
  const pedido = JSON.parse(e.postData.contents);
  const abas = SpreadsheetApp.getActiveSpreadsheet().getSheets();
  const aba = abas.filter(a => a.getFormUrl())[0] || abas[0];
  const linhas = aba.getDataRange().getDisplayValues();
  if (pedido.acao !== 'enviar') return sai({ linhas: linhas });

  // só envia para endereço que está na planilha
  const para = String(pedido.para || '').trim().toLowerCase();
  const existe = linhas.slice(1).some(l => l.some(c => c.trim().toLowerCase() === para));
  if (!para || !existe) return sai({ erro: 'email_fora_da_planilha' });
  const trava = LockService.getScriptLock();
  trava.waitLock(20000);
  try {
    const props = PropertiesService.getScriptProperties();
    const chave = 'enviado:' + para + ':' + String(pedido.nome).toLowerCase();
    if (props.getProperty(chave) && !pedido.denovo) return sai({ erro: 'ja_enviado' });
    const limpa = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
    const primeiro = String(pedido.nome).split(' ')[0];
    const assinatura = String(pedido.ass || 'Mestres Conselheiros Nacionais');
    const corpo = String(pedido.corpo || 'Irmão ' + primeiro + ',\n\nA sua devolutiva da CNIE está em anexo.\n\nFraternalmente,').trim();
    const assunto = String(pedido.assunto || primeiro + ', a sua devolutiva da CNIE chegou').replace(/[\r\n]+/g, ' ');
    const texto = corpo + '\n' + assinatura;
    const paragrafos = corpo.split(/\n\s*\n/).map(t => '<p>' + limpa(t).replace(/\n/g, '<br>') + '</p>').join('');
    const html = '<div style="background:#f5ebd4;padding:24px 12px;font-family:Georgia,serif;color:#2b1a17">'
      + '<div style="max-width:560px;margin:auto;background:#fffdf8;border-radius:16px;overflow:hidden">'
      + '<div style="background:#732c2c;padding:32px 24px;text-align:center">'
      + '<div style="color:#cfa038;font-size:13px;letter-spacing:3px">CNIE CAPÍTULOS</div>'
      + '<div style="color:#f5ebd4;font-size:30px;margin-top:8px">A sua devolutiva chegou</div></div>'
      + '<div style="padding:28px 28px 8px;font-size:16px;line-height:1.7">' + paragrafos
      + '<p style="margin-top:-8px">' + limpa(assinatura).replace(/\n/g, '<br>') + '</p></div>'
      + '<div style="border-top:2px solid #cfa038;margin:16px 28px 0;padding:14px 0 22px;font-size:12px;color:#7a6a62;text-align:center">Ordem DeMolay Brasil · gestão 2026/2027</div>'
      + '</div></div>';
    MailApp.sendEmail({
      to: para,
      subject: assunto,
      body: texto,
      htmlBody: html,
      name: 'Devolutivas CNIE',
      attachments: [Utilities.newBlob(Utilities.base64Decode(pedido.pdf), 'application/pdf', 'Devolutiva CNIE.pdf')]
    });
    props.setProperty(chave, new Date().toISOString());
    return sai({ ok: true });
  } finally {
    trava.releaseLock();
  }
}
