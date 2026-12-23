import { assertDistributionMetadata } from './release-metadata.mjs';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import {
    cpSync,
    mkdirSync,
    mkdtempSync,
    readFileSync,
    realpathSync,
    rmSync,
    writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import {
    THEME_IDS,
    runtimePackage,
    aurPackage,
    minimalPackage,
    themePackage,
    archivePath,
} from './package-metadata.mjs';
import { assertConsumerLockPreserved } from './consumer-lock.mjs';

const workspace = mkdtempSync(join(tmpdir(), 'aur-testbed-'));
const destination = '/artifacts/testbed';
const run = (command, args) => execFileSync(command, args, { cwd: workspace, stdio: 'inherit' });
try {
    cpSync('apps/testbed', workspace, { recursive: true });
    const archive = readFileSync(archivePath(runtimePackage));
    writeFileSync(join(workspace, 'runtime.tgz'), archive);
    const themeArchives = THEME_IDS.map((id) => {
        const metadata = themePackage(id);
        const bytes = readFileSync(archivePath(metadata));
        writeFileSync(join(workspace, `${id}.tgz`), bytes);
        return { id, bytes, name: metadata.name, version: metadata.version };
    });
    const facadeBytes = readFileSync(archivePath(aurPackage));
    cpSync(archivePath(aurPackage), join(workspace, 'aur.tgz'));
    cpSync(archivePath(minimalPackage), join(workspace, 'aur-minimal.tgz'));
    const lockfile = readFileSync(join(workspace, 'package-lock.json'), 'utf8');
    const locked = JSON.parse(lockfile).packages;
    const tree = () =>
        JSON.parse(readFileSync(join(workspace, 'node_modules/.package-lock.json'), 'utf8'))
            .packages;
    run('npm', ['ci', '--no-audit', '--no-fund']);
    const before = tree();
    run('npm', [
        'install',
        '--no-save',
        '--no-audit',
        '--no-fund',
        './runtime.tgz',
        './aur.tgz',
        './aur-minimal.tgz',
        ...themeArchives.map((theme) => `./${theme.id}.tgz`),
    ]);
    assert.equal(
        readFileSync(join(workspace, 'package-lock.json'), 'utf8'),
        lockfile,
        'Testbed lockfile must remain unchanged',
    );
    const dependencies = assertConsumerLockPreserved(locked, before, tree(), [
        aurPackage.name,
        minimalPackage.name,
        ...themeArchives.map((theme) => theme.name),
    ]);
    const installed = realpathSync(join(workspace, 'node_modules/@alxarafe/ui-runtime'));
    assert(
        installed.startsWith(`${workspace}/node_modules/`),
        'Testbed must use an installed package, not repository sources',
    );
    const facadePath = realpathSync(join(workspace, 'node_modules', aurPackage.name));
    assert(facadePath.startsWith(`${workspace}/node_modules/`));
    const facadeManifest = JSON.parse(readFileSync(join(facadePath, 'package.json'), 'utf8'));
    assert.equal(facadeManifest.version, aurPackage.version);
    assertDistributionMetadata(facadeManifest);
    const pkg = JSON.parse(readFileSync(join(installed, 'package.json'), 'utf8'));
    assert.equal(pkg.name, '@alxarafe/ui-runtime');
    assert.equal(pkg.version, runtimePackage.version);
    const themeEvidence = themeArchives.map((theme) => {
        const installedPath = realpathSync(join(workspace, `node_modules/${theme.name}`));
        assert(installedPath.startsWith(`${workspace}/node_modules/`));
        const pkg = JSON.parse(readFileSync(join(installedPath, 'package.json'), 'utf8'));
        assert.equal(pkg.name, theme.name);
        assert.equal(pkg.version, theme.version);
        return {
            name: pkg.name,
            version: pkg.version,
            installedPath,
            archiveSha256: createHash('sha256').update(theme.bytes).digest('hex'),
        };
    });
    run('npm', ['run', 'build']);
    mkdirSync(destination, { recursive: true });
    // Replace only this task-owned static site after a successful build.
    rmSync(join(destination, 'site'), { recursive: true, force: true });
    cpSync(join(workspace, 'dist/browser'), join(destination, 'site'), { recursive: true });
    run('npm', ['run', 'build', '--', '--configuration', 'defaultTheme']);
    cpSync(join(workspace, 'dist-default/browser'), join(destination, 'site/default-theme'), {
        recursive: true,
    });
    writeFileSync(
        join(destination, 'build-evidence.json'),
        JSON.stringify(
            {
                package: pkg.name,
                version: pkg.version,
                installedFrom: 'file:runtime.tgz',
                archiveSha256: createHash('sha256').update(archive).digest('hex'),
                lockfileSha256: createHash('sha256').update(lockfile).digest('hex'),
                installedPath: installed,
                preservedDependencies: dependencies,
                node: process.version,
                visualBaselineApproved: false,
                defaultTheme: themeEvidence[0],
                optionalThemes: themeEvidence.slice(1),
                facade: {
                    name: aurPackage.name,
                    version: aurPackage.version,
                    installedPath: facadePath,
                    archiveSha256: createHash('sha256').update(facadeBytes).digest('hex'),
                    integrity:
                        'sha512-' + createHash('sha512').update(facadeBytes).digest('base64'),
                },
            },
            null,
            2,
        ),
    );
    run('npm', ['run', 'build', '--', '--configuration', 'icons']);
    cpSync(join(workspace, 'dist-icons/browser'), join(destination, 'site/icons'), {
        recursive: true,
    });
    run('npm', [
        'run',
        'build',
        '--',
        '--configuration',
        'icons',
        '--base-href',
        '/icons/subpath/',
        '--output-path',
        'dist-icons-subpath',
    ]);
    cpSync(join(workspace, 'dist-icons-subpath/browser'), join(destination, 'site/icons/subpath'), {
        recursive: true,
    });
    console.log(
        `TESTBED BUILD PASS: installed APF package; ${dependencies} locked dependencies preserved`,
    );
} finally {
    rmSync(workspace, { recursive: true, force: true });
}
