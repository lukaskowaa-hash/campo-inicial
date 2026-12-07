'use strict';
/* Servidor do Campo Inicial: só serve os arquivos do jogo (sem dependências).
   Rodar: node server.js  (porta 3001, ou a da variável PORT). O D-0 usa a 3000, então os dois podem ficar ligados juntos. */
const http = require('http'), fs = require('fs'), path = require('path');
const PORT = process.env.PORT || 3001;
const TIPOS = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.png': 'image/png', '.json': 'application/json; charset=utf-8' };
http.createServer((req, res) => {
  let u = '/';
  try { u = decodeURIComponent(req.url.split('?')[0]); } catch (e) { /* url inválida */ }
  if (u === '/') u = '/index.html';
  if (u === '/health') { res.writeHead(200); res.end('ok'); return; }
  if (!(u === '/index.html' || /^\/js\/[\w.-]+\.js$/.test(u) || /^\/assets\/[\w.-]+\.(png|json)$/i.test(u))) { res.writeHead(404); res.end('404'); return; }
  fs.readFile(path.join(__dirname, u), (err, data) => {
    if (err) { res.writeHead(404); res.end('404'); return; }
    res.writeHead(200, { 'Content-Type': TIPOS[path.extname(u).toLowerCase()] || 'application/octet-stream', 'Cache-Control': 'no-cache' });
    res.end(data);
  });
}).listen(PORT, () => console.log('Campo Inicial em http://localhost:' + PORT));
