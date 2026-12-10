/** SPDX-License-Identifier: Apache-2.0 */
import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { OFFICIAL_ICON_NAMES } from '../out-tsc/tests/projects/ui-runtime/src/public-api.js';

test('Default adopts the reviewed 53 path definitions from AUR-theme-design-v1', () => {
    const source = readFileSync('packages/themes/default/src/icons.ts', 'utf8');
    const catalog = source.slice(
        source.indexOf('const paths = Object.freeze({'),
        source.indexOf('} satisfies Record<OfficialIconName, string>'),
    );
    const entries = [...catalog.matchAll(/^    (?:'([^']+)'|([\w-]+)):\s*'([^']*)',/gm)];
    const paths = new Map(entries.map(([, quoted, plain, d]) => [quoted ?? plain, d]));
    assert.equal(entries.length, 53);
    assert.deepEqual([...paths.keys()].sort(), [...OFFICIAL_ICON_NAMES].sort());
    assert.equal(new Set(paths.values()).size, 53);
    const canonical = [...paths.keys()]
        .sort()
        .map((name) => `${name}:${paths.get(name)}`)
        .join('\n');
    assert.equal(
        createHash('sha256').update(canonical).digest('hex'),
        'c2a4286ad724c8e39c12d3f0987abbdd36d45a53470e9f7a9335d3028dd1779c',
    );
    assert.match(source, /stroke-miterlimit="2"/);
});
