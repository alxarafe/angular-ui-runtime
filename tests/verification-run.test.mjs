import assert from 'node:assert/strict';
import test from 'node:test';
import { spawn } from 'node:child_process';
import {
    chmodSync,
    cpSync,
    existsSync,
    mkdirSync,
    mkdtempSync,
    readFileSync,
    readlinkSync,
    rmSync,
    symlinkSync,
    writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import {
    command,
    exportPackages,
    finish,
    inventory,
    prepare,
    verifyInputs,
    visualReferencePath,
} from '../scripts/verification-run.mjs';

function fixture(t, task = 'test') {
    const root = mkdtempSync(join(tmpdir(), 'aur-verification-test-'));
    t.after(() => rmSync(root, { recursive: true, force: true }));
    const source = join(root, 'repository');
    mkdirSync(source);
    writeFileSync(join(source, 'input.txt'), 'original');
    const run = join(root, 'runs/first');
    mkdirSync(join(run, 'artifacts'), { recursive: true });
    const metadata = {
        id: 'first',
        task,
        commit: 'fixture',
        status: '',
        theme: 'all',
        environment: {},
    };
    prepare(run, source, ['input.txt'], metadata);
    return { root, source, run, metadata };
}
const read = (run) => JSON.parse(readFileSync(join(run, 'manifest.json')));
const successful = async (run, code = '') => {
    await command(
        run,
        'node-install',
        [process.execPath, '-e', 'console.log("fixture install")'],
        run,
    );
    await command(run, 'node-task', [process.execPath, '-e', code], run);
};

test('verification: executions preserve independent snapshots and never inherit previous artifacts', async (t) => {
    const f = fixture(t);
    await successful(f.run, 'require("fs").writeFileSync("artifacts/result.txt", "first")');
    const first = finish(f.run, 0);
    const bytes = readFileSync(join(f.run, 'manifest.json'));
    writeFileSync(join(f.source, 'input.txt'), 'later edit');
    const second = join(f.root, 'runs/second');
    prepare(second, f.source, ['input.txt'], { ...f.metadata, id: 'second' });
    assert.equal(readFileSync(join(f.run, 'source/input.txt'), 'utf8'), 'original');
    assert.equal(readFileSync(join(second, 'source/input.txt'), 'utf8'), 'later edit');
    assert.notEqual(read(second).source.sha256, first.source.sha256);
    assert.deepEqual(inventory(join(second, 'artifacts')), []);
    assert.equal(read(second).status, 'incomplete');
    assert.equal(read(second).accepted, false);
    assert.deepEqual(readFileSync(join(f.run, 'manifest.json')), bytes);
    assert.throws(() => prepare(f.run, f.source, [], f.metadata), /already used/);
});

test('verification: external references and package inputs are copied and hashed, not followed live', (t) => {
    const f = fixture(t);
    const input = join(f.root, 'external');
    cpSync(visualReferencePath, input, { recursive: true });
    const original = readFileSync(join(input, 'desktop/default/viewport.png'));
    const run = join(f.root, 'external-run');
    prepare(run, f.source, ['input.txt'], { ...f.metadata, id: 'external' }, [
        {
            from: input,
            destination: 'icons/before',
            role: 'external-visual-reference',
            origin: input,
        },
    ]);
    writeFileSync(join(input, 'desktop/default/viewport.png'), 'external changed');
    verifyInputs(run);
    assert.deepEqual(
        readFileSync(join(run, 'artifacts/icons/before/desktop/default/viewport.png')),
        original,
    );
    assert.equal(read(run).external.files.length, 39);
    assert.equal(read(run).external.entries[0].role, 'external-visual-reference');
});

test('verification: a selected export must match its recorded digest', (t) => {
    const f = fixture(t);
    const input = join(f.root, 'input.tgz');
    writeFileSync(input, 'changed export');
    const run = join(f.root, 'bad-export');
    assert.throws(
        () =>
            prepare(run, f.source, ['input.txt'], { ...f.metadata, id: 'bad-export' }, [
                {
                    from: input,
                    destination: 'input.tgz',
                    role: 'explicit-package-input',
                    origin: input,
                    expectedSha256: 'not-the-digest',
                },
            ]),
        /Selected export integrity mismatch/,
    );
    assert.equal(read(run).accepted, false);
});

test('verification: export failure finalizes as failure without acceptance', async (t) => {
    const f = fixture(t);
    await successful(f.run, 'require("fs").writeFileSync("artifacts/output.tgz", "real")');
    const invalidRoot = join(f.root, 'not-a-directory');
    writeFileSync(invalidRoot, 'file');
    const result = finish(f.run, 0, undefined, invalidRoot);
    assert.equal(result.status, 'failure');
    assert.equal(result.accepted, false);
    assert.equal(result.export.status, 'failure');
});

test('verification: source tampering, traversal and evidence symlinks are rejected', async (t) => {
    const f = fixture(t);
    writeFileSync(join(f.run, 'source/input.txt'), 'tampered');
    await assert.rejects(() => successful(f.run), /snapshot integrity/);
    assert.equal(finish(f.run, 0).status, 'failure');
    assert.throws(
        () => prepare(join(f.root, 'bad'), f.source, ['../escape'], { ...f.metadata, id: 'bad' }),
        /Invalid snapshot/,
    );
    symlinkSync(f.source, join(f.run, 'artifacts/escape'));
    assert.throws(() => inventory(join(f.run, 'artifacts')), /symlinks/);
});

test('verification: dangling source symlinks reject instead of becoming tracked deletions', (t) => {
    const f = fixture(t);
    symlinkSync('missing-target', join(f.source, 'dangling'));
    assert.throws(
        () =>
            prepare(join(f.root, 'dangling'), f.source, ['dangling'], {
                ...f.metadata,
                id: 'dangling',
            }),
        /Snapshot requires regular files/,
    );
    const deleted = prepare(
        join(f.root, 'deleted'),
        f.source,
        ['input.txt', 'input.txt/deleted.txt', 'deleted.txt'],
        { ...f.metadata, id: 'deleted' },
    );
    assert.deepEqual(
        deleted.source.files.map((file) => file.path),
        ['input.txt'],
    );
});

test('verification: a failed terminal manifest write cannot publish an incomplete producer', async (t) => {
    const f = fixture(t);
    await successful(
        f.run,
        'require("fs").writeFileSync("artifacts/output.tgz", "verified bytes")',
    );
    const root = join(f.root, 'published');
    chmodSync(f.run, 0o555);
    try {
        assert.throws(() => finish(f.run, 0, undefined, root), /EACCES/);
        assert.equal(read(f.run).status, 'incomplete');
        assert.equal(read(f.run).accepted, false);
        assert(!existsSync(join(root, 'exports/current')));
        assert(!existsSync(join(root, 'output.tgz')));
    } finally {
        chmodSync(f.run, 0o755);
    }
});

test('verification: export activation requires persisted terminal evidence, not an in-memory success flag', async (t) => {
    const f = fixture(t);
    await successful(
        f.run,
        'require("fs").writeFileSync("artifacts/output.tgz", "verified bytes")',
    );
    const root = join(f.root, 'published');
    const hypothetical = {
        ...read(f.run),
        status: 'success',
        artifacts: inventory(join(f.run, 'artifacts')),
    };
    assert.throws(() => exportPackages(f.run, root, hypothetical), /unfinalized producer/);
    assert.equal(read(f.run).status, 'incomplete');
    assert(!existsSync(join(root, 'exports/current')));
});

test('verification: terminal validation and a prepared export precede compatibility activation', async (t) => {
    const f = fixture(t);
    await successful(
        f.run,
        'require("fs").writeFileSync("artifacts/output.tgz", "verified bytes")',
    );
    const root = join(f.root, 'published');
    const result = finish(f.run, 0, undefined, root);
    assert.equal(result.status, 'success');
    assert.equal(result.export.status, 'prepared');
    assert.deepEqual(read(f.run), result);
    assert.equal(readlinkSync(join(root, 'exports/current')), 'first');
    assert.equal(readFileSync(join(root, 'output.tgz'), 'utf8'), 'verified bytes');
});

test('verification: activation failure rolls back aliases and records terminal failure', async (t) => {
    const f = fixture(t);
    await successful(
        f.run,
        'require("fs").writeFileSync("artifacts/output.tgz", "verified bytes")',
    );
    const root = join(f.root, 'published');
    mkdirSync(join(root, 'exports/current'), { recursive: true });
    writeFileSync(join(root, 'exports/current/export.json'), JSON.stringify({ files: [] }));
    const result = finish(f.run, 0, undefined, root);
    assert.equal(result.status, 'failure');
    assert.equal(result.accepted, false);
    assert.equal(read(f.run).status, 'failure');
    assert(!existsSync(join(root, 'output.tgz')));
    assert.deepEqual(JSON.parse(readFileSync(join(root, 'exports/current/export.json'))), {
        files: [],
    });
});

test('verification: successful commands record real duration, logs, generated files and integrity', async (t) => {
    const f = fixture(t);
    await successful(
        f.run,
        'console.log("executed"); require("fs").writeFileSync("artifacts/output.tgz", "fixture bytes")',
    );
    const result = finish(f.run, 0);
    assert.equal(result.schemaVersion, 1);
    assert.equal(result.status, 'success');
    assert.equal(result.accepted, false, 'A unit task is never full acceptance');
    assert.equal(result.commands[1].code, 0);
    assert(result.commands[1].durationMs >= 0);
    assert.equal(result.commands[1].generated[0].path, 'output.tgz');
    assert.match(readFileSync(join(f.run, result.commands[1].log), 'utf8'), /executed/);
    assert.equal(result.artifacts[0].sha256.length, 64);
    assert.equal(result.logs.length, 2);
    assert.throws(() => finish(f.run, 0), /already finalized/);
});

test('verification: quick check succeeds without browser phases or release acceptance', async (t) => {
    const f = fixture(t, 'quick-check');
    await successful(f.run);
    const result = finish(f.run, 0);
    assert.equal(result.status, 'success');
    assert.equal(result.accepted, false);
    assert.equal(read(f.run).accepted, false);
});

test('verification: tasks without APFs do not claim a nonexistent export', async (t) => {
    const f = fixture(t);
    await successful(f.run);
    const result = finish(f.run, 0, undefined, join(f.root, 'exports'));
    assert.deepEqual(result.export, { status: 'not-applicable' });
    assert(!existsSync(join(f.root, 'exports')));
});

test('verification: generated artifact tampering between commands prevents further execution', async (t) => {
    const f = fixture(t);
    await command(
        f.run,
        'node-install',
        [process.execPath, '-e', 'require("fs").writeFileSync("artifacts/file", "real")'],
        f.run,
    );
    writeFileSync(join(f.run, 'artifacts/file'), 'forged');
    await assert.rejects(
        () => command(f.run, 'node-task', [process.execPath, '-e', ''], f.run),
        /integrity mismatch/,
    );
    assert.equal(finish(f.run, 0).status, 'failure');
});

test('verification: final artifact and log tampering cannot produce success', async (t) => {
    for (const kind of ['artifact', 'log']) {
        const f = fixture(t);
        await successful(f.run, 'require("fs").writeFileSync("artifacts/file", "real")');
        writeFileSync(
            join(f.run, kind === 'artifact' ? 'artifacts/file' : 'logs/node-task.log'),
            'forged',
        );
        const result = finish(f.run, 0);
        assert.equal(result.status, 'failure');
        assert.equal(result.accepted, false);
    }
});

test('verification: nonzero exit, spawn error and missing steps never accept', async (t) => {
    for (const argv of [
        [process.execPath, '-e', 'process.exit(7)'],
        ['/nonexistent-aur-command'],
    ]) {
        const f = fixture(t);
        await assert.rejects(() => command(f.run, 'node-install', argv, f.run), /failure/);
        assert.equal(finish(f.run, 1).status, 'failure');
        assert.equal(read(f.run).accepted, false);
    }
    const f = fixture(t);
    const incomplete = finish(f.run, 0);
    assert.equal(incomplete.status, 'incomplete');
    assert.equal(incomplete.accepted, false);
    assert.throws(() => exportPackages(f.run, join(f.root, 'exports')), /unsuccessful/);
});

test(
    'verification: a cancelled command terminates its group and records interruption',
    { timeout: 10000 },
    async (t) => {
        const f = fixture(t);
        const module = pathToFileURL(resolve('scripts/verification-run.mjs')).href;
        const script = `import {command} from ${JSON.stringify(module)};
      try { await command(${JSON.stringify(f.run)}, 'node-install', [process.execPath, '-e', 'console.log("ready"); setInterval(()=>{},1000)'], ${JSON.stringify(f.run)}); }
      catch { process.exitCode = 1; }`;
        const runner = spawn(process.execPath, ['--input-type=module', '-e', script]);
        t.after(() => {
            if (runner.exitCode === null) runner.kill('SIGKILL');
        });
        let cancelled = false;
        runner.stdout.on('data', (data) => {
            if (!cancelled && data.toString().includes('ready')) {
                cancelled = true;
                runner.kill('SIGTERM');
            }
        });
        const code = await new Promise((resolve) => runner.on('close', resolve));
        assert.equal(cancelled, true);
        assert.equal(code, 1);
        assert.equal(read(f.run).commands[0].status, 'interrupted');
        const result = finish(f.run, 143, 'SIGTERM');
        assert.equal(result.status, 'interrupted');
        assert.equal(result.accepted, false);
    },
);

test('verification: an unfinalized or partially written execution remains incomplete', (t) => {
    const f = fixture(t);
    const manifest = read(f.run);
    manifest.commands.push({ id: 'node-install', status: 'incomplete', log: 'logs/missing.log' });
    writeFileSync(join(f.run, 'manifest.json'), JSON.stringify(manifest));
    assert.equal(read(f.run).status, 'incomplete');
    assert.equal(finish(f.run, 0).accepted, false);
    assert.equal(read(f.run).status, 'incomplete');
});

test('verification: check requires both browser phases and authentic package/result evidence', async (t) => {
    const f = fixture(t, 'check');
    await successful(f.run);
    for (const id of ['browser-install', 'browser-captures', 'browser-tests'])
        await command(f.run, id, [process.execPath, '-e', ''], f.run);
    const result = finish(f.run, 0);
    assert.equal(result.status, 'failure');
    assert.equal(result.accepted, false);
    assert.match(result.evidenceError, /ENOENT/);
});

test('verification: compatibility exports retain prior runs and preserve original legacy files', async (t) => {
    const f = fixture(t);
    const root = join(f.root, 'published');
    mkdirSync(root);
    writeFileSync(join(root, 'output.tgz'), 'legacy bytes');
    await successful(f.run, 'require("fs").writeFileSync("artifacts/output.tgz", "first bytes")');
    finish(f.run, 0);
    exportPackages(f.run, root);
    assert.throws(() => exportPackages(f.run, root), /EEXIST/);
    assert.equal(readFileSync(join(root, 'output.tgz'), 'utf8'), 'first bytes');
    assert.equal(
        readFileSync(join(root, 'exports/legacy-first/output.tgz'), 'utf8'),
        'legacy bytes',
    );
    const run2 = join(f.root, 'runs/second');
    prepare(run2, f.source, ['input.txt'], { ...f.metadata, id: 'second' });
    await successful(run2, 'require("fs").writeFileSync("artifacts/output.tgz", "second bytes")');
    finish(run2, 0);
    exportPackages(run2, root);
    assert.equal(readFileSync(join(root, 'output.tgz'), 'utf8'), 'second bytes');
    assert.equal(readFileSync(join(root, 'exports/first/output.tgz'), 'utf8'), 'first bytes');
    assert.equal(readFileSync(join(f.run, 'artifacts/output.tgz'), 'utf8'), 'first bytes');
    assert.equal(
        JSON.parse(readFileSync(join(root, 'exports/current/export.json'))).files[0].runId,
        'second',
    );
    assert(!existsSync(join(f.run, 'manifest.json.tmp')));
});

test('verification: a failed compatibility migration restores previous files and never switches current', async (t) => {
    const f = fixture(t);
    const root = join(f.root, 'migration');
    mkdirSync(root);
    writeFileSync(join(root, 'a.tgz'), 'legacy a');
    mkdirSync(join(root, 'b.tgz'));
    await successful(
        f.run,
        'require("fs").writeFileSync("artifacts/a.tgz", "new a"); require("fs").writeFileSync("artifacts/b.tgz", "new b")',
    );
    const result = finish(f.run, 0, undefined, root);
    assert.equal(result.status, 'failure');
    assert.equal(readFileSync(join(root, 'a.tgz'), 'utf8'), 'legacy a');
    assert(!existsSync(join(root, 'exports/current')));
});
