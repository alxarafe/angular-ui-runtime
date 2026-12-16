import assert from 'node:assert/strict';
import test from 'node:test';
import { Injector, reflectComponentType, runInInjectionContext, signal } from '@angular/core';
import * as api from '../out-tsc/tests/projects/ui-runtime/src/public-api.js';
import { snapshotFormField } from '../out-tsc/tests/projects/ui-runtime/src/form/form-field-definition.js';
import { validateFieldContext } from '../out-tsc/tests/projects/ui-runtime/src/form/form-contexts.js';

const field = {
    id: 'value',
    path: [{ kind: 'property', name: 'value' }],
    artifact: 'field.STRING',
};
const context = { id: 'manual-value', label: 'Value', value: '001' };
const compose = (entry) => api.composeForm({ id: 'form', label: 'Form', fields: [entry] });

test('manual field is a public standalone component without private query mode', () => {
    const metadata = reflectComponentType(api.SemanticField);
    assert.equal(metadata.selector, 'aur-field');
    assert.equal(metadata.isStandalone, true);
    assert.deepEqual(metadata.inputs.map((item) => item.templateName).sort(), [
        'context',
        'field',
        'readOnly',
    ]);
    assert.deepEqual(metadata.outputs.map((item) => item.templateName).sort(), [
        'fieldChange',
        'fieldEdit',
        'fieldPage',
        'fieldTouched',
    ]);
    assert.equal(api.FormFieldOutlet, undefined);
});

test('manual and automatic fields share admission and detached typed paths', () => {
    const source = { ...field, path: [{ kind: 'property', name: 'original' }] };
    const snapshot = snapshotFormField(source);
    assert.deepEqual(snapshot, compose(source).unplaced[0]);
    assert(Object.isFrozen(snapshot));
    assert(Object.isFrozen(snapshot.path));
    assert(Object.isFrozen(snapshot.path[0]));
    source.path[0].name = 'changed';
    assert.equal(snapshot.path[0].name, 'original');
    for (const invalid of [
        { ...field, id: '' },
        { ...field, path: [] },
        { ...field, path: [{ kind: 'row', key: '' }] },
        { ...field, artifact: 'shell' },
        { ...field, artifact: 'field.PASSWORD' },
        { ...field, controlId: undefined },
        { ...field, excluded: 'false' },
    ]) {
        assert.throws(() => snapshotFormField(invalid));
        assert.throws(() => compose(invalid));
    }
    assert.equal(snapshotFormField({ ...field, excluded: true }).excluded, true);
    assert.deepEqual(compose({ ...field, excluded: true }).unplaced, []);
});

test('manual field admits only the current parent binding', () => {
    const injector = Injector.create({ providers: [] });
    try {
        const host = runInInjectionContext(injector, () => new api.SemanticField());
        host.field = signal(field);
        host.context = signal(context);
        host.readOnly = signal(false);
        const initial = host.boundField();
        const admit = host.fieldOwnerAdmission;
        assert(admit(initial, context));
        host.readOnly.set(true);
        assert(!admit(initial, context));
        host.readOnly.set(false);
        const updated = { ...context, readOnly: true };
        host.context.set(updated);
        assert(!admit(initial, context));
        host.context.set(context);
        host.field.set({ ...field, excluded: true });
        assert(!admit(initial, context));
        assert(!admit(host.boundField(), context));
        host.field.set({ ...field });
        assert(!admit(initial, context));
        assert(admit(host.boundField(), context));
    } finally {
        injector.destroy();
    }
});

test('manual renderer admission preserves exact values and rejects malformed contexts', () => {
    for (const value of ['001', '9007199254740993123', false, null])
        assert.doesNotThrow(() => validateFieldContext({ ...context, value }));
    for (const invalid of [
        undefined,
        { ...context, id: '' },
        { ...context, label: '' },
        { ...context, value: 1 },
        { ...context, disabled: 'false' },
        { ...context, readOnly: 1 },
        { ...context, help: 1 },
    ])
        assert.throws(() => validateFieldContext(invalid));
});
