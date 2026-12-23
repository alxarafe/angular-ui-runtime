import assert from 'node:assert/strict';

// Validate publication metadata only; this helper never authorizes or performs publication.
export function assertPublicBetaMetadata(pkg) {
    assert.equal(pkg.private, false);
    assert.deepEqual(pkg.publishConfig, {
        access: 'public',
        tag: 'beta',
        registry: 'https://registry.npmjs.org/',
    });
}
