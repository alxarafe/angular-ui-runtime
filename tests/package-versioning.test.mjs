import {
    assertPublicBetaMetadata,
    assertDistributionMetadata,
    versionPattern,
} from '../scripts/release-metadata.mjs';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFileSync } from 'node:fs';
import {
    THEME_IDS,
    runtimePackage,
    minimalPackage,
    aurPackage,
    themePackage,
    archiveName,
} from '../scripts/package-metadata.mjs';

const json = (path) => JSON.parse(readFileSync(path, 'utf8'));
test('distribution package metadata and exact prerelease compatibility agree', () => {
    const workspace = json('package.json');
    const lock = json('package-lock.json');
    assert.equal(workspace.private, true);
    assert.equal(workspace.version, runtimePackage.version);
    assert.equal(lock.version, runtimePackage.version);
    assert.equal(lock.packages[''].version, runtimePackage.version);
    assertDistributionMetadata(runtimePackage);
    assert.match(runtimePackage.version, versionPattern);
    assert.notEqual(runtimePackage.version, '0.2.0');
    for (const id of THEME_IDS) {
        const pkg = themePackage(id);
        const manifest = json(`packages/themes/${id}/theme-package.json`);
        assertDistributionMetadata(pkg);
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

test('standard and minimal facades pin only their declared internal ordinary dependencies', () => {
    assert.equal(aurPackage.name, '@alxarafe/aur');
    assert.equal(minimalPackage.name, '@alxarafe/aur-minimal');
    assert.equal(THEME_IDS.includes('aur'), false);
    assert.equal(THEME_IDS.includes('aur-minimal'), false);

    const facadeCases = [
        {
            pkg: minimalPackage,
            dependencies: [runtimePackage, themePackage('default')],
        },
        {
            pkg: aurPackage,
            dependencies: [
                minimalPackage,
                ...THEME_IDS.filter((id) => id !== 'default').map(themePackage),
            ],
        },
    ];
    for (const { pkg, dependencies } of facadeCases) {
        assertDistributionMetadata(pkg);
        assert.match(pkg.version, versionPattern);
        assert.deepEqual(
            Object.keys(pkg.dependencies).sort(),
            [...dependencies.map(({ name }) => name), 'tslib'].sort(),
        );
        assert.deepEqual(
            Object.keys(pkg.dependencies)
                .filter((name) => name.startsWith('@alxarafe/'))
                .sort(),
            dependencies.map(({ name }) => name).sort(),
        );
        for (const dependency of dependencies)
            assert.equal(pkg.dependencies[dependency.name], dependency.version);
        assert.equal(pkg.dependencies.tslib, '^2.8.1');
        assert.deepEqual(pkg.peerDependencies, { '@angular/core': '^22.0.0' });
    }

    for (const id of THEME_IDS) {
        const pkg = themePackage(id);
        assert.deepEqual(Object.keys(pkg.dependencies), ['tslib']);
        assert.equal(pkg.peerDependencies[runtimePackage.name], runtimePackage.version);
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
    const publicPackage = {
        ...runtimePackage,
        version: '0.9.0-beta.1',
        private: false,
        publishConfig: { access: 'public', tag: 'beta', registry: 'https://registry.npmjs.org/' },
    };
    for (const candidate of [
        { ...publicPackage, private: true },
        { ...publicPackage, publishConfig: undefined },
        { ...publicPackage, publishConfig: { ...publicPackage.publishConfig, tag: 'latest' } },
        {
            ...publicPackage,
            publishConfig: { ...publicPackage.publishConfig, access: 'restricted' },
        },
        {
            ...publicPackage,
            publishConfig: {
                ...publicPackage.publishConfig,
                registry: 'https://example.invalid/',
            },
        },
    ]) {
        assert.throws(() => assertPublicBetaMetadata(candidate));
    }
});

test('development metadata is private and cannot pass publication validation', () => {
    const candidate = { version: '0.9.0-beta.2-dev.1', private: true };
    assertDistributionMetadata(candidate);
    assert.throws(() => assertPublicBetaMetadata(candidate));
    assert.throws(() => assertDistributionMetadata({ ...candidate, private: false }));
    const publicConfig = { access: 'public', tag: 'beta', registry: 'https://registry.npmjs.org/' };
    assert.throws(() => assertDistributionMetadata({ ...candidate, publishConfig: publicConfig }));
    assert.throws(() =>
        assertPublicBetaMetadata({ ...candidate, private: false, publishConfig: publicConfig }),
    );
});
