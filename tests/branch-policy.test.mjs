import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { validateBranchPolicy } from '../scripts/branch-policy.mjs';
import { planVersion } from '../scripts/version.mjs';

const read = (path) => readFileSync(path, 'utf8');
function versionRead(version) {
    const { changes } = planVersion(read, version);
    return (path) => changes.get(path)?.updated ?? read(path);
}
const candidate = versionRead('0.9.0-beta.2-dev.1');
const release = versionRead('0.9.0-beta.2');
const pr = (base, head) => ({ event: 'pull_request', base, head });

test('development branches target dev with coordinated metadata', () => {
    for (const head of ['feature/example', 'fix/example']) {
        assert.equal(validateBranchPolicy(candidate, pr('dev', head)), '0.9.0-beta.2-dev.1');
        assert.equal(validateBranchPolicy(release, pr('dev', head)), '0.9.0-beta.2');
    }
});

test('only release and hotfix branches can target main', () => {
    for (const head of ['release/example', 'hotfix/example']) {
        assert.equal(validateBranchPolicy(release, pr('main', head)), '0.9.0-beta.2');
        assert.throws(() => validateBranchPolicy(candidate, pr('main', head)), /Private/);
    }
    for (const head of ['feature/example', 'fix/example', 'dev', 'release/']) {
        assert.throws(() => validateBranchPolicy(release, pr('main', head)), /cannot target/);
    }
});

test('pushes validate protected branch metadata without a PR head', () => {
    assert.equal(validateBranchPolicy(release, { event: 'push', base: 'main' }), '0.9.0-beta.2');
    assert.equal(
        validateBranchPolicy(candidate, { event: 'push', base: 'dev' }),
        '0.9.0-beta.2-dev.1',
    );
    assert.throws(() => validateBranchPolicy(candidate, { event: 'push', base: 'main' }));
});

test('inconsistent package metadata cannot enter main or dev', () => {
    const corrupt = (path) => {
        const value = release(path);
        if (path !== 'packages/aur/package.json') return value;
        return JSON.stringify({ ...JSON.parse(value), private: true });
    };
    assert.throws(() => validateBranchPolicy(corrupt, pr('main', 'release/example')));
    assert.throws(() => validateBranchPolicy(corrupt, pr('dev', 'fix/example')));
});

test('manual verification validates protected branch metadata', () => {
    assert.equal(
        validateBranchPolicy(release, { event: 'workflow_dispatch', base: 'main' }),
        '0.9.0-beta.2',
    );
    assert.equal(
        validateBranchPolicy(candidate, { event: 'workflow_dispatch', base: 'dev' }),
        '0.9.0-beta.2-dev.1',
    );
    assert.throws(() =>
        validateBranchPolicy(candidate, { event: 'workflow_dispatch', base: 'main' }),
    );
});

test('unsupported events and destinations fail closed', () => {
    assert.throws(() => validateBranchPolicy(release, pr('other', 'feature/example')));
    assert.throws(() => validateBranchPolicy(release, { event: 'schedule', base: 'main' }));
    assert.throws(() => validateBranchPolicy(release, pr('dev', 'release/example')));
});
