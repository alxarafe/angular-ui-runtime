/** SPDX-License-Identifier: Apache-2.0 */
import assert from 'node:assert/strict';
import test from 'node:test';
import {
    existsSync,
    mkdirSync,
    mkdtempSync,
    readFileSync,
    rmSync,
    symlinkSync,
    writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { archiveName, distributionPackages } from '../scripts/package-metadata.mjs';
import { focusedTestFiles } from '../scripts/test-focused.mjs';
import {
    browserSelection,
    command,
    exportPackages,
    finish,
    prepare,
} from '../scripts/verification-run.mjs';

function fixture(t) {
    const root = mkdtempSync(join(tmpdir(), 'aur-focused-test-'));
    t.after(() => rmSync(root, { recursive: true, force: true }));
    const source = join(root, 'source');
    mkdirSync(join(source, 'tests'), { recursive: true });
    const paths = ['tests/form.test.mjs', 'tests/form-slots.test.mjs'];
    for (const path of paths) writeFileSync(join(source, path), 'export {};');
    const metadata = {
        id: 'focused',
        task: 'test',
        commit: 'fixture',
        status: '',
        theme: 'all',
        environment: {},
    };
    return { source, paths, metadata, run: join(root, 'run') };
}

test('focused selection resolves exact suite stems in the supplied order', (t) => {
    const f = fixture(t);
    assert.deepEqual(focusedTestFiles(f.source, ['form-slots', 'form']), f.paths.toReversed());
    assert.deepEqual(focusedTestFiles(f.source, ['form']), [f.paths[0]]);
});

test('focused selection rejects empty, duplicate, malformed and nonexistent suite names', (t) => {
    const f = fixture(t);
    assert.throws(() => focusedTestFiles(f.source, []), /at least one/);
    assert.throws(() => focusedTestFiles(f.source, ['form', 'form']), /Duplicate/);
    for (const name of [
        '',
        '*',
        '../form',
        'tests/form',
        'form.test.mjs',
        '--test-only',
        'form\n',
        null,
    ])
        assert.throws(() => focusedTestFiles(f.source, [name]), /Invalid/);
    assert.throws(() => focusedTestFiles(f.source, ['missing']), /Unknown/);
    mkdirSync(join(f.source, 'tests/directory.test.mjs'));
    symlinkSync('form.test.mjs', join(f.source, 'tests/alias.test.mjs'));
    assert.throws(() => focusedTestFiles(f.source, ['directory']), /Unknown/);
    assert.throws(() => focusedTestFiles(f.source, ['alias']), /Unknown/);
});

test('focused verification records selection from the fixed snapshot and never claims acceptance', async (t) => {
    const f = fixture(t);
    const manifest = prepare(f.run, f.source, f.paths, { ...f.metadata, testSuites: ['form'] });
    assert.equal(manifest.parameters.testScope, 'focused');
    assert.deepEqual(manifest.parameters.testSuites, ['form']);
    assert.deepEqual(manifest.parameters.testFiles, [f.paths[0]]);
    // These stand-ins exercise the verification lifecycle, not Angular or the selected tests.
    await command(f.run, 'node-install', [process.execPath, '-e', ''], f.run);
    await command(f.run, 'node-task', [process.execPath, '-e', ''], f.run);
    const result = finish(f.run, 0);
    assert.equal(result.status, 'success');
    assert.equal(result.accepted, false);
    assert.deepEqual(result.parameters.testFiles, [f.paths[0]]);
});

test('focused verification rejects a suite missing from the snapshot before installation', (t) => {
    const f = fixture(t);
    assert.throws(
        () => prepare(f.run, f.source, [f.paths[0]], { ...f.metadata, testSuites: ['form-slots'] }),
        /Unknown test suite/,
    );
    const manifest = JSON.parse(readFileSync(join(f.run, 'manifest.json'), 'utf8'));
    assert.equal(manifest.preparationError.code, 'TEST_SELECTION_INVALID');
    assert.equal(manifest.accepted, false);
    assert.deepEqual(manifest.commands, []);
});

test('unselected unit verification stays complete and other tasks reject suite selection', (t) => {
    const f = fixture(t);
    const manifest = prepare(f.run, f.source, f.paths, f.metadata);
    assert.equal(manifest.parameters.testScope, 'all');
    assert.deepEqual(manifest.parameters.testSuites, []);
    assert.equal(manifest.parameters.testFiles, undefined);
    assert.throws(
        () =>
            prepare(f.run + '-check', f.source, f.paths, {
                ...f.metadata,
                task: 'check',
                testSuites: ['form'],
            }),
        /requires the test task/,
    );
});

function browserFixture(t) {
    const f = fixture(t);
    const paths = [
        'tests/browser/specs/menu-popup-review.spec.mjs',
        'tests/browser/specs/common-actions.spec.mjs',
        'tests/browser/specs/menu-presentations.spec.mjs',
        'tests/browser/specs/vintage-typed-menus.spec.mjs',
        'tests/browser/specs/menus.spec.mjs',
        'tests/browser/specs/i18n-components.spec.mjs',
        'tests/browser/specs/other.spec.mjs',
    ];
    mkdirSync(join(f.source, 'tests/browser/specs'), { recursive: true });
    for (const path of paths) writeFileSync(join(f.source, path), 'export {};');
    return { ...f, paths, metadata: { ...f.metadata, task: 'browser-test' } };
}

test('browser selection admits only qualified suites and supported options', (t) => {
    const f = browserFixture(t);
    const suite = 'menu-popup-review';
    const file = 'specs/menu-popup-review.spec.mjs';
    assert.deepEqual(browserSelection(f.source, [suite]), [file]);
    assert.deepEqual(
        browserSelection(f.source, [suite, '--project=mobile', '--grep', 'legacy opt-ins']),
        [file, '--project=mobile', '--grep', 'legacy opt-ins'],
    );
    assert.deepEqual(browserSelection(f.source, [suite, '--project=desktop']), [
        file,
        '--project=desktop',
    ]);
    assert.deepEqual(browserSelection(f.source, ['common-actions']), [
        'specs/common-actions.spec.mjs',
    ]);
    assert.deepEqual(
        browserSelection(f.source, ['common-actions', '--project=desktop', '--grep', 'disabled']),
        ['specs/common-actions.spec.mjs', '--project=desktop', '--grep', 'disabled'],
    );
    assert.deepEqual(browserSelection(f.source, ['menu-presentations']), [
        'specs/menu-presentations.spec.mjs',
    ]);
    assert.deepEqual(browserSelection(f.source, ['vintage-typed-menus']), [
        'specs/vintage-typed-menus.spec.mjs',
    ]);
    assert.deepEqual(browserSelection(f.source, ['menus']), ['specs/menus.spec.mjs']);
    assert.deepEqual(browserSelection(f.source, ['i18n-components']), [
        'specs/i18n-components.spec.mjs',
    ]);
    for (const args of [
        [],
        ['../menu-popup-review'],
        ['missing'],
        ['other'],
        [suite, '--project=unknown'],
        [suite, '--grep'],
        [suite, '--grep', ''],
        [suite, '--grep', '--list'],
        [suite, '--project=mobile', '--project=desktop'],
        [suite, '--grep', 'a', '--grep', 'b'],
        [suite, '--list'],
    ]) {
        assert.throws(() => browserSelection(f.source, args));
    }
});

test('browser selection is recorded from the fixed snapshot', (t) => {
    const f = browserFixture(t);
    const manifest = prepare(f.run, f.source, f.paths, {
        ...f.metadata,
        testSuites: ['menu-popup-review', '--project=mobile'],
    });
    assert.deepEqual(manifest.parameters.browserArgs, [
        'specs/menu-popup-review.spec.mjs',
        '--project=mobile',
    ]);
    assert.equal(manifest.accepted, false);
    assert.throws(
        () =>
            prepare(f.run + '-missing', f.source, [f.paths[1]], {
                ...f.metadata,
                testSuites: ['menu-popup-review'],
            }),
        /Unknown browser suite/,
    );
    const rejected = JSON.parse(readFileSync(join(f.run + '-missing', 'manifest.json')));
    assert.equal(rejected.preparationError.code, 'TEST_SELECTION_INVALID');
    assert.deepEqual(rejected.commands, []);
});

for (const [name, expected, unexpected, status, explicitExport] of [
    ['success', 1, 0, 'success'],
    ['empty', 0, 0, 'failure'],
    ['unexpected', 1, 1, 'failure'],
    ['explicit export', 1, 0, 'failure', true],
]) {
    test(`focused browser evidence: ${name} never grants full acceptance`, async (t) => {
        const f = browserFixture(t);
        prepare(f.run, f.source, f.paths, {
            ...f.metadata,
            testSuites: ['menu-popup-review'],
        });
        const code = `
            const fs = require('node:fs');
            const crypto = require('node:crypto');
            fs.mkdirSync('artifacts/testbed', { recursive: true });
            const packages = ${JSON.stringify(distributionPackages.map((pkg) => ({ name: pkg.name, version: pkg.version, archive: archiveName(pkg) })))}.map((pkg) => {
                const { archive } = pkg;
                fs.writeFileSync('artifacts/' + archive, archive);
                return { ...pkg, sha256: crypto.createHash('sha256').update(archive).digest('hex'), integrity: 'sha512-' + crypto.createHash('sha512').update(archive).digest('base64') };
            });
            fs.writeFileSync('artifacts/distribution-packages.json', JSON.stringify({ packages }));
            fs.writeFileSync('artifacts/testbed/results.json', JSON.stringify({ stats: { expected: ${expected}, unexpected: ${unexpected} } }));
        `;
        for (const step of ['node-install', 'node-task', 'browser-install'])
            await command(f.run, step, [process.execPath, '-e', ''], f.run);
        await command(f.run, 'browser-tests', [process.execPath, '-e', code], f.run);
        const exportRoot = join(f.run, 'export-target');
        const result = finish(f.run, 0, undefined, explicitExport ? exportRoot : undefined);
        assert.equal(result.status, status);
        assert.equal(result.accepted, false);
        assert.ok(result.artifacts.some((file) => file.path === 'testbed/results.json'));
        if (explicitExport) {
            assert.equal(result.export.status, 'failure');
            assert.match(result.export.error, /Cannot export a focused browser run/);
        } else {
            assert.equal(result.export, undefined);
            if (status === 'failure') assert.match(result.evidenceError, /Invalid browser result/);
        }
        if (status === 'success')
            assert.throws(
                () => exportPackages(f.run, exportRoot),
                /Cannot export a focused browser run/,
            );
        assert.equal(existsSync(exportRoot), false);
    });
}

test('interrupted focused browser command retains evidence without acceptance or export', async (t) => {
    const f = browserFixture(t);
    prepare(f.run, f.source, f.paths, {
        ...f.metadata,
        testSuites: ['menu-popup-review'],
    });
    for (const step of ['node-install', 'node-task', 'browser-install'])
        await command(f.run, step, [process.execPath, '-e', ''], f.run);
    const code = `
        const fs = require('node:fs');
        fs.mkdirSync('artifacts/testbed', { recursive: true });
        fs.writeFileSync('artifacts/testbed/partial.txt', 'partial evidence');
        process.kill(process.pid, 'SIGTERM');
    `;
    await assert.rejects(
        command(f.run, 'browser-tests', [process.execPath, '-e', code], f.run),
        /browser-tests: interrupted/,
    );
    const exportRoot = join(f.run, 'export-target');
    const result = finish(f.run, 143, 'SIGTERM', exportRoot);
    assert.equal(result.status, 'interrupted');
    assert.equal(result.signal, 'SIGTERM');
    assert.equal(result.exitCode, 143);
    assert.equal(result.accepted, false);
    assert.equal(result.commands.at(-1).status, 'interrupted');
    assert.ok(result.artifacts.some((file) => file.path === 'testbed/partial.txt'));
    assert.ok(result.logs.some((file) => file.path === 'browser-tests.log'));
    assert.equal(result.export, undefined);
    assert.equal(existsSync(exportRoot), false);
});
