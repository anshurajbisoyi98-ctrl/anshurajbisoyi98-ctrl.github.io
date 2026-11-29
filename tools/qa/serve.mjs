// Static server for Lighthouse runs that behaves like the production host: gzip for text, long
// cache for hashed assets. Python's http.server does neither and would skew the scores.
// usage: node tools/qa/serve.mjs dist 4180
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { gzipSync } from 'node:zlib';
import { join, extname, normalize } from 'node:path';

const [root = 'dist', port = '4180'] = process.argv.slice(2);
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml',
  '.webp': 'image/webp', '.jpg': 'image/jpeg', '.mp4': 'video/mp4', '.woff2': 'font/woff2', '.glb': 'model/gltf-binary' };
const text = new Set(['.html', '.js', '.css', '.json', '.svg']);

createServer(async (req, res) => {
  let p = normalize(decodeURIComponent(new URL(req.url, 'http://x').pathname)).replace(/^(\.\.[/\\])+/, '');
  if (p.endsWith('/')) p += 'index.html';
  const file = join(root, p);
  try {
    if (!(await stat(file)).isFile()) throw 0;
    let body = await readFile(file);
    const ext = extname(file);
    const headers = { 'content-type': types[ext] ?? 'application/octet-stream',
      'cache-control': ext === '.html' ? 'no-cache' : 'public, max-age=31536000, immutable' };
    if (text.has(ext) && /gzip/.test(req.headers['accept-encoding'] ?? '')) { body = gzipSync(body); headers['content-encoding'] = 'gzip'; }
    // Range support so <video> can seek, as browsers expect from a real host.
    const range = req.headers.range?.match(/bytes=(\d*)-(\d*)/);
    if (range && !headers['content-encoding']) {
      const start = +range[1] || 0, end = range[2] ? +range[2] : body.length - 1;
      res.writeHead(206, { ...headers, 'accept-ranges': 'bytes', 'content-range': `bytes ${start}-${end}/${body.length}`, 'content-length': end - start + 1 });
      return res.end(body.subarray(start, end + 1));
    }
    res.writeHead(200, { ...headers, 'accept-ranges': 'bytes', 'content-length': body.length });
    res.end(body);
  } catch {
    res.writeHead(404); res.end('not found');
  }
}).listen(+port, '127.0.0.1', () => console.log(`serving ${root} on http://127.0.0.1:${port}/`));
