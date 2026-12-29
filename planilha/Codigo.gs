// Cole em: planilha de respostas > Extensões > Apps Script
// Configurações do projeto > Propriedades do script: TOKEN = uma senha longa (a mesma da Vercel)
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
    const chave = 'enviado:' + para + ':' + pedido.nome;
    if (props.getProperty(chave) && !pedido.denovo) return sai({ erro: 'ja_enviado' });
    MailApp.sendEmail({
      to: para,
      subject: 'Sua devolutiva da CNIE',
      body: 'Irmão ' + String(pedido.nome).split(' ')[0] + ',\n\nSegue em anexo a devolutiva da sua autoavaliação da CNIE.\n\nMestres Conselheiros Nacionais',
      attachments: [Utilities.newBlob(Utilities.base64Decode(pedido.pdf), 'application/pdf', 'Devolutiva CNIE.pdf')]
    });
    props.setProperty(chave, new Date().toISOString());
    return sai({ ok: true });
  } finally {
    trava.releaseLock();
  }
}
