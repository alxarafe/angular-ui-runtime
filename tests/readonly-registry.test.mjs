import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { readonlyRegistry, digest, integrity } from '../scripts/readonly-registry.mjs';
test('isolated registry serves original archive bytes, metadata/SRI and no write or unknown scope fallback', async () => {
    const path = 'tests/fixtures/historical-runtime/runtime-0.2.0.tgz';
    const registry = await readonlyRegistry([path]);
    try {
        const metadata = await (await fetch(registry.url + '/@alxarafe%2fui-runtime')).json();
        const pkg = metadata.versions['0.2.0'];
        assert.equal(pkg.name, '@alxarafe/ui-runtime');
        const bytes = Buffer.from(await (await fetch(pkg.dist.tarball)).arrayBuffer());
        assert.equal(digest(bytes), digest(readFileSync(path)));
        assert.equal(pkg.dist.integrity, integrity(bytes));
        assert.equal((await fetch(registry.url + '/@alxarafe/missing')).status, 404);
        assert.equal(
            (await fetch(registry.url + '/@alxarafe/ui-runtime', { method: 'PUT' })).status,
            405,
        );
        assert(registry.requests.some((row) => row.kind === 'tarball'));
    } finally {
        await registry.close();
    }
});
