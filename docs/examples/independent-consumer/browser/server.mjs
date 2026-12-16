import { createServer } from 'node:http';
import { createReadStream, statSync } from 'node:fs';
import { resolve, extname, sep } from 'node:path';
const root = '/artifacts/site';
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };
createServer((req, res) => {
    try {
        const path = resolve(root, '.' + decodeURIComponent(new URL(req.url, 'http://localhost').pathname));
        const file = path === root ? root + '/index.html' : path;
        if (!file.startsWith(root + sep) || !statSync(file).isFile()) throw new Error('Not found');
        res.setHeader('Content-Type', types[extname(file)] ?? 'application/octet-stream');
        createReadStream(file).pipe(res);
    } catch { res.statusCode = 404; res.end('Not found'); }
}).listen(4173, '127.0.0.1');
