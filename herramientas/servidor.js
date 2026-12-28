/* First Sky · servidor mínimo para usar el editor en tu computadora: npm start.
   Solo entrega los archivos de esta carpeta y solo a tu propia máquina. */
const http = require('http'),
  fs = require('fs'),
  path = require('path');
const raiz = path.join(__dirname, '..'),
  puerto = +process.env.PORT || 8000;
const TIPOS = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.csv': 'text/csv; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.woff': 'font/woff',
  '.jpg': 'image/jpeg',
  '.png': 'image/png'
};

http
  .createServer((pide, da) => {
    let ruta;
    try {
      ruta = path.join(raiz, decodeURIComponent(new URL(pide.url, 'http://localhost').pathname));
    } catch (e) {
      da.writeHead(400).end();
      return;
    }
    if (ruta !== raiz && !ruta.startsWith(raiz + path.sep)) {
      da.writeHead(403).end();
      return;
    }
    if (ruta.endsWith(path.sep) || ruta === raiz) ruta = path.join(ruta, 'index.html');
    fs.readFile(ruta, (falla, datos) => {
      if (falla) {
        da.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }).end('Not found: ' + pide.url);
        return;
      }
      da.writeHead(200, {
        'Content-Type': TIPOS[path.extname(ruta)] || 'application/octet-stream',
        'Cache-Control': 'no-cache'
      }).end(datos);
    });
  })
  .on('error', e => {
    console.error(e.code === 'EADDRINUSE' ? `Port ${puerto} is already in use. Try: PORT=8080 npm start` : e.message);
    process.exit(1);
  })
  .listen(puerto, '127.0.0.1', () => console.log(`First Sky: http://localhost:${puerto}   (Ctrl+C to stop)`));
