import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync, readdirSync } from 'node:fs';
const catalog = JSON.parse(readFileSync('tests/browser/tokens.json'));
test('public token catalog is closed, documented and backed by independent computed-style probes', () => {
    assert.equal(catalog.length, 56);
    assert.equal(new Set(catalog.map((token) => token.name)).size, 56);
    const files = ['projects/ui-runtime/src', 'packages/themes'].flatMap((root) =>
        readdirSync(root, { recursive: true })
            .filter((path) => /\.(css|ts)$/.test(path))
            .map((path) => `${root}/${path}`),
    );
    const source = files.map((path) => readFileSync(path, 'utf8')).join('\n');
    const documented = readFileSync('docs/public/en/themes/contracts/design-tokens.md', 'utf8');
    const consumed = [...new Set(source.match(/--aur-[a-z0-9-]+/g))].sort();
    assert.deepEqual(consumed, catalog.map((token) => token.name).sort());
    for (const token of catalog) {
        assert(documented.includes('`' + token.name + '`'));
        assert(documented.includes(token.name + ': ' + token.value + ';'), token.name + ' example');
        for (const key of [
            'category',
            'purpose',
            'fallback',
            'values',
            'consumers',
            'selector',
            'property',
            'value',
            'expected',
        ])
            assert(token[key], `${token.name}: ${key}`);
    }
    assert.equal(
        /aur-(alternative|cyberpunk|vintage|high-contrast)/.test(
            readFileSync('packages/themes/default/theme.css', 'utf8'),
        ),
        false,
        'Default CSS must not know optional renderer classes',
    );
    assert.equal(
        /aur-default-/.test(readFileSync('packages/themes/high-contrast/theme.css', 'utf8')),
        false,
        'High Contrast CSS must not know Default renderer selectors',
    );
    // Theme defaults must never mask inherited public overrides.
    assert.equal(/--aur-[a-z0-9-]+\s*:/.test(source), false);
    assert.deepEqual(
        catalog
            .filter((token) => token.legacy)
            .map((token) => token.legacy)
            .sort(),
        ['background', 'surface', 'text', 'muted', 'border', 'accent', 'link', 'code', 'focus']
            .map((name) => '--theme-' + name)
            .sort(),
    );
});
