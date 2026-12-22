import { execFileSync, spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { closeSync, existsSync, openSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

const version = '0.9.0-beta.1';
const registry = 'https://registry.npmjs.org/';
const names = [
    'ui-runtime',
    'ui-theme-default',
    'ui-theme-alternative',
    'ui-theme-cyberpunk',
    'ui-theme-vintage',
    'ui-theme-high-contrast',
    'aur-minimal',
    'aur',
];
const hash = (bytes, algorithm, encoding) => createHash(algorithm).update(bytes).digest(encoding);

export function classify(entry, remote) {
    if (remote === null) return 'missing';
    if (remote.integrity !== entry.integrity || remote.beta !== version)
        throw new Error(`Registry integrity or beta tag mismatch: ${entry.name}`);
    return 'present';
}

export function loadEntries(directory, authority) {
    return names.map((short, index) => {
        const name = `@alxarafe/${short}`;
        const rows = authority.split('\n').map((line) => line.split('`'));
        const matches = rows.filter((row) => row[1] === name && /^[a-f0-9]{64}$/.test(row[3]));
        if (matches.length !== 1) throw new Error(`Ambiguous authority: ${name}`);
        const archive = join(directory, `alxarafe-${short}-${version}.tgz`);
        const bytes = readFileSync(archive);
        if (hash(bytes, 'sha256', 'hex') !== matches[0][3])
            throw new Error(`Archive hash mismatch: ${name}`);
        const p = JSON.parse(execFileSync('tar', ['-xOzf', archive, 'package/package.json']));
        if (
            p.name !== name ||
            p.version !== version ||
            p.private !== false ||
            p.publishConfig?.access !== 'public' ||
            p.publishConfig?.tag !== 'beta' ||
            p.publishConfig?.registry !== registry
        )
            throw new Error(`Publication metadata mismatch: ${name}`);
        for (const [dep, value] of Object.entries(p.dependencies ?? {})) {
            if (
                dep.startsWith('@alxarafe/') &&
                (value !== version ||
                    !names.slice(0, index).includes(dep.slice('@alxarafe/'.length)))
            )
                throw new Error(`Invalid internal dependency: ${name} -> ${dep}`);
        }
        const expected =
            short === 'aur-minimal'
                ? ['ui-runtime', 'ui-theme-default']
                : short === 'aur'
                  ? ['aur-minimal', ...names.slice(2, 6)]
                  : [];
        const internal = Object.keys(p.dependencies ?? {})
            .filter((dep) => dep.startsWith('@alxarafe/'))
            .map((dep) => dep.slice('@alxarafe/'.length));
        if (internal.length !== expected.length || expected.some((dep) => !internal.includes(dep)))
            throw new Error(`Internal dependency closure mismatch: ${name}`);
        return { name, archive, integrity: `sha512-${hash(bytes, 'sha512', 'base64')}` };
    });
}

function npm(args, interactive = false) {
    const result = spawnSync('npm', [...args, `--registry=${registry}`], {
        encoding: 'utf8',
        stdio: interactive ? 'inherit' : ['ignore', 'pipe', 'pipe'],
    });
    if (result.error) throw result.error;
    return result;
}

function checked(args) {
    const result = npm(args);
    if (result.status !== 0) throw new Error(`npm ${args[0]} failed: ${result.stderr}`);
    return result.stdout.trim();
}

function lookup(entry) {
    const result = npm([
        'view',
        `${entry.name}@${version}`,
        'dist.integrity',
        '--json',
        '--prefer-online',
    ]);
    if (result.status !== 0) {
        let error;
        try {
            error = JSON.parse(result.stdout).error;
        } catch {
            throw new Error(`Registry lookup failed: ${entry.name}`);
        }
        if (error?.code === 'E404') return null;
        throw new Error(`Registry lookup failed: ${entry.name} (${error?.code})`);
    }
    const tags = JSON.parse(
        checked(['view', entry.name, 'dist-tags', '--json', '--prefer-online']),
    );
    return { integrity: JSON.parse(result.stdout), beta: tags.beta };
}

export function execute(entries, lookupEntry, publish, enabled) {
    for (const entry of entries) classify(entry, lookupEntry(entry));
    for (const entry of entries) {
        const state = classify(entry, lookupEntry(entry));
        console.log(`${entry.name}: ${state}`);
        if (state === 'missing' && enabled) {
            publish(entry);
            if (classify(entry, lookupEntry(entry)) !== 'present')
                throw new Error(`Publication not confirmed: ${entry.name}`);
        }
    }
}

// A submission marker is written before npm is invoked. An interrupted or
// rejected submission requires manual reconciliation, never an automatic retry.
export function executeThemeBatch(entries, lookupEntry, publish, pending, mark) {
    const states = new Map(
        entries.map((entry) => [entry.name, classify(entry, lookupEntry(entry))]),
    );
    if (states.get('@alxarafe/ui-runtime') !== 'present')
        throw new Error('Runtime must be publicly verified before theme batch');
    const themes = names.slice(2, 6).map((name) => `@alxarafe/${name}`);
    for (const entry of entries.filter((item) => themes.includes(item.name))) {
        const state = classify(entry, lookupEntry(entry));
        if (state === 'present' || pending(entry)) {
            console.log(
                `${entry.name}: ${state === 'present' ? state : 'submission pending reconciliation'}`,
            );
            continue;
        }
        mark(entry);
        publish(entry);
        console.log(`${entry.name}: submitted; public verification pending`);
    }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
    try {
        const mode = process.argv[2];
        if (!['--check', '--publish', '--publish-themes'].includes(mode))
            throw new Error('Invalid mode');
        const entries = loadEntries(
            '/release/packages',
            readFileSync('/authority/authority.md', 'utf8'),
        );
        const user = checked(['whoami']);
        const members = JSON.parse(checked(['org', 'ls', 'alxarafe', '--json']));
        if (members[user] !== 'owner') throw new Error('Organization owner required');
        const publish = (entry) => {
            const result = npm(
                [
                    'publish',
                    entry.archive,
                    '--ignore-scripts',
                    '--access',
                    'public',
                    '--tag',
                    'beta',
                ],
                true,
            );
            if (result.status !== 0) throw new Error(`Publication stopped: ${entry.name}`);
        };
        const marker = (entry) => join('/publication-state', entry.name.split('/')[1]);
        const pending = (entry) => existsSync(marker(entry));
        if (mode === '--publish-themes') {
            executeThemeBatch(entries, lookup, publish, pending, (entry) => {
                closeSync(openSync(marker(entry), 'wx', 0o600));
            });
        } else {
            execute(
                entries,
                (entry) => {
                    const remote = lookup(entry);
                    if (remote === null && pending(entry))
                        throw new Error(`Submission pending reconciliation: ${entry.name}`);
                    return remote;
                },
                publish,
                mode === '--publish',
            );
        }
    } catch (error) {
        console.error(error.message);
        process.exitCode = 1;
    }
}
