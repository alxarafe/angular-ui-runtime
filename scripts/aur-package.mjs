import { assertPublicBetaMetadata } from './release-metadata.mjs';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { cpSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createHash } from 'node:crypto';
import {
    aurPackage,
    minimalPackage,
    runtimePackage,
    defaultPackage,
    THEME_IDS,
    themePackage,
    archivePath,
    archiveName,
} from './package-metadata.mjs';
import { assertConsumerLockPreserved } from './consumer-lock.mjs';
const sha = (bytes) => createHash('sha256').update(bytes).digest('hex');
const sri = (bytes) => 'sha512-' + createHash('sha512').update(bytes).digest('base64');
function buildFacade(facade, source, dependencies) {
    const workspace = mkdtempSync(join(tmpdir(), 'aur-facade-'));
    const run = (cmd, args, cwd = workspace) => execFileSync(cmd, args, { cwd, stdio: 'inherit' });
    try {
        cpSync(source, join(workspace, 'facade'), { recursive: true });
        for (const file of ['package.json', 'package-lock.json'])
            cpSync(file, join(workspace, file));
        const lock = readFileSync(join(workspace, 'package-lock.json'), 'utf8');
        run('npm', ['ci', '--no-audit', '--no-fund']);
        const tree = () =>
            JSON.parse(readFileSync(join(workspace, 'node_modules/.package-lock.json'))).packages;
        const before = tree();
        const inputs = dependencies.map((pkg, i) => {
            const bytes = readFileSync(archivePath(pkg));
            cpSync(archivePath(pkg), join(workspace, `input-${i}.tgz`));
            return {
                name: pkg.name,
                version: pkg.version,
                archive: archiveName(pkg),
                sha256: sha(bytes),
                integrity: sri(bytes),
            };
        });
        run('npm', [
            'install',
            '--no-save',
            '--strict-peer-deps',
            '--no-audit',
            '--no-fund',
            ...inputs.map((_, i) => `./input-${i}.tgz`),
        ]);
        assert.equal(readFileSync(join(workspace, 'package-lock.json'), 'utf8'), lock);
        assertConsumerLockPreserved(
            JSON.parse(lock).packages,
            before,
            tree(),
            dependencies.slice(1).map((pkg) => pkg.name),
        );
        const defaultEvidence = JSON.parse(
            readFileSync(join(workspace, 'node_modules', defaultPackage.name, 'conformance.json')),
        );
        assert.equal(defaultEvidence.runtime.archiveSha256, inputs[0].sha256);
        assert.equal(defaultEvidence.sourceCommit, process.env.AUR_SOURCE_COMMIT);
        assert.equal(defaultEvidence.sourceTreeSha256, process.env.AUR_SOURCE_TREE_SHA256);
        const root = join(workspace, 'facade');
        run(join(workspace, 'node_modules/.bin/ngc'), ['-p', 'tsconfig.test.json'], root);
        run('node', ['--import', '@angular/compiler', '--test', 'tests/providers.test.mjs'], root);
        run(
            join(workspace, 'node_modules/.bin/ng-packagr'),
            ['-p', 'ng-package.json', '-c', 'tsconfig.lib.json'],
            root,
        );
        const dist = join(workspace, 'dist');
        const pkg = JSON.parse(readFileSync(join(dist, 'package.json')));
        assert.deepEqual(pkg.dependencies, facade.dependencies);
        assert.deepEqual(pkg.peerDependencies, facade.peerDependencies);
        assertPublicBetaMetadata(pkg);
        assert.deepEqual(pkg.sideEffects, facade.sideEffects);
        for (const [key, value] of Object.entries(facade.exports))
            assert.equal(pkg.exports[key], value);
        const bundle = readFileSync(join(dist, pkg.exports['.'].default), 'utf8');
        const imports = [...bundle.matchAll(/(?:from|import)\s*['"]([^'"]+)['"]/g)].map(
            (m) => m[1],
        );
        for (const name of Object.keys(facade.dependencies).filter((name) => name !== 'tslib'))
            assert(imports.includes(name), `Missing external import: ${name}`);
        assert(
            imports.every((name) =>
                ['@angular/core', ...Object.keys(facade.dependencies)].includes(name),
            ),
        );
        assert(
            !/ɵɵ(?:ngDeclare|define)(?:Component|Injectable)|class ThemeRegistry|class ThemeResolver/.test(
                bundle,
            ),
            'Facade must not embed runtime/Default implementations',
        );
        for (const file of Object.values(facade.exports))
            assert.equal(
                readFileSync(join(dist, file), 'utf8'),
                readFileSync(join(source, file), 'utf8'),
            );
        const [packed] = JSON.parse(
            execFileSync('npm', ['pack', dist, '--json', '--pack-destination', '/artifacts'], {
                encoding: 'utf8',
            }),
        );
        assert.equal(packed.filename, archiveName(facade));
        assert(
            !packed.files.some(({ path }) =>
                /(^|\/)(src|tests|out-tests|node_modules|apps|scripts)\//.test(path),
            ),
        );
        for (const file of [
            'LICENSE',
            'NOTICE',
            'README.md',
            ...Object.values(facade.exports).map((p) => p.slice(2)),
        ])
            assert(packed.files.some((x) => x.path === file));
        const sourceFiles = readdirSync(source, { recursive: true }).sort();
        return {
            facadeSourceSha256: sha(
                sourceFiles
                    .filter((p) => /\.(ts|mjs|json|css|md)$|^(LICENSE|NOTICE)$/.test(p))
                    .map((p) => `${p}\0${sha(readFileSync(join(source, p)))}`)
                    .join('\n'),
            ),
            toolchainLockSha256: sha(lock),
            buildInputs: inputs,
        };
    } finally {
        rmSync(workspace, { recursive: true, force: true });
    }
}
const minimal = buildFacade(minimalPackage, 'packages/aur-minimal', [
    runtimePackage,
    defaultPackage,
]);
const standard = buildFacade(aurPackage, 'packages/aur', [
    runtimePackage,
    ...THEME_IDS.map(themePackage),
    minimalPackage,
]);
const inventory = [runtimePackage, ...THEME_IDS.map(themePackage), minimalPackage, aurPackage].map(
    (pkg) => {
        const bytes = readFileSync(archivePath(pkg));
        return {
            name: pkg.name,
            version: pkg.version,
            archive: archiveName(pkg),
            sha256: sha(bytes),
            integrity: sri(bytes),
            private: pkg.private,
            publishConfig: pkg.publishConfig,
            dependencies: pkg.dependencies,
            peerDependencies: pkg.peerDependencies,
        };
    },
);
const evidence = {
    sourceCommit: process.env.AUR_SOURCE_COMMIT,
    sourceStatus: process.env.AUR_SOURCE_STATUS,
    sourceTreeSha256: process.env.AUR_SOURCE_TREE_SHA256,
    facades: { minimal, standard },
    packages: inventory,
};
writeFileSync('/artifacts/distribution-packages.json', JSON.stringify(evidence, null, 2));
console.log('FACADE PACK PASS: both APF facades and eight-package SHA/SRI inventory');
