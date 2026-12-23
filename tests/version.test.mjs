import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { applyVersion, planVersion, versionPattern } from '../scripts/version.mjs';

const read = (path) => readFileSync(path, 'utf8');
const target =
    JSON.parse(read('package.json')).version === '0.9.0-beta.2-dev.1'
        ? '0.9.0-beta.2-dev.2'
        : '0.9.0-beta.2-dev.1';

test('version syntax rejects malformed candidates', () => {
    assert.match(target, versionPattern);
    for (const invalid of ['0.9.0-beta.2-dev.0', '0.9.0-beta.2-dev.01', '0.9.0', 'v0.9.0-beta.2']) {
        assert.doesNotMatch(invalid, versionPattern);
    }
});

test('version plan updates all active metadata without changing external lock resolutions', () => {
    const plan = planVersion(read, target);
    assert.equal(plan.changes.size, 16);
    const lock = plan.changes.get('package-lock.json');
    const before = JSON.parse(lock.original);
    const after = JSON.parse(lock.updated);
    before.version = target;
    before.packages[''].version = target;
    assert.deepEqual(after, before);
    const files = new Map([...plan.changes].map(([path, entry]) => [path, entry.original]));
    applyVersion(
        plan,
        (path) => files.get(path),
        (path, value) => files.set(path, value),
    );
    assert.equal(planVersion((path) => files.get(path)).current, target);
    assert.equal(planVersion((path) => files.get(path)).changes.size, 0);
});

test('inconsistent input is rejected before mutation', () => {
    assert.throws(() =>
        planVersion((path) => {
            const value = read(path);
            if (path !== 'packages/aur/package.json') return value;
            return JSON.stringify({ ...JSON.parse(value), version: '0.1.0-beta.1' });
        }, target),
    );
});

test('write failure restores previous contents', () => {
    const plan = planVersion(read, target);
    const files = new Map([...plan.changes].map(([path, entry]) => [path, entry.original]));
    const original = new Map(files);
    let writes = 0;
    assert.throws(() =>
        applyVersion(
            plan,
            (path) => files.get(path),
            (path, value) => {
                files.set(path, value);
                if (++writes === 2) throw new Error('simulated failure');
            },
        ),
    );
    assert.deepEqual(files, original);
});

test('version transitions protect all eight packages and restore public metadata', () => {
    const plan = planVersion(read, target);
    const files = new Map([...plan.changes].map(([path, entry]) => [path, entry.updated]));
    const candidateRead = (path) => files.get(path) ?? read(path);
    const manifests = [...files.keys()].filter((path) => path.endsWith('/package.json'));
    assert.equal(manifests.length, 8);
    for (const path of manifests) {
        const pkg = JSON.parse(candidateRead(path));
        assert.equal(pkg.private, true);
        assert.equal(pkg.publishConfig, undefined);
    }
    const release = planVersion(candidateRead, '0.9.0-beta.2');
    for (const path of manifests) {
        const pkg = JSON.parse(release.changes.get(path).updated);
        assert.equal(pkg.private, false);
        assert.deepEqual(pkg.publishConfig, {
            access: 'public',
            tag: 'beta',
            registry: 'https://registry.npmjs.org/',
        });
    }
});
