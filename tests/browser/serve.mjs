import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, resolve, sep } from 'node:path';

const root = resolve('/artifacts/testbed/site');
const types = {
    '.html': 'text/html',
    '.js': 'text/javascript',
    '.css': 'text/css',
    '.json': 'application/json',
    '.png': 'image/png',
    '.webp': 'image/webp',
    '.ttf': 'font/ttf',
};
const server = createServer(async (request, response) => {
    try {
        const url = new URL(request.url, 'http://127.0.0.1');
        if (url.pathname === '/navigation-download.txt') {
            response
                .writeHead(200, {
                    'Content-Type': 'application/octet-stream',
                    'Content-Disposition': 'attachment; filename="navigation.txt"',
                })
                .end('Neutral navigation QA');
            return;
        }
        const distribution = url.pathname.startsWith('/distribution/');
        const base = distribution ? resolve('/artifacts/distribution/site') : root;
        const pathname = distribution ? url.pathname.slice('/distribution'.length) : url.pathname;
        const file = resolve(
            base,
            `.${decodeURIComponent(pathname.endsWith('/') ? `${pathname}index.html` : pathname)}`,
        );
        if (!file.startsWith(`${base}${sep}`)) {
            response.writeHead(403).end();
            return;
        }
        const body = await readFile(file);
        response.writeHead(200, {
            'Content-Type': types[extname(file)] ?? 'application/octet-stream',
            'Cache-Control': 'no-store',
        });
        response.end(body);
    } catch {
        response.writeHead(404).end('Not found');
    }
});
server.listen(4173, process.env['AUR_TESTBED_HOST'] ?? '127.0.0.1', () =>
    console.log('QA testbed listening on port 4173'),
);
for (const signal of ['SIGTERM', 'SIGINT']) process.on(signal, () => server.close());
