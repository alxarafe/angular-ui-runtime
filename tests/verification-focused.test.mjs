/** SPDX-License-Identifier: Apache-2.0 */
import assert from 'node:assert/strict';
import test from 'node:test';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { focusedTestFiles } from '../scripts/test-focused.mjs';
import { command, finish, prepare } from '../scripts/verification-run.mjs';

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
