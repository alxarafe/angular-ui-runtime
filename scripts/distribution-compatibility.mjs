import { assertDistributionMetadata } from './release-metadata.mjs';
import assert from 'node:assert/strict';
import { spawn, execFileSync } from 'node:child_process';
import {
    cpSync,
    mkdtempSync,
    mkdirSync,
    readFileSync,
    writeFileSync,
    rmSync,
    realpathSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { readonlyRegistry, digest } from './readonly-registry.mjs';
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
const destination = '/artifacts/distribution';
mkdirSync(destination, { recursive: true });
const workspaces = [];
const workspace = (label) => {
    const dir = mkdtempSync(join(tmpdir(), `aur-distribution-${label}-`));
    workspaces.push(dir);
    return dir;
};
const logFiles = new Map();
async function run(cwd, args, { failure = false, env = {} } = {}) {
    const command = args[0],
        argv = args.slice(1);
    const result = await new Promise((resolve, reject) => {
        const child = spawn(command, argv, {
            cwd,
            env: { ...process.env, npm_config_cache: join(cwd, 'cache'), ...env },
            stdio: ['ignore', 'pipe', 'pipe'],
        });
        let output = '';
        child.stdout.on('data', (bytes) => {
            output += bytes;
        });
        child.stderr.on('data', (bytes) => {
            output += bytes;
        });
        child.once('error', reject);
        child.once('close', (code) => resolve({ code, output }));
    });
    const log = logFiles.get(cwd);
    if (log)
        writeFileSync(log, readFileSync(log, 'utf8') + `\n$ ${args.join(' ')}\n` + result.output);
    if (result.code !== 0 && !failure)
        throw new Error(`${args.join(' ')} failed (${result.code}): ${result.output.slice(-6000)}`);
    return result;
}
const originals = [runtimePackage, ...THEME_IDS.map(themePackage), minimalPackage, aurPackage];
const catalog = new Map(originals.map((pkg) => [pkg.name, pkg]));
const fixturePaths = [];
let registry;
try {
    // These private APF fixtures are test data, never part of the public distribution.
    const tools = workspace('fixtures');
    for (const file of ['package.json', 'package-lock.json']) cpSync(file, join(tools, file));
    await run(tools, ['npm', 'ci', '--no-audit', '--no-fund']);
    cpSync(archivePath(runtimePackage), join(tools, 'runtime.tgz'));
    await run(tools, [
        'npm',
        'install',
        '--no-save',
        '--strict-peer-deps',
        '--no-audit',
        '--no-fund',
        './runtime.tgz',
    ]);
    for (const renderer of [false, true]) {
        const id = renderer ? 'override' : 'css',
            name = `@alxarafe/qa-${id}`;
        const root = join(tools, id);
        mkdirSync(join(root, 'src'), { recursive: true });
        const pkg = {
            name,
            version: '0.0.0',
            private: true,
            type: 'module',
            license: 'Apache-2.0',
            peerDependencies: {
                '@angular/core': '^22.0.0',
                '@alxarafe/ui-runtime': runtimePackage.version,
            },
            dependencies: { tslib: '^2.8.1' },
            sideEffects: ['./theme.css'],
            exports: { './theme.css': './theme.css' },
        };
        catalog.set(name, pkg);
        writeFileSync(join(root, 'package.json'), JSON.stringify(pkg));
        cpSync('packages/aur/tsconfig.lib.json', join(root, 'tsconfig.lib.json'));
        writeFileSync(
            join(root, 'ng-package.json'),
            JSON.stringify({
                dest: `../dist-${id}`,
                lib: { entryFile: 'src/public-api.ts' },
                assets: ['theme.css'],
            }),
        );
        writeFileSync(join(root, 'theme.css'), `.theme-qa-${id} { color: rgb(17, 34, 51); }\n`);
        writeFileSync(
            join(root, 'src/public-api.ts'),
            renderer
                ? `import {Component,input,output} from '@angular/core'; import {type ThemeDefinition,type FieldRendererContext,type FieldValue} from '@alxarafe/ui-runtime';
@Component({selector:'qa-external-renderer',template:'<label [for]="context().id">{{context().label}}</label><input [id]="context().id" [value]="context().value" (input)="valueChange.emit($any($event.target).value)" />'})
export class ExternalRenderer { readonly context=input.required<FieldRendererContext>(); readonly valueChange=output<FieldValue>(); }
export const EXTERNAL_THEME: ThemeDefinition={id:'qa-override',cssClass:'theme-qa-override',overrides:{'field.STRING':ExternalRenderer}};`
                : `import type {ThemeDefinition} from '@alxarafe/ui-runtime'; export const EXTERNAL_THEME: ThemeDefinition={id:'qa-css',cssClass:'theme-qa-css'};`,
        );
        await run(root, [
            join(tools, 'node_modules/.bin/ng-packagr'),
            '-p',
            'ng-package.json',
            '-c',
            'tsconfig.lib.json',
        ]);
        await run(tools, ['npm', 'pack', join(tools, `dist-${id}`), '--pack-destination', tools]);
        fixturePaths.push(join(tools, archiveName(pkg)));
    }
    registry = await readonlyRegistry([
        ...originals.map((pkg) => archivePath(pkg)),
        ...fixturePaths,
        resolve('tests/fixtures/historical-runtime/runtime-0.2.0.tgz'),
    ]);
    const themeEntries = (ids) =>
        ids.map((id) => [
            themePackage(id).name,
            JSON.parse(readFileSync(`packages/themes/${id}/theme-package.json`)).themes[0]
                .definitionExport,
        ]);
    const cases = [
        { id: 'A', direct: [aurPackage.name], facade: true, themes: [], build: true, ci: true },
        { id: 'M', direct: [minimalPackage.name], facade: true, themes: [], build: true, ci: true },
        {
            id: 'ME',
            direct: [minimalPackage.name, '@alxarafe/qa-css'],
            facade: true,
            themes: [['@alxarafe/qa-css', 'EXTERNAL_THEME']],
            build: true,
        },
        {
            id: 'B',
            direct: [aurPackage.name, themePackage('cyberpunk').name],
            facade: true,
            themes: themeEntries(['cyberpunk']),
            build: true,
        },
        {
            id: 'C',
            direct: [aurPackage.name, ...THEME_IDS.slice(1).map((id) => themePackage(id).name)],
            facade: true,
            themes: themeEntries(THEME_IDS.slice(1)),
            build: true,
        },
        ...THEME_IDS.slice(1).map((id) => ({
            id: `D-${id}`,
            direct: [themePackage(id).name],
            facade: false,
            themes: themeEntries([id]),
            ci: true,
        })),
        {
            id: 'E',
            direct: [aurPackage.name, '@alxarafe/qa-css'],
            facade: true,
            themes: [['@alxarafe/qa-css', 'EXTERNAL_THEME']],
            build: true,
        },
        {
            id: 'F',
            direct: [aurPackage.name, '@alxarafe/qa-override'],
            facade: true,
            themes: [['@alxarafe/qa-override', 'EXTERNAL_THEME']],
            build: true,
        },
        {
            id: 'G',
            direct: [runtimePackage.name, defaultPackage.name],
            facade: false,
            themes: [],
            build: true,
        },
        { id: 'H', direct: [runtimePackage.name], facade: false, themes: [], build: true },
    ];
    const evidence = [];
    function validateTree(dir, expected) {
        const tree = JSON.parse(
            readFileSync(join(dir, 'node_modules/.package-lock.json')),
        ).packages;
        const aurPaths = Object.keys(tree).filter((path) =>
            /(?:^|\/)node_modules\/@alxarafe\//.test(path),
        );
        assert.deepEqual(
            aurPaths.sort(),
            expected.map((name) => 'node_modules/' + name).sort(),
            'No extra or nested AUR copies',
        );
        const angular = realpathSync(join(dir, 'node_modules/@angular/core'));
        for (const [path, pkg] of Object.entries(tree)) {
            if (
                path.endsWith('/node_modules/@angular/core') ||
                path === 'node_modules/@angular/core'
            )
                assert.equal(realpathSync(join(dir, path)), angular, 'No duplicated Angular Core');
        }
        for (const name of expected) {
            const pkg = JSON.parse(readFileSync(join(dir, 'node_modules', name, 'package.json')));
            assert.equal(pkg.version, catalog.get(name).version, name);
            if (originals.some((original) => original.name === name)) {
                assertDistributionMetadata(pkg);
            } else {
                assert.equal(pkg.private, true, name);
                assert.equal(pkg.publishConfig, undefined, name);
            }
        }
        return tree;
    }
    for (const scenario of cases) {
        const dir = workspace(scenario.id);
        cpSync('tests/consumer', dir, { recursive: true });
        const log = join(destination, `${scenario.id}.log`);
        writeFileSync(log, '');
        logFiles.set(dir, log);
        writeFileSync(
            join(dir, '.npmrc'),
            `@alxarafe:registry=${registry.url}/\nstrict-peer-deps=true\naudit=false\nfund=false\n`,
        );
        await run(dir, ['npm', 'ci', '--no-audit', '--no-fund']);
        const baseline = JSON.parse(readFileSync(join(dir, 'package-lock.json'))).packages;
        const before = JSON.parse(
            readFileSync(join(dir, 'node_modules/.package-lock.json')),
        ).packages;
        const start = registry.requests.length;
        const requested = scenario.direct.map((name) => `${name}@${catalog.get(name).version}`);
        // A deliberately exercises the unqualified target command through a controlled local latest tag.
        if (scenario.id === 'A') requested[0] = aurPackage.name;
        const installCommand = [
            'npm',
            'install',
            '--save-exact',
            '--strict-peer-deps',
            '--no-audit',
            '--no-fund',
            ...requested,
        ];
        await run(dir, installCommand);
        const expected = [
            ...new Set([
                runtimePackage.name,
                ...(scenario.id === 'H' ? [] : [defaultPackage.name]),
                ...scenario.direct,
                ...(scenario.direct.includes(aurPackage.name)
                    ? [minimalPackage.name, ...THEME_IDS.map((id) => themePackage(id).name)]
                    : []),
            ]),
        ];
        const tree = validateTree(dir, expected);
        const preserved = assertConsumerLockPreserved(
            baseline,
            before,
            tree,
            expected.filter((name) => name !== runtimePackage.name),
        );
        const manifest = JSON.parse(readFileSync(join(dir, 'package.json')));
        assert.deepEqual(
            Object.keys(manifest.dependencies)
                .filter((name) => name.startsWith('@alxarafe/'))
                .sort(),
            [...scenario.direct].sort(),
        );
        const requests = registry.requests.slice(start);
        for (const name of expected)
            assert(
                requests.some((req) => req.kind === 'tarball' && req.name === name),
                `Actual download missing: ${name}`,
            );
        const lock = JSON.parse(readFileSync(join(dir, 'package-lock.json')));
        for (const name of expected) {
            const entry = lock.packages['node_modules/' + name];
            const original = registry.packages.get(name).get(catalog.get(name).version);
            assert.equal(entry.integrity, original.integrity);
            assert(entry.resolved.startsWith(registry.url + '/tarballs/'));
        }
        cpSync('tests/distribution/assertions.mjs', join(dir, 'assertions.mjs'));
        await run(dir, ['node', '--import', '@angular/compiler', 'assertions.mjs'], {
            env: { AUR_CASE: JSON.stringify({ ...scenario, packages: expected }) },
        });
        if (scenario.build) {
            if (scenario.facade) {
                const facadeName = scenario.direct.includes(aurPackage.name)
                    ? aurPackage.name
                    : minimalPackage.name;
                let source = readFileSync('tests/distribution/main.ts', 'utf8').replace(
                    aurPackage.name,
                    facadeName,
                );
                source = source
                    .replace(
                        '// ADDITIONAL_IMPORTS',
                        scenario.themes
                            .map(([name, exp], i) => `import {${exp} as theme${i}} from '${name}';`)
                            .join('\n'),
                    )
                    .replace(
                        '/* ADDITIONAL_THEMES */',
                        scenario.themes.map((_, i) => `theme${i}`).join(','),
                    );
                writeFileSync(join(dir, 'src/main.ts'), source);
                writeFileSync(
                    join(dir, 'src/styles.css'),
                    [
                        `@import '${facadeName}/theme.css';`,
                        ...scenario.themes.map(([name]) => `@import '${name}/theme.css';`),
                        ...(scenario.id === 'A'
                            ? ['aur-form { --aur-control-padding: 12px; --aur-radius: 9px; }']
                            : []),
                        ...(scenario.id === 'E'
                            ? [
                                  '/* Consumer CSS comes last, using an existing Default variable. */',
                                  '.aur-default-shell { --theme-background: rgb(231, 232, 233); }',
                              ]
                            : []),
                    ].join('\n'),
                );
                const config = JSON.parse(readFileSync(join(dir, 'angular.json')));
                config.projects.consumer.architect.build.options.styles = ['src/styles.css'];
                writeFileSync(join(dir, 'angular.json'), JSON.stringify(config));
            }
            if (scenario.id === 'H')
                cpSync('tests/distribution/runtime-only.ts', join(dir, 'src/main.ts'));
            await run(dir, [
                join(dir, 'node_modules/.bin/ng'),
                'build',
                'consumer',
                '--base-href',
                `/distribution/${scenario.id}/`,
            ]);
            if (scenario.facade)
                cpSync(join(dir, 'dist/browser'), join(destination, 'site', scenario.id), {
                    recursive: true,
                });
        }
        let reinstall = [];
        if (scenario.ci) {
            const lockBytes = readFileSync(join(dir, 'package-lock.json'), 'utf8');
            rmSync(join(dir, 'node_modules'), { recursive: true, force: true });
            const pos = registry.requests.length;
            await run(dir, ['npm', 'ci', '--strict-peer-deps', '--no-audit', '--no-fund'], {
                env: { npm_config_cache: join(dir, 'fresh-ci-cache') },
            });
            assert.equal(readFileSync(join(dir, 'package-lock.json'), 'utf8'), lockBytes);
            validateTree(dir, expected);
            reinstall = registry.requests.slice(pos);
            for (const name of expected)
                assert(reinstall.some((req) => req.kind === 'tarball' && req.name === name));
        }
        evidence.push({
            ...scenario,
            result: 'passed',
            command: installCommand,
            resolved: expected,
            preservedDependencies: preserved,
            downloads: requests,
            reinstallDownloads: reinstall,
            lockfileSha256: digest(readFileSync(join(dir, 'package-lock.json'))),
        });
        console.log(
            `DISTRIBUTION ${scenario.id} PASS: direct ${scenario.direct.join(', ')}; resolved ${expected.join(', ')}`,
        );
    }
    // Real historical APF, not altered manifests or repacked incompatible implementations.
    for (const nested of [false, true]) {
        const id = nested ? 'I-nested' : 'I-peers',
            dir = workspace(id);
        cpSync('tests/consumer', dir, { recursive: true });
        const log = join(destination, `${id}.log`);
        writeFileSync(log, '');
        logFiles.set(dir, log);
        writeFileSync(
            join(dir, '.npmrc'),
            `@alxarafe:registry=${registry.url}/\nstrict-peer-deps=true\n`,
        );
        await run(dir, ['npm', 'ci', '--no-audit', '--no-fund']);
        const args = [
            'npm',
            'install',
            '--strict-peer-deps',
            '--no-audit',
            '--no-fund',
            `${runtimePackage.name}@0.2.0`,
            `${aurPackage.name}@${aurPackage.version}`,
        ];
        if (!nested)
            args.push(`${themePackage('alternative').name}@${themePackage('alternative').version}`);
        const result = await run(dir, args, { failure: true });
        if (result.code !== 0) assert.match(result.output, /ERESOLVE/);
        else {
            assert(nested, 'Conflicting theme peers must be rejected');
            assert.throws(
                () =>
                    validateTree(dir, [runtimePackage.name, defaultPackage.name, aurPackage.name]),
                /nested|runtime/,
            );
        }
        evidence.push({
            id,
            result: result.code === 0 ? 'incompatible installed tree rejected' : 'ERESOLVE',
            exitCode: result.code,
        });
    }
    assert(evidence.some((row) => row.id === 'A' && row.result === 'passed' && row.ci));
    assert(evidence.some((row) => row.id === 'H' && row.result === 'passed'));
    evidence.push(
        {
            id: 'J',
            result: 'passed',
            evidence:
                'Installed runtime assertions reject absent/incomplete Default; installed facade rejects duplicate Default in A/B/C/E/F',
        },
        {
            id: 'K',
            result: 'passed',
            evidence:
                'Installed facade assertions verify repeated local calls, siblings and hierarchical scopes with independent selection in A/B/C/E/F',
        },
        {
            id: 'L',
            result: 'passed',
            evidence:
                'A and all four direct-theme cases reinstall unchanged lockfiles with fresh caches and original downloads',
        },
    );
    assert.equal(
        registry.requests.some((req) => req.kind === 'missing'),
        false,
        'No implicit missing scoped dependency or public fallback',
    );
    writeFileSync(
        join(destination, 'matrix.json'),
        JSON.stringify(
            {
                sourceCommit: process.env.AUR_SOURCE_COMMIT,
                sourceTreeSha256: process.env.AUR_SOURCE_TREE_SHA256,
                node: process.version,
                npm: execFileSync('npm', ['--version'], { encoding: 'utf8' }).trim(),
                registry: { address: registry.url, readOnly: true, hostExposed: false },
                cases: evidence,
                contracts: {
                    J: 'installed runtime rejects missing Default; facade rejects duplicate Default',
                    K: 'installed facade tests repeated, sibling and hierarchical injectors',
                    L: 'A and all four direct-theme cases reinstall with npm ci and fresh caches',
                },
                requests: registry.requests,
            },
            null,
            2,
        ),
    );
    console.log(
        'DISTRIBUTION MATRIX PASS: A-L, four direct-theme peer installations, actual downloads and fresh-cache npm ci',
    );
} finally {
    if (registry) await registry.close();
    for (const dir of workspaces) rmSync(dir, { recursive: true, force: true });
}
