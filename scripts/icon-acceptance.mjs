import { assertPublicBetaMetadata } from './release-metadata.mjs';
/** Historical icon QA: compare the original seven-package distribution against its approved baseline. */
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
const first = JSON.parse(readFileSync('/artifacts/icons/first-packages.json'));
const final = JSON.parse(readFileSync('/artifacts/distribution-packages.json'));
const before = JSON.parse(readFileSync('/artifacts/icons/sizes-before.json'));
const baseline = JSON.parse(readFileSync('/artifacts/icons-before-packages.json'));
const after = JSON.parse(readFileSync('/artifacts/icons/sizes-after.json'));
assert.equal(first.sourceCommit, final.sourceCommit);
assert.equal(first.sourceStatus, final.sourceStatus);
assert.equal(first.sourceTreeSha256, final.sourceTreeSha256);
assert.equal(final.packages.length, 7);
const packages = final.packages.map((pkg) => {
    const original = first.packages.find((p) => p.name === pkg.name);
    const bytes = readFileSync('/artifacts/' + pkg.archive);
    const sha256 = createHash('sha256').update(bytes).digest('hex');
    const integrity = 'sha512-' + createHash('sha512').update(bytes).digest('base64');
    assert.equal(pkg.sha256, original.sha256, pkg.name + ' SHA-256 reproducibility');
    assert.equal(pkg.integrity, original.integrity, pkg.name + ' SRI reproducibility');
    assert.equal(sha256, pkg.sha256);
    assert.equal(integrity, pkg.integrity);
    assertPublicBetaMetadata(pkg);
    assert.equal(pkg.version, original.version);
    assert.deepEqual(pkg.dependencies, original.dependencies);
    assert.deepEqual(pkg.peerDependencies, original.peerDependencies);
    const old = before.packages.find((p) => p.name === pkg.name);
    assert.equal(pkg.version, old.version);
    const approved = baseline.packages.find((p) => p.name === pkg.name);
    assert.deepEqual(pkg.dependencies, approved.dependencies);
    assert.deepEqual(pkg.peerDependencies, approved.peerDependencies);
    return {
        name: pkg.name,
        version: pkg.version,
        beforeBytes: old.bytes,
        afterBytes: bytes.length,
        deltaBytes: bytes.length - old.bytes,
        sha256,
        integrity,
        reproducible: true,
    };
});
const bundles = after.bundles.map((bundle) => {
    const old = before.bundles.find((b) => b.consumer === bundle.consumer);
    assert(old);
    return {
        consumer: bundle.consumer,
        before: old,
        after: bundle,
        delta: {
            bytes: bundle.bytes - old.bytes,
            gzipBytes: bundle.gzipBytes - old.gzipBytes,
            brotliBytes: bundle.brotliBytes - old.brotliBytes,
        },
    };
});
writeFileSync(
    '/artifacts/icons/reproducibility-and-size.json',
    JSON.stringify(
        {
            result: 'passed',
            sourceCommit: final.sourceCommit,
            sourceTreeSha256: final.sourceTreeSha256,
            sourceStatus: final.sourceStatus,
            packages,
            bundles,
            note: 'Complete Default reference catalog is retained where referenced. No individual-icon tree-shaking guarantee.',
        },
        null,
        2,
    ),
);
console.log(
    'PASS: 7/7 beta candidate archives reproducible by SHA-256 and SHA-512 SRI; package and installed-consumer size comparison recorded.',
);
