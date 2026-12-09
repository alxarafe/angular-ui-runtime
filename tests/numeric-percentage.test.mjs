/** SPDX-License-Identifier: Apache-2.0 */
import assert from 'node:assert/strict';
import test from 'node:test';
import {
    createEditorSurfaceIdentity,
    snapshotEditorContext,
} from '../out-tsc/tests/projects/ui-runtime/src/editor/editor-presentation.js';
import { createEditorBindingIdentity } from '../out-tsc/tests/projects/ui-runtime/src/editor/editor-identity.js';
import { EditorPresentationGate } from '../out-tsc/tests/projects/ui-runtime/src/editor/editor-presentation-gate.js';

function projection() {
    return {
        key: 'field.DECIMAL',
        binding: createEditorBindingIdentity(),
        channel: 'lossless',
        observe: () => ({ admitted: true, reconcile: 'none' }),
        surfaces: [
            {
                kind: 'text',
                role: 'value',
                identity: createEditorSurfaceIdentity(),
                access: {
                    id: 'discount',
                    label: 'Discount',
                    describedBy: [],
                    invalid: false,
                    disabled: false,
                    readOnly: false,
                },
                text: '10.0000',
                multiline: false,
                numeric: { kind: 'decimal', decimalSeparator: ',', unit: 'percent' },
            },
        ],
    };
}

test('percentage metadata is immutable and does not scale canonical values', () => {
    const source = projection();
    const snapshot = snapshotEditorContext(source);
    delete source.surfaces[0].numeric.unit;
    assert.equal(snapshot.surfaces[0].numeric.unit, 'percent');
    assert.equal(snapshot.surfaces[0].text, '10.0000');
    assert.equal(snapshotEditorContext(source).surfaces[0].numeric.unit, undefined);
    source.surfaces[0].numeric.unit = 'other';
    assert.throws(() => snapshotEditorContext(source), /Invalid editor surface/);
});

test('changing percentage semantics retires earlier observations', () => {
    const source = projection();
    const gate = new EditorPresentationGate(() => {});
    const implementation = {};
    const prior = gate.update(source, implementation).context;
    delete source.surfaces[0].numeric.unit;
    const current = gate.update(source, implementation).context;
    const event = { kind: 'text', surface: source.surfaces[0].identity, text: '10.0000' };
    assert.equal(prior.observe(event).admitted, false);
    assert.equal(current.observe(event).admitted, true);
});
