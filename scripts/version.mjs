import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { THEME_IDS } from './package-metadata.mjs';

import {
    assertDistributionMetadata,
    setDistributionMetadata,
    versionPattern,
} from './release-metadata.mjs';

export { versionPattern };
const packagePaths = [
    'projects/ui-runtime/package.json',
    ...THEME_IDS.map((id) => `packages/themes/${id}/package.json`),
    'packages/aur-minimal/package.json',
    'packages/aur/package.json',
];

// Plan every edit before touching the working tree. Historical documents are not inputs.
export function planVersion(read, target) {
    const changes = new Map();
    const workspace = JSON.parse(read('package.json'));
    const current = workspace.version;
    assert.match(current, versionPattern);
    if (target !== undefined) assert.match(target, versionPattern);
    const next = target ?? current;
    const packages = packagePaths.map((path) => JSON.parse(read(path)));
    const names = new Set(packages.map((pkg) => pkg.name));
    assert.equal(names.size, 8);
    function update(path, edit) {
        const original = read(path);
        const data = JSON.parse(original);
        edit(data);
        const updated = JSON.stringify(data, null, 2) + '\n';
        if (next !== current && updated !== original) changes.set(path, { original, updated });
    }
    function replaceVersion(data, key = 'version') {
        assert.equal(data[key], current, `Inconsistent ${key}`);
        data[key] = next;
    }
    update('package.json', (data) => replaceVersion(data));
    update('package-lock.json', (data) => {
        replaceVersion(data);
        replaceVersion(data.packages['']);
    });
    for (const path of packagePaths) {
        update(path, (data) => {
            assertDistributionMetadata(data);
            replaceVersion(data);
            setDistributionMetadata(data);
            for (const field of [
                'dependencies',
                'peerDependencies',
                'optionalDependencies',
                'devDependencies',
            ]) {
                for (const name of Object.keys(data[field] ?? {})) {
                    if (names.has(name)) replaceVersion(data[field], name);
                }
            }
        });
    }
    for (const id of THEME_IDS) {
        update(`packages/themes/${id}/theme-package.json`, (data) => {
            replaceVersion(data);
            replaceVersion(data.compatibility, 'uiRuntime');
            if (id !== 'default') replaceVersion(data.compatibility, 'defaultTheme');
        });
    }
    const path = 'projects/ui-runtime/src/public-api.ts';
    const original = read(path);
    const declaration = `export const UI_RUNTIME_VERSION = '${current}';`;
    assert.equal(original.split(declaration).length, 2, 'Inconsistent runtime version export');
    if (next !== current) {
        changes.set(path, {
            original,
            updated: original.replace(declaration, `export const UI_RUNTIME_VERSION = '${next}';`),
        });
    }
    return { current, next, changes };
}

export function applyVersion(plan, read, write) {
    for (const [path, { original }] of plan.changes) assert.equal(read(path), original);
    const attempted = [];
    try {
        for (const [path, { updated }] of plan.changes) {
            attempted.push(path);
            write(path, updated);
        }
    } catch (error) {
        const failures = [];
        for (const path of attempted.reverse()) {
            try {
                write(path, plan.changes.get(path).original);
            } catch (failure) {
                failures.push(failure);
            }
        }
        if (failures.length)
            throw new AggregateError([error, ...failures], 'Version rollback failed');
        throw error;
    }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
    const [root, target, ...extra] = process.argv.slice(2);
    assert.ok(root && extra.length === 0, 'Usage: version.mjs ROOT [VERSION]');
    const read = (path) => readFileSync(join(root, path), 'utf8');
    const plan = planVersion(read, target);
    applyVersion(plan, read, (path, value) => writeFileSync(join(root, path), value));
    console.log(plan.next);
}
