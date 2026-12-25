import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { test } from 'node:test';
import { candidateIdentity, copyKitDocumentation, reserveCandidate } from '../scripts/dev-kit.mjs';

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

test('development kit copies the complete public tree and rejects missing documents or links', () => {
    const root = mkdtempSync(join(tmpdir(), 'aur-kit-docs-'));
    try {
        const source = join(root, 'source');
        const output = join(root, 'output');
        const documents = {
            'README.md': 'Root',
            'docs/public/README.md': '[Root](../../README.md)',
            'docs/public/en/getting-started/contracts/consumer-integration.md': 'Contract',
            'docs/public/es/getting-started/ai-integration.md':
                '[Contract](../../en/getting-started/contracts/consumer-integration.md)',
            'docs/public/en/assets/example.svg': '<svg/>',
            'docs/contracts/development-distribution.md': 'Distribution',
        };
        for (const [path, content] of Object.entries(documents)) {
            mkdirSync(dirname(join(source, path)), { recursive: true });
            writeFileSync(join(source, path), content);
        }
        const files = Object.keys(documents).map((path) => ({ path }));
        copyKitDocumentation(source, output, files);
        for (const [path, content] of Object.entries(documents))
            assert.equal(readFileSync(join(output, path), 'utf8'), content);
        assert.throws(
            () =>
                copyKitDocumentation(
                    source,
                    output,
                    files.filter(({ path }) => !path.endsWith('consumer-integration.md')),
                ),
            /Missing public documentation:/,
        );
        writeFileSync(join(source, 'docs/public/README.md'), '[Missing](missing.md)');
        assert.throws(
            () => copyKitDocumentation(source, output, files),
            /Missing public documentation link:/,
        );
    } finally {
        rmSync(root, { recursive: true, force: true });
    }
});
