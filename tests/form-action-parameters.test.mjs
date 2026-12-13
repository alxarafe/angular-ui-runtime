import test from 'node:test';
import assert from 'node:assert/strict';
import { composeForm } from '../out-tsc/tests/projects/ui-runtime/src/form/compose-form.js';

const path = [{ kind: 'property', name: 'code' }];
const definition = () => ({
    id: 'editor',
    label: 'Editor',
    fields: [{ id: 'code', artifact: 'field.STRING', path }],
    actions: [
        { id: 'lookup', label: 'Lookup', enabled: true, parameters: [{ name: 'code', path }] },
        { id: 'back', label: 'Back', enabled: true },
    ],
});

test('the existing action composition exposes presentation metadata only', () => {
    const def = definition();
    const composed = composeForm(def);
    assert.deepEqual(composed.actions, [
        { id: 'lookup', label: 'Lookup', enabled: true },
        { id: 'back', label: 'Back', enabled: true },
    ]);
    assert(Object.isFrozen(composed.actions[0]));
    assert.deepEqual(def.actions[0].parameters, [{ name: 'code', path }]);
    assert.equal(Object.isFrozen(def.actions[0].parameters), false);
});

test('invalid parameter metadata cannot enter an effective form catalogue', () => {
    const def = definition();
    def.actions[0].parameters.push({ name: 'code', path });
    assert.throws(() => composeForm(def), /Invalid action parameter binding/);
    def.actions[0].parameters = [{ name: 'code', path: 'code' }];
    assert.throws(() => composeForm(def), /Invalid action parameter path/);
});
