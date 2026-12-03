/** Test-only npm read protocol. Never publishes or modifies an archive. */
import { createServer } from 'node:http';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { basename } from 'node:path';
export const digest = (bytes) => createHash('sha256').update(bytes).digest('hex');
export const integrity = (bytes) => 'sha512-' + createHash('sha512').update(bytes).digest('base64');
export async function readonlyRegistry(paths) {
    const packages = new Map(),
        tarballs = new Map(),
        requests = [];
    for (const path of paths) {
        const bytes = readFileSync(path);
        const manifest = JSON.parse(
            execFileSync('tar', ['-xOzf', path, 'package/package.json'], { encoding: 'utf8' }),
        );
        const tarPath = '/tarballs/' + basename(path);
        const entry = {
            manifest,
            bytes,
            tarPath,
            sha256: digest(bytes),
            integrity: integrity(bytes),
        };
        if (!packages.has(manifest.name)) packages.set(manifest.name, new Map());
        if (packages.get(manifest.name).has(manifest.version) || tarballs.has(tarPath))
            throw new Error('Duplicate registry artifact');
        packages.get(manifest.name).set(manifest.version, entry);
        tarballs.set(tarPath, entry);
    }
    let url;
    const server = createServer((request, response) => {
        const path = decodeURIComponent(new URL(request.url, 'http://localhost').pathname);
        if (!['GET', 'HEAD'].includes(request.method)) {
            response.writeHead(405).end();
            return;
        }
        const tar = tarballs.get(path);
        if (tar) {
            requests.push({
                kind: 'tarball',
                name: tar.manifest.name,
                version: tar.manifest.version,
                sha256: tar.sha256,
                integrity: tar.integrity,
            });
            response.writeHead(200, { 'Content-Type': 'application/octet-stream' });
            response.end(request.method === 'HEAD' ? undefined : tar.bytes);
            return;
        }
        const versions = packages.get(path.slice(1));
        if (!versions) {
            requests.push({ kind: 'missing', path });
            response
                .writeHead(404, { 'Content-Type': 'application/json' })
                .end(JSON.stringify({ error: 'Not found in isolated AUR registry' }));
            return;
        }
        requests.push({ kind: 'metadata', name: path.slice(1) });
        const entries = [...versions.values()];
        // Controlled test tag; no public dist-tag is created. Current archive is first.
        const metadata = {
            name: path.slice(1),
            'dist-tags': { latest: entries[0].manifest.version },
            versions: Object.fromEntries(
                entries.map((entry) => [
                    entry.manifest.version,
                    {
                        ...entry.manifest,
                        dist: {
                            tarball: url + entry.tarPath,
                            integrity: entry.integrity,
                            shasum: createHash('sha1').update(entry.bytes).digest('hex'),
                        },
                    },
                ]),
            ),
        };
        response
            .writeHead(200, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' })
            .end(request.method === 'HEAD' ? undefined : JSON.stringify(metadata));
    });
    await new Promise((resolve, reject) => {
        server.once('error', reject);
        server.listen(0, '127.0.0.1', resolve);
    });
    url = `http://127.0.0.1:${server.address().port}`;
    return {
        url,
        requests,
        packages,
        close: async () => {
            server.closeAllConnections();
            await new Promise((resolve) => server.close(resolve));
        },
    };
}
