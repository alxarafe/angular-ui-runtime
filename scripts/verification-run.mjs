/** Docker-only verification lifecycle. Hashes describe executed evidence, never replace it. */
import {
    chmodSync,
    copyFileSync,
    cpSync,
    existsSync,
    lstatSync,
    mkdirSync,
    readFileSync,
    readlinkSync,
    readdirSync,
    renameSync,
    symlinkSync,
    unlinkSync,
    writeFileSync,
} from 'node:fs';
import { createHash, randomUUID } from 'node:crypto';
import { execFileSync, spawn } from 'node:child_process';
import { dirname, join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { focusedTestFiles } from './test-focused.mjs';

export const schemaVersion = 1;
export const visualReferencePath = 'tests/visual-references/official-themes';
const now = () => new Date().toISOString();
const sha = (bytes) => createHash('sha256').update(bytes).digest('hex');
export function atomicJSON(path, value) {
    const temporary = `${path}.${randomUUID()}.tmp`;
    writeFileSync(temporary, JSON.stringify(value, null, 2) + '\n', { flag: 'wx' });
    renameSync(temporary, path);
}
export function inventory(root) {
    if (!existsSync(root)) return [];
    return readdirSync(root, { recursive: true })
        .sort()
        .flatMap((path) => {
            const file = join(root, path);
            const stat = lstatSync(file);
            if (stat.isSymbolicLink())
                throw new Error(`Evidence must not contain symlinks: ${file}`);
            if (!stat.isFile()) return [];
            const bytes = readFileSync(file);
            return [{ path, bytes: bytes.length, mode: stat.mode & 0o777, sha256: sha(bytes) }];
        });
}
export const fingerprint = (entries) => sha(JSON.stringify(entries));
const load = (run) => JSON.parse(readFileSync(join(run, 'manifest.json')));
const save = (run, manifest) => atomicJSON(join(run, 'manifest.json'), manifest);
export function verifyInputs(run) {
    const manifest = load(run);
    if (fingerprint(inventory(join(run, 'source'))) !== manifest.source.sha256)
        throw new Error('Source snapshot integrity mismatch');
    if (fingerprint(inventory(join(run, 'external'))) !== manifest.external.sha256)
        throw new Error('External snapshot integrity mismatch');
}
function safePath(path) {
    if (!path || path.startsWith('/') || path.split('/').some((part) => part === '..'))
        throw new Error(`Invalid snapshot path: ${path}`);
    return path;
}
/** Validate retained inputs only. Never capture, repair or approve reference images. */
export function verifyVisualReferences(root, browserImage) {
    const missing = (detail) =>
        Object.assign(
            new Error(
                `Missing visual references at ${root}: ${detail}. Restore ${visualReferencePath} from Git or set AUR_VISUAL_REFERENCES_DIR to a complete reference bundle. Comparisons are not skipped.`,
            ),
            { code: 'VISUAL_REFERENCES_MISSING' },
        );
    if (!existsSync(join(root, 'manifest.json'))) throw missing('manifest.json is required');
    try {
        const bytes = readFileSync(join(root, 'manifest.json'));
        const receipt = JSON.parse(bytes);
        if (
            receipt.schemaVersion !== 1 ||
            !receipt.id ||
            receipt.comparedImages !== 20 ||
            !/^[a-f0-9]{40}$/.test(receipt.provenance?.captureSourceCommit ?? '') ||
            receipt.environment?.platform !== 'linux/amd64' ||
            !receipt.environment?.image ||
            !receipt.environment?.browser ||
            !Array.isArray(receipt.files)
        )
            throw new Error('Invalid reference manifest');
        if (browserImage && receipt.environment.image !== browserImage)
            throw new Error('Reference browser image differs from the verification image');
        const files = inventory(root).filter((file) => file.path !== 'manifest.json');
        const paths = new Set(receipt.files.map((file) => safePath(file.path)));
        if (paths.size !== receipt.files.length) throw new Error('Duplicate reference paths');
        for (const file of receipt.files) {
            const actual = files.find((item) => item.path === file.path);
            if (!actual) throw missing(file.path);
            if (actual.bytes !== file.bytes || actual.sha256 !== file.sha256)
                throw new Error(`Reference integrity mismatch: ${file.path}`);
        }
        if (files.length !== receipt.files.length) throw new Error('Undeclared reference files');
        for (const viewport of ['desktop', 'mobile'])
            for (const theme of ['default', 'alternative', 'cyberpunk', 'vintage', 'high-contrast'])
                for (const capture of ['viewport', 'full-page']) {
                    const path = `${viewport}/${theme}/${capture}.png`;
                    if (!paths.has(path)) throw missing(path);
                    const png = readFileSync(join(root, path));
                    const width = viewport === 'desktop' ? 1280 : 390;
                    const height = viewport === 'desktop' ? 800 : 844;
                    if (
                        png.length < 24 ||
                        png.subarray(0, 8).toString('hex') !== '89504e470d0a1a0a' ||
                        png.readUInt32BE(16) !== width ||
                        (capture === 'viewport'
                            ? png.readUInt32BE(20) !== height
                            : png.readUInt32BE(20) < height)
                    )
                        throw new Error(`Invalid reference PNG or dimensions: ${path}`);
                }
        return {
            id: receipt.id,
            manifestSha256: sha(bytes),
            provenance: receipt.provenance,
            environment: receipt.environment,
            visualApproval: receipt.visualApproval,
        };
    } catch (error) {
        if (error.code === 'VISUAL_REFERENCES_MISSING') throw error;
        throw Object.assign(new Error(`Invalid visual references at ${root}: ${error.message}`), {
            code: 'VISUAL_REFERENCES_INVALID',
        });
    }
}
export function prepare(run, source, paths, metadata, external = []) {
    mkdirSync(run, { recursive: true });
    // The launcher leaves an explicitly incomplete marker even if Docker cannot start.
    if (existsSync(join(run, 'manifest.json'))) {
        const pending = load(run);
        if (!pending.bootstrap || pending.id !== metadata.id)
            throw new Error('Execution directory already used');
    } else writeFileSync(join(run, 'manifest.json'), '{}', { flag: 'wx' });
    const manifest = {
        schemaVersion,
        id: metadata.id,
        task: metadata.task,
        startedAt: now(),
        status: 'incomplete',
        accepted: false,
        source: { commit: metadata.commit, status: metadata.status, files: [], sha256: null },
        environment: metadata.environment,
        parameters: {
            theme: metadata.theme,
            ...(metadata.task === 'test'
                ? {
                      testScope: metadata.testSuites?.length ? 'focused' : 'all',
                      testSuites: metadata.testSuites ?? [],
                  }
                : {}),
        },
        external: { entries: [], files: [], sha256: null },
        commands: [],
        artifacts: [],
    };
    save(run, manifest);
    mkdirSync(join(run, 'source'));
    mkdirSync(join(run, 'external'));
    mkdirSync(join(run, 'artifacts'), { recursive: true });
    mkdirSync(join(run, 'logs'));
    for (const path of paths) {
        safePath(path);
        if (path === '.git' || path.startsWith('.git/') || path.startsWith('artifacts/'))
            throw new Error(`Excluded snapshot path: ${path}`);
        const from = join(source, path);
        // lstat also sees dangling symlinks: only a genuinely missing path is a deletion.
        let stat;
        try {
            stat = lstatSync(from);
        } catch (error) {
            if (error.code === 'ENOENT' || error.code === 'ENOTDIR') continue;
            throw error;
        }
        if (!stat.isFile()) throw new Error(`Snapshot requires regular files: ${path}`);
        const to = join(run, 'source', path);
        mkdirSync(dirname(to), { recursive: true });
        copyFileSync(from, to);
        chmodSync(to, stat.mode & 0o777);
    }
    manifest.source.files = inventory(join(run, 'source'));
    manifest.source.sha256 = fingerprint(manifest.source.files);
    try {
        if (metadata.testSuites !== undefined && !Array.isArray(metadata.testSuites))
            throw new Error('Invalid test suite selection');
        if (metadata.task === 'browser-test') {
            manifest.parameters.browserArgs = browserSelection(
                join(run, 'source'),
                metadata.testSuites ?? [],
            );
        } else if (metadata.testSuites?.length) {
            if (metadata.task !== 'test') throw new Error('Suite selection requires the test task');
            manifest.parameters.testFiles = focusedTestFiles(
                join(run, 'source'),
                metadata.testSuites,
            );
        }
    } catch (error) {
        manifest.preparationError = { code: 'TEST_SELECTION_INVALID', message: error.message };
        save(run, manifest);
        throw error;
    }
    save(run, manifest);
    for (const entry of external) {
        safePath(entry.destination);
        const target = join(run, 'external', entry.destination);
        try {
            const visual = ['versioned-visual-reference', 'external-visual-reference'].includes(
                entry.role,
            );
            if (visual && !existsSync(entry.from)) verifyVisualReferences(entry.from);
            if (existsSync(target)) throw new Error('Duplicate external input');
            mkdirSync(dirname(target), { recursive: true });
            // External inputs are copied once; later commands only see this frozen copy.
            cpSync(entry.from, target, { recursive: true, dereference: true });
            if (entry.expectedSha256 && sha(readFileSync(target)) !== entry.expectedSha256)
                throw new Error(`Selected export integrity mismatch: ${entry.destination}`);
            const referenceBundle = visual
                ? verifyVisualReferences(target, metadata.environment?.browserImage)
                : undefined;
            manifest.external.entries.push({
                role: entry.role,
                origin: entry.origin,
                destination: entry.destination,
                producerRunId: entry.producerRunId ?? null,
                expectedSha256: entry.expectedSha256 ?? null,
                ...(referenceBundle ? { referenceBundle } : {}),
            });
        } catch (error) {
            manifest.preparationError = {
                code: error.code ?? 'INPUT_PREPARATION_FAILED',
                message: error.message,
                origin: entry.origin,
            };
            save(run, manifest);
            throw error;
        }
    }
    manifest.external.files = inventory(join(run, 'external'));
    manifest.external.sha256 = fingerprint(manifest.external.files);
    for (const entry of manifest.external.entries) {
        const from = join(run, 'external', entry.destination);
        const to = join(run, 'artifacts', entry.destination);
        mkdirSync(dirname(to), { recursive: true });
        cpSync(from, to, { recursive: true });
    }
    save(run, manifest);
    return manifest;
}

export async function command(run, id, argv, cwd, declaredInputs = []) {
    verifyInputs(run);
    const manifest = load(run);
    if (
        manifest.status !== 'incomplete' ||
        manifest.endedAt ||
        manifest.commands.some((step) => step.id === id)
    )
        throw new Error('Execution is finalized or command was already started');
    const before = inventory(join(run, 'artifacts'));
    const previous = manifest.commands.at(-1);
    if (previous && fingerprint(before) !== fingerprint(previous.artifactsAfter))
        throw new Error('Artifact integrity mismatch between commands');
    const step = {
        id,
        argv,
        cwd,
        declaredInputs,
        startedAt: now(),
        status: 'incomplete',
        environment: {
            node: process.version,
            npm: execFileSync('npm', ['--version'], { encoding: 'utf8' }).trim(),
            platform: process.platform,
            arch: process.arch,
            image: process.env.AUR_EXECUTION_IMAGE,
        },
        log: `logs/${id}.log`,
    };
    manifest.commands.push(step);
    save(run, manifest);
    const start = performance.now();
    const log = join(run, step.log);
    writeFileSync(log, '');
    const { appendFileSync } = await import('node:fs');
    let interrupted;
    const child = spawn(argv[0], argv.slice(1), { cwd, env: process.env, detached: true });
    const cancel = (signal) => {
        interrupted = signal;
        // Kill this command's entire process group, including nested npm/build/server children.
        try {
            process.kill(-child.pid, signal);
        } catch (error) {
            if (error.code !== 'ESRCH') throw error;
        }
    };
    const onINT = () => cancel('SIGINT');
    const onTERM = () => cancel('SIGTERM');
    process.on('SIGINT', onINT);
    process.on('SIGTERM', onTERM);
    for (const [stream, output] of [
        [child.stdout, process.stdout],
        [child.stderr, process.stderr],
    ])
        stream.on('data', (bytes) => {
            appendFileSync(log, bytes);
            output.write(bytes);
        });
    let result;
    try {
        result = await new Promise((resolve) => {
            child.once('error', (error) => resolve({ code: 1, error: error.message }));
            child.once('close', (code, signal) => resolve({ code, signal }));
        });
    } finally {
        process.off('SIGINT', onINT);
        process.off('SIGTERM', onTERM);
    }
    Object.assign(step, result, {
        endedAt: now(),
        durationMs: performance.now() - start,
        status:
            interrupted || result.signal
                ? 'interrupted'
                : result.code === 0
                  ? 'success'
                  : 'failure',
    });
    step.logSha256 = sha(readFileSync(log));
    const after = inventory(join(run, 'artifacts'));
    step.generated = after.filter(
        (file) => !before.some((old) => old.path === file.path && old.sha256 === file.sha256),
    );
    step.artifactsAfter = after;
    save(run, manifest);
    verifyInputs(run);
    if (step.status !== 'success') throw new Error(`${id}: ${step.status} (${result.code})`);
}

// Keep the focused interface narrower than the Playwright CLI.
export function browserSelection(root, args) {
    const [suite, ...options] = args;
    if (!/^[a-z0-9][a-z0-9-]*$/.test(suite ?? ''))
        throw new Error('Expected an exact browser suite stem');
    const file = `specs/${suite}.spec.mjs`;
    if (!existsSync(join(root, 'tests/browser', file)))
        throw new Error(`Unknown browser suite: ${suite}`);
    // Only independently qualified suites may run without the capture workflow.
    const qualifiedSuites = new Set([
        'menu-popup-review',
        'common-actions',
        'menu-presentations',
        'vintage-typed-menus',
        'menus',
        'i18n-components',
    ]);
    if (!qualifiedSuites.has(suite)) throw new Error('Focused browser suite not yet qualified');
    const argv = [file];
    const seen = new Set();
    for (let i = 0; i < options.length; i++) {
        const option = options[i];
        const key = option.startsWith('--project=') ? '--project' : option;
        if (seen.has(key)) throw new Error(`Duplicate browser option: ${key}`);
        seen.add(key);
        if (key === '--project' && /^--project=(desktop|mobile)$/.test(option)) {
            argv.push(option);
        } else if (key === '--grep' && options[i + 1] && !options[i + 1].startsWith('-')) {
            argv.push(option, options[++i]);
        } else throw new Error(`Invalid browser option: ${option}`);
    }
    return argv;
}

export function finish(run, exitCode, signal, exportRoot) {
    const manifest = load(run);
    if (manifest.status !== 'incomplete' || manifest.endedAt)
        throw new Error('Execution already finalized');
    const expected = ['node-install', 'node-task'];
    if (manifest.task === 'check')
        expected.push('browser-install', 'browser-captures', 'browser-tests');
    if (manifest.task === 'browser-test') expected.push('browser-install', 'browser-tests');
    let integrity = true;
    try {
        verifyInputs(run);
        for (const step of manifest.commands) {
            if (
                step.status === 'success' &&
                sha(readFileSync(join(run, step.log))) !== step.logSha256
            )
                throw new Error('Command log integrity mismatch');
        }
        const last = manifest.commands.at(-1);
        if (
            last?.artifactsAfter &&
            fingerprint(inventory(join(run, 'artifacts'))) !== fingerprint(last.artifactsAfter)
        )
            throw new Error('Final artifact integrity mismatch');
        // No imported artifact may be silently overwritten during verification.
        for (const file of manifest.external.files)
            if (sha(readFileSync(join(run, 'artifacts', file.path))) !== file.sha256)
                throw new Error(`External artifact changed: ${file.path}`);
    } catch (error) {
        integrity = false;
        manifest.integrityError = error.message;
    }
    const complete = expected.every((id) => manifest.commands.some((step) => step.id === id));
    const passed = complete && manifest.commands.every((step) => step.status === 'success');
    let evidence = true;
    if (['check', 'browser-test'].includes(manifest.task) && passed) {
        try {
            const reports =
                manifest.task === 'check'
                    ? ['results-captures.json', 'results.json']
                    : ['results.json'];
            for (const name of reports) {
                const report = JSON.parse(readFileSync(join(run, 'artifacts/testbed', name)));
                if (!report.stats || report.stats.expected <= 0 || report.stats.unexpected !== 0)
                    throw new Error(`Invalid browser result: ${name}`);
            }
            const packages = JSON.parse(
                readFileSync(join(run, 'artifacts/distribution-packages.json')),
            ).packages;
            if (packages.length !== 7) throw new Error('Missing seven-package inventory');
            for (const pkg of packages)
                if (sha(readFileSync(join(run, 'artifacts', pkg.archive))) !== pkg.sha256)
                    throw new Error(`Package integrity mismatch: ${pkg.archive}`);
        } catch (error) {
            evidence = false;
            manifest.evidenceError = error.message;
        }
    }
    manifest.status =
        signal || manifest.commands.some((s) => s.status === 'interrupted')
            ? 'interrupted'
            : !integrity ||
                !evidence ||
                exitCode !== 0 ||
                manifest.commands.some((s) => s.status === 'failure')
              ? 'failure'
              : !passed
                ? 'incomplete'
                : 'success';
    manifest.accepted = manifest.task === 'check' && manifest.status === 'success';
    manifest.exitCode = exitCode;
    manifest.signal = signal || null;
    manifest.artifacts = inventory(join(run, 'artifacts'));
    manifest.logs = inventory(join(run, 'logs'));
    let committed = false;
    const commit = () => {
        manifest.endedAt = now();
        manifest.durationMs = Date.parse(manifest.endedAt) - Date.parse(manifest.startedAt);
        save(run, manifest);
        committed = true;
    };
    if (exportRoot && manifest.status === 'success') {
        try {
            const result = exportPackages(run, exportRoot, manifest, (prepared) => {
                // Commit real verification evidence before activating compatibility aliases.
                // A failed terminal write must never publish an incomplete producer.
                manifest.export = prepared;
                commit();
            });
            if (result.status === 'not-applicable') manifest.export = result;
        } catch (error) {
            manifest.export = { status: 'failure', error: error.message };
            manifest.status = 'failure';
            manifest.accepted = false;
            committed = false;
        }
    }
    if (!committed) commit();
    return manifest;
}

/** Compatibility export only. Verification never reads these mutable aliases. */
export function exportPackages(run, root, manifest = load(run), beforePublish) {
    if (manifest.status !== 'success') throw new Error('Cannot export an unsuccessful run');
    if (manifest.task === 'browser-test') throw new Error('Cannot export a focused browser run');
    const files = manifest.artifacts.filter(
        (file) =>
            /^[^/]+\.tgz$|^distribution-packages\.json$/.test(file.path) &&
            !manifest.external.files.some((input) => input.path === file.path),
    );
    if (!files.length) return { status: 'not-applicable' };
    const destination = join(root, 'exports', manifest.id);
    mkdirSync(dirname(destination), { recursive: true });
    mkdirSync(destination);
    let origins = {};
    const previous = join(root, 'exports/current');
    if (existsSync(previous)) {
        const prior = JSON.parse(readFileSync(join(previous, 'export.json')));
        for (const file of prior.files) {
            const bytes = readFileSync(join(previous, file.path));
            if (sha(bytes) !== file.sha256) throw new Error('Previous export integrity mismatch');
            writeFileSync(join(destination, file.path), bytes);
            origins[file.path] = file;
        }
    }
    for (const file of files) {
        const bytes = readFileSync(join(run, 'artifacts', file.path));
        if (sha(bytes) !== file.sha256) throw new Error('Export integrity mismatch');
        writeFileSync(join(destination, file.path), bytes);
        origins[file.path] = { ...file, runId: manifest.id };
    }
    atomicJSON(join(destination, 'export.json'), {
        schemaVersion,
        runId: manifest.id,
        files: Object.values(origins),
        note: 'Compatibility export; each file retains its producer, not a combined acceptance.',
    });
    const changed = [];
    try {
        for (const file of Object.values(origins)) {
            const alias = join(root, file.path);
            const stat = existsSync(alias) ? lstatSync(alias) : undefined;
            let original;
            if (stat?.isSymbolicLink()) original = { link: readlinkSync(alias) };
            else if (stat) {
                // Preserve pre-isolation exports before changing their compatibility aliases.
                const legacy = join(root, 'exports', `legacy-${manifest.id}`);
                mkdirSync(legacy, { recursive: true });
                const backup = join(legacy, file.path);
                copyFileSync(alias, backup);
                original = { backup };
            }
            const temporary = `${alias}.${manifest.id}.tmp`;
            symlinkSync(`exports/current/${file.path}`, temporary);
            renameSync(temporary, alias);
            changed.push({ alias, original });
        }
        beforePublish?.({ status: 'prepared', directory: `exports/${manifest.id}` });
        const producer = load(run);
        if (producer.status !== 'success' || !producer.endedAt || producer.id !== manifest.id)
            throw new Error('Cannot publish an unfinalized producer');
        // Activation is last: every published producer already has terminal evidence.
        const pointer = join(root, 'exports', `.current-${manifest.id}`);
        symlinkSync(manifest.id, pointer);
        renameSync(pointer, previous);
    } catch (error) {
        for (const { alias, original } of changed.reverse()) {
            const temporary = `${alias}.${manifest.id}.rollback`;
            if (original?.link) symlinkSync(original.link, temporary);
            else if (original?.backup) copyFileSync(original.backup, temporary);
            else {
                unlinkSync(alias);
                continue;
            }
            renameSync(temporary, alias);
        }
        throw error;
    }
    return { status: 'success', directory: `exports/${manifest.id}` };
}

async function main() {
    const [action, run = '/run', ...args] = process.argv.slice(2);
    if (action === 'prepare') {
        const metadata = {
            id: process.env.AUR_RUN_ID,
            task: process.env.AUR_TASK,
            commit: process.env.AUR_SOURCE_COMMIT,
            status: readFileSync(join(run, 'source-status.txt'), 'utf8'),
            theme: process.env.AUR_THEME_PACKAGE,
            testSuites: args,
            environment: {
                nodeImage: process.env.AUR_NODE_IMAGE,
                browserImage: process.env.AUR_BROWSER_IMAGE,
                browserPlatform: 'linux/amd64',
            },
        };
        const paths = readFileSync(join(run, 'paths'), 'utf8').split('\0').filter(Boolean);
        const external = [];
        if (metadata.task === 'check')
            external.push({
                from: process.env.AUR_VISUAL_INPUT
                    ? '/visual'
                    : join(run, 'source', visualReferencePath),
                destination: 'icons/before',
                role: process.env.AUR_VISUAL_INPUT
                    ? 'external-visual-reference'
                    : 'versioned-visual-reference',
                origin: process.env.AUR_VISUAL_INPUT ?? `source:${visualReferencePath}`,
            });
        if (process.env.AUR_PACKAGE_INPUT) {
            const source = '/packages';
            const exported = existsSync(join(source, 'export.json'))
                ? JSON.parse(readFileSync(join(source, 'export.json')))
                : undefined;
            const runtime = JSON.parse(readFileSync('/source/projects/ui-runtime/package.json'));
            const archive = (pkg) =>
                `${pkg.name.replace(/^@/, '').replace('/', '-')}-${pkg.version}.tgz`;
            const names =
                metadata.task === 'distribution-check'
                    ? [
                          runtime,
                          ...[
                              'default',
                              'alternative',
                              'cyberpunk',
                              'vintage',
                              'high-contrast',
                          ].map((id) =>
                              JSON.parse(
                                  readFileSync(`/source/packages/themes/${id}/package.json`),
                              ),
                          ),
                          JSON.parse(readFileSync('/source/packages/aur/package.json')),
                      ].map(archive)
                    : [archive(runtime)];
            for (const name of names) {
                const receipt = exported?.files.find((file) => file.path === name);
                if (exported && !receipt)
                    throw new Error(`Archive missing from selected export: ${name}`);
                external.push({
                    from: join(source, name),
                    destination: name,
                    role: 'explicit-package-input',
                    origin: `${process.env.AUR_PACKAGE_INPUT}/${name}`,
                    expectedSha256: receipt?.sha256,
                    producerRunId: receipt?.runId,
                });
            }
        }
        prepare(run, '/source', paths, metadata, external);
    } else if (action === 'execute') {
        const manifest = load(run);
        process.env.AUR_SOURCE_COMMIT = manifest.source.commit;
        process.env.AUR_SOURCE_STATUS = manifest.source.status;
        process.env.AUR_SOURCE_TREE_SHA256 = manifest.source.sha256;
        const browser = args[0] === 'browser';
        const cwd = '/tmp/workspace';
        mkdirSync(cwd);
        cpSync(browser ? join(run, 'source/tests/browser') : join(run, 'source'), cwd, {
            recursive: true,
        });
        const declaredInputs = inventory(join(run, 'artifacts'));
        await command(
            run,
            browser ? 'browser-install' : 'node-install',
            ['npm', 'ci', '--no-audit', '--no-fund'],
            cwd,
        );
        if (browser) {
            const stages = manifest.task === 'browser-test' ? ['tests'] : ['captures', 'tests'];
            for (const stage of stages) {
                process.env.AUR_BROWSER_STAGE = stage;
                await command(
                    run,
                    `browser-${stage}`,
                    [
                        'node_modules/.bin/playwright',
                        'test',
                        ...(manifest.parameters.browserArgs ?? []),
                    ],
                    cwd,
                    inventory(join(run, 'artifacts')),
                );
            }
        } else {
            const argv =
                manifest.task === 'format'
                    ? ['node', 'scripts/verification-format.mjs']
                    : [
                          'npm',
                          'run',
                          manifest.task === 'format-check' ? 'format:check' : manifest.task,
                      ];
            if (manifest.task === 'test' && manifest.parameters.testScope === 'focused') {
                const files = focusedTestFiles(cwd, manifest.parameters.testSuites);
                if (JSON.stringify(files) !== JSON.stringify(manifest.parameters.testFiles))
                    throw new Error('Focused test selection differs from prepared snapshot');
                argv.splice(2, 1, 'test:focused', '--', ...manifest.parameters.testSuites);
            }
            if (manifest.task === 'theme-pack') argv.push('--', manifest.parameters.theme);
            await command(run, 'node-task', argv, cwd, declaredInputs);
        }
    } else if (action === 'finish') {
        const result = finish(run, Number(args[0]), args[1], args[2]);
        if (result.status !== 'success') process.exitCode = 1;
    } else if (action === 'export') exportPackages(run, args[0]);
    else throw new Error(`Unknown verification action: ${action}`);
}
if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href)
    main().catch((error) => {
        console.error(error);
        process.exitCode = 1;
    });
