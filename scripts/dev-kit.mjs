import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import {
    copyFileSync,
    existsSync,
    mkdirSync,
    mkdtempSync,
    readFileSync,
    renameSync,
    rmSync,
    writeFileSync,
} from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { distributionPackages } from './package-metadata.mjs';
import { assertDistributionMetadata, isDevelopmentVersion } from './release-metadata.mjs';
import { verifyDistributionInventory } from './distribution-inventory.mjs';
import { fingerprint, inventory } from './verification-run.mjs';

const json = (path) => JSON.parse(readFileSync(path, 'utf8'));
const serialize = (value) => JSON.stringify(value, null, 2) + '\n';

export function candidateIdentity(manifest, receipt, revision) {
    assert.equal(manifest.task, 'pack');
    assert.equal(manifest.status, 'success');
    assert.equal(manifest.exitCode, 0);
    assert.equal(manifest.accepted, false);
    assert.ok(manifest.endedAt);
    assert.equal(manifest.source.commit, revision);
    assert.equal(manifest.source.status.trim(), '');
    assert.equal(receipt.sourceCommit, revision);
    assert.equal(receipt.sourceStatus.trim(), '');
    assert.equal(receipt.sourceTreeSha256, manifest.source.sha256);
    const version = receipt.packages[0].version;
    assert.ok(isDevelopmentVersion(version));
    for (const pkg of receipt.packages) {
        assert.equal(pkg.version, version);
        assertDistributionMetadata(pkg);
    }
    return {
        version,
        commit: revision,
        sourceSha256: manifest.source.sha256,
        environment: manifest.environment,
        packages: receipt.packages
            .map(({ name, archive, sha256, integrity }) => ({ name, archive, sha256, integrity }))
            .sort((a, b) => a.name.localeCompare(b.name)),
    };
}

// Exclusive creation reserves the identity even if delivery is interrupted.
export function reserveCandidate(ledger, identity) {
    const path = join(ledger, `${identity.version}.json`);
    try {
        writeFileSync(path, serialize(identity), { flag: 'wx' });
    } catch (error) {
        if (error.code !== 'EEXIST') throw error;
        assert.deepEqual(json(path), identity, 'Conflicting candidate identity');
    }
}

export function createKit(run, output, ledger, revision) {
    const manifest = json(join(run, 'manifest.json'));
    const artifacts = join(run, 'artifacts');
    const receipt = json(join(artifacts, 'distribution-packages.json'));
    const identity = candidateIdentity(manifest, receipt, revision);
    assert.equal(fingerprint(inventory(join(run, 'source'))), manifest.source.sha256);
    assert.deepEqual(inventory(artifacts), manifest.artifacts);
    assert.deepEqual(inventory(join(run, 'logs')), manifest.logs);
    verifyDistributionInventory(receipt.packages, artifacts);
    for (const expected of distributionPackages) {
        const entry = receipt.packages.find((pkg) => pkg.name === expected.name);
        const actual = JSON.parse(
            execFileSync('tar', ['-xOzf', join(artifacts, entry.archive), 'package/package.json'], {
                encoding: 'utf8',
            }),
        );
        assert.equal(actual.name, expected.name);
        assert.equal(actual.version, identity.version);
        assertDistributionMetadata(actual);
        for (const field of ['dependencies', 'peerDependencies']) {
            for (const [name, version] of Object.entries(expected[field] ?? {})) {
                if (distributionPackages.some((pkg) => pkg.name === name))
                    assert.equal(actual[field]?.[name], version);
            }
        }
    }
    assert.ok(!existsSync(output), 'Output already exists');
    const staging = mkdtempSync(join(dirname(output), '.aur-dev-kit-'));
    try {
        mkdirSync(join(staging, 'packages'));
        for (const pkg of identity.packages)
            copyFileSync(join(artifacts, pkg.archive), join(staging, 'packages', pkg.archive));
        verifyDistributionInventory(receipt.packages, join(staging, 'packages'));
        for (const name of ['manifest.json']) copyFileSync(join(run, name), join(staging, name));
        copyFileSync(
            join(artifacts, 'distribution-packages.json'),
            join(staging, 'distribution-packages.json'),
        );
        const source = join(run, 'source');
        for (const { path } of manifest.source.files) {
            if (
                !/^(README(_es)?\.md|llms\.txt|LICENSE|NOTICE|docs\/[^/]+\.md|docs\/(architecture|contracts|es)\/[^/]+\.md|package-lock\.json)$/.test(
                    path,
                )
            )
                continue;
            const destination = join(staging, path);
            mkdirSync(dirname(destination), { recursive: true });
            copyFileSync(join(source, path), destination);
        }
        writeFileSync(join(staging, 'CANDIDATE.json'), serialize(identity));
        writeFileSync(join(staging, 'DOCUMENTATION-COMMIT'), revision + '\n');
        writeFileSync(
            join(staging, 'DEVELOPMENT-KIT.md'),
            `# Local development candidate ${identity.version}\n\nNot a public release or complete acceptance. Do not publish. The included public guides describe the published baseline; use the exact local archives instead of their npm installation commands. Standard: install all eight archives together with strict peer resolution. Minimal: install aur-minimal, runtime and Default together. Verify KIT-SHA256SUMS before importing.\n`,
        );
        writeFileSync(
            join(staging, 'KIT-SHA256SUMS'),
            inventory(staging)
                .map(({ path, sha256 }) => `${sha256}  ${path}\n`)
                .join(''),
        );
        reserveCandidate(ledger, identity);
        assert.ok(!existsSync(output), 'Output already exists');
        renameSync(staging, output);
    } finally {
        rmSync(staging, { recursive: true, force: true });
    }
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
    createKit(...process.argv.slice(2));
    console.log('Development kit: PASS');
}
