/** SPDX-License-Identifier: Apache-2.0 */
import assert from 'node:assert/strict';
import test from 'node:test';
import { DetailGridCellFocusRegistry } from '../out-tsc/tests/projects/ui-runtime/src/grid/detail-grid-cell-focus.js';

const key = (scope, row, column) => JSON.stringify([scope, row, ['cell', column]]);

test('cell focus targets use exact collection, row and column identities without positional fallback', () => {
    const registry = new DetailGridCellFocusRegistry(),
        calls = [];
    const targets = [key('a', 'r /?#', 'x'), key('a', 'r /?#', 'y'), key('b', 'r /?#', 'x')];
    targets.forEach((id) =>
        registry.register(id, () => {
            calls.push(id);
            return true;
        }),
    );
    assert.equal(registry.focus(targets[1]), true);
    assert.equal(registry.focus(key('a', 'missing', 'x')), false);
    assert.equal(registry.focus(targets[2]), true);
    assert.deepEqual(calls, [targets[1], targets[2]]);
});

test('retired targets cannot be focused or unregister a replacement with the same key', () => {
    const registry = new DetailGridCellFocusRegistry(),
        id = key('a', 'row', 'column');
    let calls = 0;
    const retire = registry.register(id, () => {
        calls++;
        return true;
    });
    assert.throws(() => registry.register(id, () => false), /Duplicate detail cell focus target/);
    assert.equal(registry.focus(id), true);
    retire();
    assert.equal(registry.focus(id), false);
    const replacement = registry.register(id, () => {
        calls += 10;
        return true;
    });
    retire();
    assert.equal(registry.focus(id), true);
    assert.equal(calls, 11);
    replacement();
    assert.equal(registry.focus(id), false);
});

test('a retained target decides current focusability on every reveal', () => {
    const registry = new DetailGridCellFocusRegistry(),
        id = key('a', 'row', 'column');
    let connected = true,
        disabled = false;
    const retire = registry.register(id, () => connected && !disabled);
    assert.equal(registry.focus(id), true);
    connected = false;
    assert.equal(registry.focus(id), false);
    connected = true;
    disabled = true;
    assert.equal(registry.focus(id), false);
    disabled = false;
    assert.equal(registry.focus(id), true);
    retire();
    assert.equal(registry.focus(id), false);
});
