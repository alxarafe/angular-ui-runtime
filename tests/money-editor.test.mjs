import assert from 'node:assert/strict';
import test from 'node:test';
import { createAurMoneyProfile } from '../out-tsc/tests/projects/ui-runtime/src/i18n/money-profile.js';
import { moneyEditorAdornment } from '../out-tsc/tests/projects/ui-runtime/src/editor/money-editor.js';
import {
    createEditorSurfaceIdentity,
    snapshotEditorContext,
} from '../out-tsc/tests/projects/ui-runtime/src/editor/editor-presentation.js';
import { createEditorBindingIdentity } from '../out-tsc/tests/projects/ui-runtime/src/editor/editor-identity.js';
import { EditorPresentationGate } from '../out-tsc/tests/projects/ui-runtime/src/editor/editor-presentation-gate.js';

const policy = { required: true, nullable: false, allowExponent: false };
const profile = (currency, options = {}) => createAurMoneyProfile({ currency, ...options }, policy);

test('money editor derives a separate localized unit and effective scale', () => {
    assert.deepEqual(moneyEditorAdornment(profile('EUR', { precision: 2 }), 'es-ES'), {
        currency: 'EUR',
        label: '€',
        position: 'after',
        scale: 4,
    });
    assert.equal(moneyEditorAdornment(profile('USD'), 'en-US').position, 'before');
    assert.deepEqual(
        moneyEditorAdornment(
            profile('JPY', { currencyPosition: 'after', currencyDisplay: 'code' }),
            'en-US',
        ),
        {
            currency: 'JPY',
            label: 'JPY',
            position: 'after',
            scale: 0,
        },
    );
    assert.equal(
        moneyEditorAdornment(profile('KWD', { precision: 2, currencyPosition: 'before' }), 'es-ES')
            .scale,
        5,
    );
    assert.equal(
        moneyEditorAdornment(profile('EUR', { currencyDisplay: 'name' }), 'es-ES').label,
        'EUR',
    );
});

function projection(money, observe = () => ({ admitted: true, reconcile: 'none' })) {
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
                text: '-9007199254740993.123400',
                multiline: false,
                money,
            },
        ],
    };
}

test('money projection snapshots preserve exact text and isolate metadata', () => {
    const money = moneyEditorAdornment(profile('EUR', { precision: 2 }), 'es-ES');
    const source = projection(money);
    const captured = snapshotEditorContext(source);
    money.label = 'changed';
    assert.equal(captured.surfaces[0].money.label, '€');
    assert.ok(Object.isFrozen(captured.surfaces[0].money));
    assert.equal(captured.surfaces[0].text, '-9007199254740993.123400');
    for (const invalid of [
        null,
        { ...money, currency: 'invalid' },
        { ...money, scale: -1 },
        { ...money, position: 'middle' },
    ]) {
        assert.throws(() => snapshotEditorContext(projection(invalid)), /Invalid editor surface/);
    }
});

test('changing currency retires stale observations without replacing the amount or identity', () => {
    const observed = [];
    const first = projection(
        moneyEditorAdornment(profile('EUR', { precision: 2 }), 'es-ES'),
        (event) => {
            observed.push(event.text);
            return { admitted: true, reconcile: 'none' };
        },
    );
    const gate = new EditorPresentationGate(() => {});
    const implementation = {};
    const initial = gate.update(first, implementation).context;
    const event = {
        kind: 'text',
        surface: first.surfaces[0].identity,
        text: '-9007199254740993.123400',
    };
    assert.equal(initial.observe(event).admitted, true);
    const next = {
        ...first,
        surfaces: [{ ...first.surfaces[0], money: moneyEditorAdornment(profile('JPY'), 'es-ES') }],
    };
    const current = gate.update(next, implementation).context;
    assert.equal(current.surfaces[0].identity, initial.surfaces[0].identity);
    assert.equal(current.surfaces[0].text, initial.surfaces[0].text);
    assert.equal(initial.observe(event).admitted, false);
    assert.equal(current.observe(event).admitted, true);
    assert.deepEqual(observed, [event.text, event.text]);
});
