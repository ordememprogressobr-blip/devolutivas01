// Cole em: planilha de respostas > Extensões > Apps Script
// Configurações do projeto > Propriedades do script: TOKEN = uma senha longa (a mesma da Vercel)
function doPost(e) {
  const sai = o => ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
  const token = PropertiesService.getScriptProperties().getProperty('TOKEN');
  let veio = '';
  try { veio = JSON.parse(e.postData.contents).token; } catch (x) {}
  if (!token || token.length < 20 || veio !== token) return sai({ erro: 'token_invalido' });
  const abas = SpreadsheetApp.getActiveSpreadsheet().getSheets();
  const aba = abas.filter(a => a.getFormUrl())[0] || abas[0];
  return sai({ linhas: aba.getDataRange().getDisplayValues() });
}
