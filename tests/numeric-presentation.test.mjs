import assert from 'node:assert/strict';
import test from 'node:test';
import {
    createEditorSurfaceIdentity,
    snapshotEditorContext,
} from '../out-tsc/tests/projects/ui-runtime/src/editor/editor-presentation.js';
import { createEditorBindingIdentity } from '../out-tsc/tests/projects/ui-runtime/src/editor/editor-identity.js';
import { EditorPresentationGate } from '../out-tsc/tests/projects/ui-runtime/src/editor/editor-presentation-gate.js';

function projection(separator, observe = () => ({ admitted: true, reconcile: 'none' })) {
    return {
        key: 'field.DECIMAL',
        binding: createEditorBindingIdentity(),
        channel: 'lossless',
        observe,
        surfaces: [
            {
                kind: 'text',
                role: 'value',
                identity: createEditorSurfaceIdentity(),
                access: {
                    id: 'price',
                    label: 'Price',
                    describedBy: [],
                    invalid: false,
                    disabled: false,
                    readOnly: false,
                },
                text: '12.3400',
                multiline: false,
                numeric: { kind: 'decimal', decimalSeparator: separator },
            },
        ],
    };
}

test('localized numeric metadata is snapshotted without changing canonical text', () => {
    const source = projection(',');
    const snapshot = snapshotEditorContext(source);
    source.surfaces[0].numeric.decimalSeparator = '.';
    assert.equal(snapshot.surfaces[0].numeric.decimalSeparator, ',');
    assert.equal(snapshot.surfaces[0].text, '12.3400');
    for (const invalid of ['', 'ab', '2', ' ', '+', null]) {
        assert.throws(() => snapshotEditorContext(projection(invalid)), /Invalid editor surface/);
    }
});

test('separator changes retire observations while retaining value and field identity', () => {
    const received = [];
    const first = projection(',', (event) => {
        received.push(event.text);
        return { admitted: true, reconcile: 'none' };
    });
    const gate = new EditorPresentationGate(() => {});
    const implementation = {};
    const old = gate.update(first, implementation).context;
    const next = {
        ...first,
        surfaces: [
            {
                ...first.surfaces[0],
                numeric: { ...first.surfaces[0].numeric, decimalSeparator: '.' },
            },
        ],
    };
    const current = gate.update(next, implementation).context;
    const event = { kind: 'text', surface: first.surfaces[0].identity, text: '12.3400' };
    assert.equal(current.surfaces[0].identity, old.surfaces[0].identity);
    assert.equal(current.surfaces[0].text, old.surfaces[0].text);
    assert.equal(old.observe(event).admitted, false);
    assert.equal(current.observe(event).admitted, true);
    assert.deepEqual(received, ['12.3400']);
});

test('integer editing metadata is canonical and cannot coexist with money', () => {
    const source = projection('.');
    source.key = 'field.INTEGER';
    const surface = source.surfaces[0];
    surface.numeric.kind = 'integer';
    surface.text = '18446744073709551615';
    assert.equal(snapshotEditorContext(source).surfaces[0].text, surface.text);
    surface.numeric.decimalSeparator = ',';
    assert.throws(() => snapshotEditorContext(source), /Invalid editor surface/);
    surface.numeric.decimalSeparator = '.';
    surface.money = { currency: 'EUR', label: '€', position: 'after', scale: 2 };
    assert.throws(() => snapshotEditorContext(source), /Invalid editor surface/);
});
