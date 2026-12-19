import { assertPublicBetaMetadata } from '../scripts/release-metadata.mjs';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFileSync } from 'node:fs';
import {
    THEME_IDS,
    runtimePackage,
    aurPackage,
    themePackage,
    archiveName,
} from '../scripts/package-metadata.mjs';

const json = (path) => JSON.parse(readFileSync(path, 'utf8'));
test('public beta package metadata and exact prerelease compatibility agree', () => {
    const workspace = json('package.json');
    const lock = json('package-lock.json');
    assert.equal(workspace.private, true);
    assert.equal(workspace.version, runtimePackage.version);
    assert.equal(lock.version, runtimePackage.version);
    assert.equal(lock.packages[''].version, runtimePackage.version);
    assertPublicBetaMetadata(runtimePackage);
    assert.match(runtimePackage.version, /^\d+\.\d+\.\d+-(alpha|beta)\.\d+$/);
    assert.notEqual(runtimePackage.version, '0.2.0');
    for (const id of THEME_IDS) {
        const pkg = themePackage(id);
        const manifest = json(`packages/themes/${id}/theme-package.json`);
        assertPublicBetaMetadata(pkg);
        assert.equal(pkg.peerDependencies[runtimePackage.name], runtimePackage.version);
        assert.equal(manifest.compatibility.uiRuntime, runtimePackage.version);
        assert.equal(manifest.version, pkg.version);
        assert.equal(manifest.package, pkg.name);
        assert.equal(manifest.compatibility.runtimeSnapshotOnly, undefined);
        assert.equal(manifest.compatibility.requiredRuntimeRevision, undefined);
    }
});
test('archive naming permits independent theme version increments', () => {
    const pkg = themePackage('vintage');
    assert.equal(
        archiveName({ ...pkg, version: '0.1.1-alpha.2' }),
        'alxarafe-ui-theme-vintage-0.1.1-alpha.2.tgz',
    );
    assert.throws(() => themePackage('unreviewed'));
});

test('distribution pins only runtime and Default ordinary edges; optional themes require both peers', () => {
    assert.equal(aurPackage.name, '@alxarafe/aur');
    assert.match(aurPackage.version, /^\d+\.\d+\.\d+-(alpha|beta)\.\d+$/);
    assertPublicBetaMetadata(aurPackage);
    assert.deepEqual(Object.keys(aurPackage.dependencies).sort(), [
        '@alxarafe/ui-runtime',
        '@alxarafe/ui-theme-default',
        'tslib',
    ]);
    assert.equal(THEME_IDS.includes('aur'), false);
    assert.deepEqual(
        Object.keys(aurPackage.dependencies)
            .filter((name) => name.startsWith('@alxarafe/'))
            .sort(),
        [runtimePackage.name, themePackage('default').name].sort(),
    );
    assert.equal(aurPackage.dependencies[runtimePackage.name], runtimePackage.version);
    assert.equal(
        aurPackage.dependencies[themePackage('default').name],
        themePackage('default').version,
    );
    assert.equal(aurPackage.peerDependencies['@angular/core'], '^22.0.0');
    for (const id of THEME_IDS) {
        const pkg = themePackage(id);
        assert.deepEqual(Object.keys(pkg.dependencies), ['tslib']);
        if (id !== 'default') {
            assert.equal(
                pkg.peerDependencies[themePackage('default').name],
                themePackage('default').version,
            );
            assert.equal(
                json(`packages/themes/${id}/theme-package.json`).compatibility.defaultTheme,
                themePackage('default').version,
            );
        } else assert.equal(pkg.peerDependencies[pkg.name], undefined);
    }
});

test('public beta metadata rejects missing or unsafe publication settings', () => {
    for (const candidate of [
        { ...runtimePackage, private: true },
        { ...runtimePackage, publishConfig: undefined },
        { ...runtimePackage, publishConfig: { ...runtimePackage.publishConfig, tag: 'latest' } },
        {
            ...runtimePackage,
            publishConfig: { ...runtimePackage.publishConfig, access: 'restricted' },
        },
        {
            ...runtimePackage,
            publishConfig: {
                ...runtimePackage.publishConfig,
                registry: 'https://example.invalid/',
            },
        },
    ]) {
        assert.throws(() => assertPublicBetaMetadata(candidate));
    }
});
