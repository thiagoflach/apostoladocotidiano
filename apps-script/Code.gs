/**
 * Apostolado Cotidiano: API do formulário "Fale com a gente".
 *
 * Este script recebe as mensagens do site (GitHub Pages) e as envia por e-mail
 * para o endereço configurado em CONFIG.DESTINO. O e-mail de destino fica só
 * aqui, no Google, e nunca aparece no código do site.
 *
 * Como publicar: veja o README.md do repositório (seção "Formulário").
 */

// ===================== CONFIGURAÇÃO =====================
var CONFIG = {
  // E-mail que recebe as mensagens do site:
  DESTINO: '',
  NOME_REMETENTE: 'Apostolado Cotidiano',
  ASSUNTO_PREFIXO: 'Apostolado Cotidiano',
  MAX_BYTES: 15 * 1024 * 1024,   // limite total de imagens + anexos
  MAX_ARQUIVOS: 10
};

// ===================== API =====================
function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

function doGet() {
  return json_({ ok: true, info: 'API do formulário do Apostolado Cotidiano.' });
}

/** POST (corpo JSON enviado pelo site) -> envia o e-mail */
function doPost(e) {
  try {
    var dados = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    return json_(enviar_(dados));
  } catch (err) {
    return json_({ ok: false, erro: 'Não foi possível enviar agora. Tente de novo em alguns minutos.', detalhe: String(err) });
  }
}

// ===================== ENVIO =====================
function txt_(s, max) { return String(s == null ? '' : s).trim().slice(0, max || 500); }

function esc_(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
  });
}

/** Mantém só a formatação simples do editor (negrito, listas, links, títulos e imagens do próprio e-mail). */
function limparHtml_(html) {
  var ok = { b: 1, strong: 1, i: 1, em: 1, u: 1, h3: 1, p: 1, br: 1, ul: 1, ol: 1, li: 1, a: 1, div: 1, img: 1 };
  html = String(html || '').slice(0, 200000)
    .replace(/<(script|style|iframe|object|embed)[\s\S]*?<\/\1>/gi, '')
    .replace(/<!--[\s\S]*?-->/g, '');
  return html.replace(/<\/?([a-z0-9]+)([^>]*)>/gi, function (tag, nome, attrs) {
    nome = nome.toLowerCase();
    if (!ok[nome]) return '';
    var fecha = tag.charAt(1) === '/';
    if (fecha) return nome === 'br' || nome === 'img' ? '' : '</' + nome + '>';
    if (nome === 'a') {
      var h = /href\s*=\s*"(https?:\/\/[^"]*)"/i.exec(attrs);
      return h ? '<a href="' + esc_(h[1]) + '">' : '<a>';
    }
    if (nome === 'img') {
      var s = /src\s*=\s*"(cid:img\d{1,2})"/i.exec(attrs);
      return s ? '<img src="' + s[1] + '" style="max-width:100%;height:auto;border-radius:8px">' : '';
    }
    return '<' + nome + '>';
  });
}

function blob_(arq, padrao) {
  var bytes = Utilities.base64Decode(String(arq.base64 || ''));
  return Utilities.newBlob(bytes, txt_(arq.tipo, 100) || 'application/octet-stream', txt_(arq.nome, 120) || padrao);
}

function enviar_(d) {
  if (!CONFIG.DESTINO) return { ok: false, erro: 'O formulário ainda não foi configurado.' };
  if (d.site) return { ok: true };                    // campo-armadilha para robôs

  var tipo = d.tipo === 'ini' ? 'ini' : 'msg';
  var nome = txt_(d.nome, 120), email = txt_(d.email, 160), tel = txt_(d.telefone, 40);
  if (nome.split(/\s+/).length < 2) return { ok: false, erro: 'Informe seu nome completo.' };
  if (!/^\S+@\S+\.\S+$/.test(email)) return { ok: false, erro: 'Informe um e-mail válido.' };

  var total = 0, anexos = [], inline = {};
  (d.imagens || []).slice(0, CONFIG.MAX_ARQUIVOS).forEach(function (im, i) {
    var b = blob_(im, 'imagem-' + (i + 1) + '.jpg'); total += b.getBytes().length; inline['img' + i] = b;
  });
  (d.anexos || []).slice(0, CONFIG.MAX_ARQUIVOS).forEach(function (a, i) {
    var b = blob_(a, 'anexo-' + (i + 1)); total += b.getBytes().length; anexos.push(b);
  });
  if (total > CONFIG.MAX_BYTES) return { ok: false, erro: 'Os arquivos passam do limite. Remova ou reduza algum anexo.' };

  var linhas = [['Nome', nome], ['E-mail', email]];
  var titulo, corpoHtml, corpoTexto;
  if (tipo === 'ini') {
    if (tel.replace(/\D/g, '').length < 10) return { ok: false, erro: 'Informe um telefone (WhatsApp) com DDD.' };
    var det = limparHtml_(d.detalhesHtml), detTxt = txt_(d.detalhesTexto, 20000);
    if (!detTxt && !Object.keys(inline).length) return { ok: false, erro: 'Conte os detalhes da iniciativa.' };
    linhas.push(['Telefone (WhatsApp)', tel]);
    titulo = 'Indicação de nova iniciativa';
    corpoHtml = det; corpoTexto = detTxt;
  } else {
    var msg = txt_(d.mensagem, 20000);
    if (!msg) return { ok: false, erro: 'Escreva sua mensagem.' };
    titulo = 'Crítica, elogio, dúvida ou sugestão';
    corpoHtml = esc_(msg).replace(/\n/g, '<br>'); corpoTexto = msg;
  }

  var tabela = linhas.map(function (l) {
    return '<tr><td style="padding:6px 12px 6px 0;color:#666;white-space:nowrap">' + l[0] + '</td><td style="padding:6px 0"><b>' + esc_(l[1]) + '</b></td></tr>';
  }).join('');
  var html = '<div style="font:16px/1.55 Arial,sans-serif;color:#1b1726;max-width:680px">'
    + '<p style="margin:0 0 4px;color:#8a5d00;font-weight:bold">' + titulo + '</p>'
    + '<table style="border-collapse:collapse;margin:8px 0 16px">' + tabela + '</table>'
    + '<div style="border-top:1px solid #ddd;padding-top:14px">' + corpoHtml + '</div>'
    + (anexos.length ? '<p style="color:#666;font-size:14px;margin-top:18px">' + anexos.length + ' anexo(s) neste e-mail.</p>' : '')
    + '<p style="color:#999;font-size:13px;margin-top:24px">Enviado pelo formulário do site Apostolado Cotidiano. Responda este e-mail para falar com ' + esc_(nome) + '.</p></div>';
  var texto = titulo + '\n\n' + linhas.map(function (l) { return l[0] + ': ' + l[1]; }).join('\n') + '\n\n' + corpoTexto;

  MailApp.sendEmail({
    to: CONFIG.DESTINO,
    subject: CONFIG.ASSUNTO_PREFIXO + ': ' + (tipo === 'ini' ? 'indicação de iniciativa de ' : 'mensagem de ') + nome,
    body: texto,
    htmlBody: html,
    replyTo: email,
    name: CONFIG.NOME_REMETENTE,
    attachments: anexos,
    inlineImages: inline
  });
  return { ok: true };
}

/** Rode esta função uma vez pelo editor para autorizar o envio de e-mail e receber um teste. */
function testarEnvio() {
  var r = enviar_({ tipo: 'msg', nome: 'Teste do Formulário', email: 'teste@example.com', mensagem: 'Se este e-mail chegou, o formulário do site está funcionando.' });
  Logger.log(JSON.stringify(r));
}
