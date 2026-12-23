import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { candidateIdentity, reserveCandidate } from '../scripts/dev-kit.mjs';

const manifest = {
    task: 'pack',
    status: 'success',
    exitCode: 0,
    accepted: false,
    endedAt: 'now',
    source: { commit: 'commit', status: '', sha256: 'digest' },
    environment: {},
};
const receipt = {
    sourceCommit: 'commit',
    sourceStatus: '',
    sourceTreeSha256: 'digest',
    packages: [
        {
            name: 'example',
            version: '0.9.0-beta.2-dev.1',
            private: true,
            archive: 'example.tgz',
            sha256: 'hash',
            integrity: 'sri',
        },
    ],
};

test('candidate identity requires clean successful pack and matching provenance', () => {
    assert.equal(candidateIdentity(manifest, receipt, 'commit').version, '0.9.0-beta.2-dev.1');
    assert.throws(() => candidateIdentity({ ...manifest, status: 'failure' }, receipt, 'commit'));
    assert.throws(() =>
        candidateIdentity(
            { ...manifest, source: { ...manifest.source, status: ' M file' } },
            receipt,
            'commit',
        ),
    );
    assert.throws(() =>
        candidateIdentity(manifest, { ...receipt, sourceTreeSha256: 'other' }, 'commit'),
    );
    assert.throws(() => candidateIdentity(manifest, receipt, 'other'));
});

test('candidate identity rejects public or mixed package metadata', () => {
    for (const change of [{ private: false }, { version: '0.9.0-beta.2' }, { publishConfig: {} }]) {
        assert.throws(() =>
            candidateIdentity(
                manifest,
                { ...receipt, packages: [{ ...receipt.packages[0], ...change }] },
                'commit',
            ),
        );
    }
});

test('retained ledger allows identical identity but refuses conflicting reuse', () => {
    const ledger = mkdtempSync(join(tmpdir(), 'aur-ledger-'));
    try {
        const identity = candidateIdentity(manifest, receipt, 'commit');
        reserveCandidate(ledger, identity);
        reserveCandidate(ledger, identity);
        assert.throws(
            () => reserveCandidate(ledger, { ...identity, commit: 'other' }),
            /Conflicting candidate identity/,
        );
    } finally {
        rmSync(ledger, { recursive: true, force: true });
    }
});
