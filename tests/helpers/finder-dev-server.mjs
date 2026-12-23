// Local preview of the finder site against the REAL finder script logic on a mock sheet. Nothing here touches Google.
// Run: node tests/helpers/finder-dev-server.mjs   then open http://localhost:8765/?api=/api   (admin password: preview-admin-pass)
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { makeEnv } from './finder-mock.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const page = path.join(here, '..', '..', 'finder-portal', 'index.html');

export function startPreview(port = 8765, adminPw = 'preview-admin-pass') {
  const env = makeEnv();
  env.ctx.setAdminPassword(adminPw);
  const srv = http.createServer((req, res) => {
    const u = (req.url || '/').split('?')[0];
    if (req.method === 'GET' && u === '/') { res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' }); res.end(fs.readFileSync(page)); return; }
    if (req.method === 'GET' && u === '/icon.svg') { res.writeHead(200, { 'Content-Type': 'image/svg+xml' }); res.end(fs.readFileSync(path.join(here, '..', '..', 'finder-portal', 'icon.svg'))); return; }
    if (req.method === 'GET' && (u === '/finder-app.js' || u === '/start.js')) { res.writeHead(200, { 'Content-Type': 'text/javascript; charset=utf-8' }); res.end(fs.readFileSync(path.join(here, '..', '..', 'finder-portal', u.slice(1)))); return; }
    const om = /^\/ocr\/([\w.-]+)$/.exec(u);
    if (req.method === 'GET' && om) {
      const f = path.join(here, '..', '..', 'finder-portal', 'ocr', om[1]);
      if (!fs.existsSync(f)) { res.writeHead(404); res.end(); return; }
      const ty = om[1].endsWith('.wasm') ? 'application/wasm' : om[1].endsWith('.js') ? 'text/javascript' : 'application/gzip';
      res.writeHead(200, { 'Content-Type': ty }); res.end(fs.readFileSync(f)); return;
    }
    if (req.method === 'POST' && u === '/api') {
      let b = '';
      req.on('data', d => { b += d; });
      req.on('end', () => {
        const out = env.ctx.doPost({ postData: { contents: b } });
        res.writeHead(200, { 'Content-Type': 'application/json' }); res.end(out.text);
      });
      return;
    }
    res.writeHead(404); res.end('not found');
  });
  return new Promise(r => srv.listen(port, () => r({ srv, env, port: srv.address().port })));
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  startPreview().then(({ port }) => console.log('Preview on http://localhost:' + port + '/?api=/api  (admin password: preview-admin-pass)'));
}
