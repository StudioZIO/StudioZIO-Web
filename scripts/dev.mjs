import { createReadStream, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, join, normalize, resolve } from 'node:path';
import './build.mjs';

const root = resolve('dist');
const port = Number(process.env.PORT || 4173);
const contentTypes = {
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
  '.png': 'image/png',
  '.woff2': 'font/woff2',
  '.opus': 'audio/ogg',
  '.m4a': 'audio/mp4',
  '.wav': 'audio/wav',
  '.xml': 'application/xml; charset=utf-8',
  '.html': 'text/html; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8'
};

createServer((request, response) => {
  const pathname = decodeURIComponent(new URL(request.url, `http://${request.headers.host}`).pathname);
  let candidate = normalize(join(root, pathname));
  if (!candidate.startsWith(root)) {
    response.writeHead(403).end('Forbidden');
    return;
  }
  let stat;
  try {
    stat = statSync(candidate);
    if (stat.isDirectory()) {
      candidate = join(candidate, 'index.html');
      stat = statSync(candidate);
    }
    if (!stat.isFile()) throw new Error('Not a file');
  } catch {
    candidate = join(root, '404.html');
    stat = statSync(candidate);
    response.statusCode = 404;
  }
  const type = contentTypes[extname(candidate)] || 'application/octet-stream';
  response.setHeader('Content-Type', type);
  response.setHeader('Accept-Ranges', 'bytes');
  const range = request.headers.range;
  if (range && response.statusCode !== 404) {
    const match = /^bytes=(\d*)-(\d*)$/.exec(range);
    if (match) {
      const start = match[1] ? Number(match[1]) : Math.max(0, stat.size - Number(match[2]));
      const end = match[2] ? Math.min(stat.size - 1, Number(match[2])) : stat.size - 1;
      if (start <= end && start < stat.size) {
        response.statusCode = 206;
        response.setHeader('Content-Range', `bytes ${start}-${end}/${stat.size}`);
        response.setHeader('Content-Length', end - start + 1);
        createReadStream(candidate, { start, end }).pipe(response);
        return;
      }
    }
  }
  response.setHeader('Content-Length', stat.size);
  createReadStream(candidate).pipe(response);
}).listen(port, '127.0.0.1', () => {
  console.log(`StudioZIO website preview: http://127.0.0.1:${port}`);
});
