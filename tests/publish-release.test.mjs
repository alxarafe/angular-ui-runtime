import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { classify, execute, executeThemeBatch, loadEntries } from '../scripts/publish-release.mjs';

const entry = { name: '@alxarafe/aur', integrity: 'sha512-test' };
const remote = { integrity: entry.integrity, beta: '0.9.0-beta.1' };

test('registry state distinguishes missing, matching and conflicting versions', () => {
    assert.equal(classify(entry, null), 'missing');
    assert.equal(classify(entry, remote), 'present');
    assert.throws(() => classify(entry, { ...remote, integrity: 'different' }));
    assert.throws(() => classify(entry, { ...remote, beta: 'different' }));
});

test('check never publishes and resume skips matching versions', () => {
    let calls = 0;
    let state = null;
    const publish = () => {
        calls++;
        state = remote;
    };
    execute([entry], () => state, publish, false);
    assert.equal(calls, 0);
    execute([entry], () => state, publish, true);
    execute([entry], () => state, publish, true);
    assert.equal(calls, 1);
});

test('preflight failure prevents all publication', () => {
    assert.throws(
        () =>
            execute(
                [entry, { ...entry, name: 'other' }],
                (item) => {
                    if (item.name === 'other') throw new Error('network');
                    return null;
                },
                () => assert.fail('unexpected publication'),
                true,
            ),
        /network/,
    );
});

test('unconfirmed publication stops execution', () => {
    assert.throws(
        () =>
            execute(
                [entry],
                () => null,
                () => {},
                true,
            ),
        /not confirmed/,
    );
});

const packageNames = [
    'ui-runtime',
    'ui-theme-default',
    'ui-theme-alternative',
    'ui-theme-cyberpunk',
    'ui-theme-vintage',
    'ui-theme-high-contrast',
    'aur-minimal',
    'aur',
];
const version = '0.9.0-beta.1';

function fixture(t, mutate = () => {}) {
    const directory = mkdtempSync(join(tmpdir(), 'aur-publication-'));
    t.after(() => rmSync(directory, { recursive: true, force: true }));
    mkdirSync(join(directory, 'package'));
    const rows = packageNames.map((short) => {
        const dependencies =
            short === 'aur-minimal'
                ? ['ui-runtime', 'ui-theme-default']
                : short === 'aur'
                  ? ['aur-minimal', ...packageNames.slice(2, 6)]
                  : [];
        const manifest = {
            name: `@alxarafe/${short}`,
            version,
            private: false,
            publishConfig: {
                access: 'public',
                tag: 'beta',
                registry: 'https://registry.npmjs.org/',
            },
            dependencies: Object.fromEntries(
                dependencies.map((dep) => [`@alxarafe/${dep}`, version]),
            ),
        };
        mutate(short, manifest);
        writeFileSync(join(directory, 'package/package.json'), JSON.stringify(manifest));
        const archive = join(directory, `alxarafe-${short}-${version}.tgz`);
        execFileSync('tar', ['-czf', archive, '-C', directory, 'package']);
        const sha = createHash('sha256').update(readFileSync(archive)).digest('hex');
        return `| \`${manifest.name}\` | \`${sha}\` |`;
    });
    return { directory, authority: rows.join('\n') };
}

test('loads eight archives in dependency order with exact integrity', (t) => {
    const { directory, authority } = fixture(t);
    const entries = loadEntries(directory, authority);
    assert.deepEqual(
        entries.map((item) => item.name),
        packageNames.map((name) => `@alxarafe/${name}`),
    );
    for (const item of entries) {
        assert.equal(
            item.integrity,
            `sha512-${createHash('sha512').update(readFileSync(item.archive)).digest('base64')}`,
        );
    }
});

for (const [label, mutate, pattern] of [
    [
        'wrong dependency version',
        (p) => {
            p.dependencies['@alxarafe/ui-runtime'] = '0.0.0';
        },
        /Invalid internal dependency/,
    ],
    [
        'forward dependency',
        (p) => {
            p.dependencies['@alxarafe/aur'] = version;
        },
        /Invalid internal dependency/,
    ],
    [
        'missing dependency',
        (p) => {
            delete p.dependencies['@alxarafe/ui-runtime'];
        },
        /closure mismatch/,
    ],
    [
        'unexpected earlier dependency',
        (p) => {
            p.dependencies['@alxarafe/ui-theme-alternative'] = version;
        },
        /closure mismatch/,
    ],
    [
        'incorrect metadata',
        (p) => {
            p.publishConfig.tag = 'latest';
        },
        /Publication metadata mismatch/,
    ],
]) {
    test(`rejects ${label}`, (t) => {
        const { directory, authority } = fixture(t, (short, p) => {
            if (short === 'aur-minimal') mutate(p);
        });
        assert.throws(() => loadEntries(directory, authority), pattern);
    });
}

test('rejects altered archive', (t) => {
    const { directory, authority } = fixture(t);
    writeFileSync(join(directory, `alxarafe-ui-runtime-${version}.tgz`), 'altered');
    assert.throws(() => loadEntries(directory, authority), /Archive hash mismatch/);
});

test('rejects ambiguous authority', (t) => {
    const { directory, authority } = fixture(t);
    assert.throws(
        () => loadEntries(directory, `${authority}\n${authority}`),
        /Ambiguous authority/,
    );
});

test('theme batch submits independent themes once and excludes facades and Default', () => {
    const entries = packageNames.map((name) => ({ ...entry, name: `@alxarafe/${name}` }));
    const lookup = (item) => (item === entries[0] ? remote : null);
    const markers = new Set();
    const submitted = [];
    const run = () =>
        executeThemeBatch(
            entries,
            lookup,
            (item) => {
                assert.ok(markers.has(item.name));
                submitted.push(item.name);
            },
            (item) => markers.has(item.name),
            (item) => markers.add(item.name),
        );
    run();
    run();
    assert.deepEqual(
        submitted,
        entries.slice(2, 6).map((item) => item.name),
    );
});

test('theme batch requires public runtime and stops on conflicting preflight', () => {
    const entries = packageNames.map((name) => ({ ...entry, name: `@alxarafe/${name}` }));
    const forbidden = () => assert.fail('unexpected submission');
    assert.throws(
        () =>
            executeThemeBatch(
                entries,
                () => null,
                forbidden,
                () => false,
                forbidden,
            ),
        /Runtime must/,
    );
    assert.throws(
        () =>
            executeThemeBatch(
                entries,
                (item) => (item === entries[7] ? { ...remote, beta: 'wrong' } : remote),
                forbidden,
                () => false,
                forbidden,
            ),
        /mismatch/,
    );
});
