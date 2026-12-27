// Serves a folder over http, as GitHub Pages does it, and gives its address. It never keeps a test file from ending, so there is nothing to stop.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

export const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const TYPES = {'.html': 'text/html;charset=utf-8', '.css': 'text/css;charset=utf-8', '.js': 'text/javascript;charset=utf-8', '.png': 'image/png', '.webmanifest': 'application/manifest+json'};

export async function serve(folder) {
  const server = http.createServer((q, r) => {
    const f = path.join(folder, path.normalize(new URL(q.url, 'https://x').pathname).replace(/\/$/, '/index.html'));
    if (!f.startsWith(folder + path.sep) || !fs.existsSync(f)) { r.writeHead(404).end(); return; }
    r.writeHead(200, {'content-type': TYPES[path.extname(f)] ?? 'text/plain'}).end(fs.readFileSync(f));
  });
  server.on('connection', s => s.unref());
  await new Promise(ok => { server.listen(0, '127.0.0.1', ok); });
  server.unref();
  return `http://127.0.0.1:${server.address().port}/`;
}
