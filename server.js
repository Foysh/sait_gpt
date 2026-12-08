/* Мини-сервер сайта «Киото Хобби»: раздаёт статику и принимает форму на /api/contact.
   Без зависимостей, нужен Node.js 18+.   Запуск: node server.js   →   http://localhost:8080 */
'use strict';
const http = require('http'), fs = require('fs'), path = require('path'), zlib = require('zlib');

const ROOT = __dirname;
const PORT = +process.env.PORT || 8080, HOST = process.env.HOST || '127.0.0.1';
const LIMIT = +process.env.RATE_LIMIT || 5;            // сообщений в минуту с одного IP
const TRUST_PROXY = process.env.TRUST_PROXY === '1';   // включайте только за nginx/Cloudflare
const LOG = path.join(ROOT, 'messages.jsonl'), MAX_BODY = 8 * 1024;

const TYPES = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.ico': 'image/x-icon', '.woff2': 'font/woff2', '.svg': 'image/svg+xml', '.txt': 'text/plain; charset=utf-8', '.xml': 'application/xml; charset=utf-8', '.webmanifest': 'application/manifest+json',
  '.pptx': 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  '.docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  '.dotx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.template',
};
const COMPRESS = new Set(['.html', '.css', '.js', '.svg', '.txt', '.xml', '.webmanifest']);   // эти типы отдаём со сжатием gzip
const SECURITY = {
  'X-Content-Type-Options': 'nosniff', 'X-Frame-Options': 'DENY', 'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Permissions-Policy': 'geolocation=(), camera=(), microphone=()', 'Cross-Origin-Opener-Policy': 'same-origin',
  'Content-Security-Policy': "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; " +
    "font-src https://fonts.gstatic.com; img-src 'self' data: https://d7z22c0gz59ng.cloudfront.net https://www.tamiya.com; " +
    "connect-src 'self'; object-src 'none'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'",
};

function send(res, code, body, type = 'text/plain; charset=utf-8', extra = {}) {
  res.writeHead(code, { 'Content-Type': type, ...SECURITY, ...extra });
  res.end(body);
}
const json = (res, code, obj, extra) => send(res, code, JSON.stringify(obj), 'application/json; charset=utf-8', { 'Cache-Control': 'no-store', ...extra });

/* ---------- ограничение частоты ---------- */
const hits = new Map();
setInterval(() => { const n = Date.now(); for (const [k, v] of hits) if (!v.some(t => n - t < 60000)) hits.delete(k); }, 60000).unref();
function limited(ip) {
  const n = Date.now(), a = (hits.get(ip) || []).filter(t => n - t < 60000);
  a.push(n); hits.set(ip, a);
  return a.length > LIMIT;
}
const clientIp = req => (TRUST_PROXY && String(req.headers['x-forwarded-for'] || '').split(',')[0].trim()) || req.socket.remoteAddress || '?';

/* ---------- POST /api/contact ---------- */
const oneLine = (s, max) => String(s ?? '').replace(/[\u0000-\u001f\u007f]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max);
const multiLine = (s, max) => String(s ?? '').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, '').replace(/\r\n?/g, '\n').trim().slice(0, max);

function contact(req, res) {
  if (req.method !== 'POST') return json(res, 405, { ok: false, error: 'method' }, { Allow: 'POST' });
  if (!/^application\/json\b/i.test(req.headers['content-type'] || '')) return json(res, 415, { ok: false, error: 'content-type' });
  const origin = req.headers.origin;
  if (origin) { let h; try { h = new URL(origin).host; } catch { h = ''; } if (h !== req.headers.host) return json(res, 403, { ok: false, error: 'origin' }); }
  if (limited(clientIp(req))) return json(res, 429, { ok: false, error: 'rate' }, { 'Retry-After': '60' });

  let body = '', size = 0, tooBig = false;
  req.on('data', c => { size += c.length; if (size > MAX_BODY) tooBig = true; else body += c; });
  req.on('error', () => {});
  req.on('end', () => {
    if (tooBig) return json(res, 413, { ok: false, error: 'size' });
    let d; try { d = JSON.parse(body); } catch { return json(res, 400, { ok: false, error: 'json' }); }
    if (!d || typeof d !== 'object' || Array.isArray(d)) return json(res, 400, { ok: false, error: 'json' });
    if (d.website) return json(res, 200, { ok: true });            // ловушка для ботов: молча «успех»
    const rec = { ts: new Date().toISOString(), name: oneLine(d.name, 80), email: oneLine(d.email, 120), message: multiLine(d.message, 2000) };
    if (!rec.name || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(rec.email)) return json(res, 422, { ok: false, error: 'validation' });
    fs.appendFile(LOG, JSON.stringify(rec) + '\n', { mode: 0o600 }, err => err ? json(res, 500, { ok: false, error: 'storage' }) : json(res, 200, { ok: true }));
  });
}

/* ---------- статические файлы ---------- */
function notFound(req, res) {
  fs.readFile(path.join(ROOT, '404.html'), (err, data) =>
    send(res, 404, err ? 'Not found' : (req.method === 'HEAD' ? '' : data), err ? undefined : TYPES['.html']));
}
function serve(req, res, url) {
  if (req.method !== 'GET' && req.method !== 'HEAD') return send(res, 405, 'Method Not Allowed', undefined, { Allow: 'GET, HEAD' });
  let p; try { p = decodeURIComponent(url.pathname); } catch { return send(res, 400, 'Bad request'); }
  if (p.includes('\0')) return send(res, 400, 'Bad request');
  if (p.endsWith('/')) p += 'index.html';
  const file = path.normalize(path.join(ROOT, p));
  if (file !== ROOT && !file.startsWith(ROOT + path.sep)) return send(res, 403, 'Forbidden');
  const top = path.relative(ROOT, file).split(path.sep)[0], ext = path.extname(file).toLowerCase();
  if (!TYPES[ext] || top.startsWith('.') || ['tools', 'node_modules', 'server.js'].includes(top)) return notFound(req, res);
  fs.stat(file, (err, st) => {
    if (err || !st.isFile()) return notFound(req, res);
    const cache = ext === '.html' ? 'no-cache' : url.searchParams.has('v') ? 'public, max-age=31536000, immutable' : 'public, max-age=3600';
    const gz = COMPRESS.has(ext) && st.size > 1024 && /\bgzip\b/.test(req.headers['accept-encoding'] || '');
    const head = { 'Content-Type': TYPES[ext], 'Cache-Control': cache, 'Vary': 'Accept-Encoding', ...SECURITY };
    if (gz) head['Content-Encoding'] = 'gzip'; else head['Content-Length'] = st.size;
    res.writeHead(200, head);
    if (req.method === 'HEAD') return res.end();
    const rs = fs.createReadStream(file).on('error', () => res.destroy());
    if (gz) rs.pipe(zlib.createGzip()).pipe(res); else rs.pipe(res);
  });
}

http.createServer((req, res) => {
  let url; try { url = new URL(req.url, 'http://localhost'); } catch { return send(res, 400, 'Bad request'); }
  if (url.pathname === '/api/contact') return contact(req, res);
  serve(req, res, url);
}).listen(PORT, HOST, () => console.log(`Киото Хобби: http://${HOST === '0.0.0.0' ? 'localhost' : HOST}:${PORT}`));
