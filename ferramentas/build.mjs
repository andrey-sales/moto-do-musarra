import fs from 'fs'; import path from 'path'; import http from 'http'; import { fileURLToPath } from 'url';
import { build } from 'esbuild';
const raiz = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const destino = path.join(raiz, 'Moto do Musarra.html');
async function montar() {
  const r = await build({ entryPoints: [path.join(raiz, 'src/main.js')], bundle: true, minify: true, format: 'iife', write: false, charset: 'utf8', legalComments: 'none' });
  const js = r.outputFiles[0].text.replace(/<\/script/gi, '<\\/script');
  const html = fs.readFileSync(path.join(raiz, 'src/index.html'), 'utf8').replace('{{JOGO}}', () => `<script>${js}</script>`);
  fs.writeFileSync(destino, html); return html;
}
console.log('Gerado:', destino, Math.round((await montar()).length / 1024) + ' KB');
if (process.argv.includes('--servir')) http.createServer(async (q, s) => {
  if (q.url !== '/') { s.writeHead(404); return s.end(); }
  try { const h = await montar(); s.writeHead(200, { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' }); s.end(h); }
  catch (e) { s.writeHead(500); s.end(String(e)); }
}).listen(5173, '127.0.0.1', () => console.log('http://localhost:5173'));
