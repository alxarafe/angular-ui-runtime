/** SPDX-License-Identifier: Apache-2.0 */
import assert from 'node:assert/strict';
import test from 'node:test';
import { resolveFieldClearAction } from '../out-tsc/tests/projects/ui-runtime/src/editor/field-clear-policy.js';

test('compact policy derives one safe action and never guesses omission', () => {
    for (const type of ['STRING', 'TEXT', 'DECIMAL', 'INTEGER', 'DATE', 'BOOLEAN', 'ENUM']) {
        const definition = { type, required: true, nullable: false };
        assert.equal(resolveFieldClearAction(definition, undefined, undefined), undefined);
        assert.equal(
            resolveFieldClearAction({ ...definition, nullable: true }, undefined, true),
            'set-null',
        );
        assert.equal(
            resolveFieldClearAction(definition, undefined, true),
            ['STRING', 'TEXT'].includes(type) ? 'empty-text' : 'none',
        );
        assert.equal(resolveFieldClearAction(definition, 'none', true), 'none');
        assert.equal(resolveFieldClearAction(definition, 'unset', true), 'unset');
        assert.equal(resolveFieldClearAction(definition, 'set-null', false), 'set-null');
    }
    assert.equal(resolveFieldClearAction(undefined, undefined, true), 'none');
});
