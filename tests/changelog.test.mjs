import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

// Keep the structural grammar aligned with scripts/candidate-notes.py.
test('cumulative changelog has one development section and unique valid entries', () => {
    const content = readFileSync(new URL('../CHANGELOG.md', import.meta.url), 'utf8');
    const sections = content.split('\n## Development changes\n');
    assert.equal(sections.length, 2);
    const ids = new Set();
    for (const line of sections[1].split('\n## ')[0].split('\n')) {
        if (!line.trim()) continue;
        const match = /^- \[([A-Za-z0-9._-]+)\] (.+)$/.exec(line);
        assert.ok(match, `Invalid changelog entry: ${line}`);
        assert.ok(!ids.has(match[1]), `Duplicate changelog entry: ${match[1]}`);
        ids.add(match[1]);
    }
});
