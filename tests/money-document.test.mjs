import test from 'node:test';
import assert from 'node:assert/strict';
import { validateDocument } from '../out-tsc/tests/projects/ui-runtime/src/validation/validate-document.js';
import { createDocumentState } from '../out-tsc/tests/projects/ui-runtime/src/state/document-state.js';
import { DocumentSession } from '../out-tsc/tests/projects/ui-runtime/src/state/document-session.js';
import { bindDocumentEditor } from '../out-tsc/tests/projects/ui-runtime/src/editor/document-bindings.js';

const prop = (name) => ({ kind: 'property', name });
const field = (value) => ({
    kind: 'field',
    equality: { type: 'exact' },
    input: { kind: 'value', value },
});
const object = (properties) => ({ kind: 'object', properties });
const decimal = { type: 'DECIMAL', required: true, nullable: false, allowExponent: false };
const money = (currency, precision = 0) => ({
    kind: 'field',
    definition: decimal,
    money: { currency, precision },
});
const row = (key, value) => ({ key, value: object({ price: field(value) }) });
function fixture(currency = 'EUR') {
    const document = object({
        currency: field(currency),
        total: field('12.34'),
        lines: {
            kind: 'collection',
            ordered: true,
            allowAdd: true,
            allowRemove: true,
            allowReorder: true,
            rows: [row('a', '12.3456'), row('b', '1.20')],
        },
    });
    const ref = { path: [prop('currency')] };
    const plan = object({
        currency: {
            kind: 'field',
            definition: { type: 'STRING', required: true, nullable: false },
        },
        total: money(ref),
        lines: { kind: 'collection', row: object({ price: money(ref, 2) }) },
    });
    const session = new DocumentSession(createDocumentState(document));
    const options = {
        plan,
        definition: {
            id: 'order',
            label: 'Order',
            fields: [{ id: 'total', path: [prop('total')], artifact: 'field.DECIMAL' }],
            collections: [{ id: 'lines', path: [prop('lines')] }],
        },
        fields: { total: { id: 'total', label: 'Total' } },
        collections: {
            lines: {
                label: 'Lines',
                columns: [
                    { id: 'price', field: 'price', label: 'Price', artifact: 'field.DECIMAL' },
                ],
            },
        },
    };
    return { session, options, plan, document };
}
const changeCurrency = (session, value) =>
    session.change({ kind: 'field', path: [prop('currency')], input: { kind: 'value', value } });
test('document money derives fixed and referenced scales and preserves exact values', () => {
    const { session, options, plan } = fixture();
    const snapshot = bindDocumentEditor(session, options);
    assert.equal(snapshot.validation.state, 'valid');
    assert.equal(snapshot.contexts.total.moneyProfile.scale, 2);
    assert.equal(snapshot.collectionContexts.lines.rows[0].contexts.price.moneyProfile.scale, 4);
    assert.equal(snapshot.collectionContexts.lines.rows[0].values.price, '12.3456');
    const fixed = { ...plan, properties: { ...plan.properties, total: money('KWD') } };
    assert.equal(
        bindDocumentEditor(session, { ...options, plan: fixed }).contexts.total.moneyProfile.scale,
        3,
    );
    assert.equal(session.submit(plan).kind, 'ready');
});
test('currency changes revalidate amount and block submit without rounding or retiring the editor', () => {
    const { session, options, plan } = fixture();
    const before = bindDocumentEditor(session, options);
    changeCurrency(session, 'JPY');
    const after = bindDocumentEditor(session, options);
    assert.equal(after.contexts.total.moneyProfile.scale, 0);
    assert.equal(after.contexts.total.value, '12.34');
    assert.equal(after.contexts.total.editingIdentity, before.contexts.total.editingIdentity);
    assert.equal(after.collectionContexts.lines.rows[0].contexts.price.moneyProfile.scale, 2);
    assert.equal(after.collectionContexts.lines.rows[0].values.price, '12.3456');
    assert.equal(after.validation.state, 'invalid');
    assert(after.validation.issues.some((issue) => issue.code === 'scale'));
    assert.equal(session.submit(plan).kind, 'blocked');
    changeCurrency(session, 'EUR');
    assert.equal(bindDocumentEditor(session, options).validation.state, 'valid');
});
test('unresolved currency never falls back to stale caller profile or guessed scale', () => {
    const { session, options, plan } = fixture();
    const before = bindDocumentEditor(session, options);
    const stale = before.contexts.total.moneyProfile;
    changeCurrency(session, null);
    const snapshot = bindDocumentEditor(session, {
        ...options,
        fields: { total: { ...options.fields.total, moneyProfile: stale } },
    });
    assert.equal(snapshot.contexts.total.moneyProfile, undefined);
    assert.equal(snapshot.contexts.total.disabled, true);
    assert.equal(snapshot.contexts.total.value, '12.34');
    assert(snapshot.validation.issues.some((issue) => issue.code === 'currency'));
    assert.equal(session.submit(plan).kind, 'blocked');
});
test('invalid money declarations reject even in an empty collection', () => {
    const { document, plan } = fixture();
    const empty = {
        ...document,
        properties: { ...document.properties, lines: { ...document.properties.lines, rows: [] } },
    };
    for (const bad of [
        { ...money('EUR'), definition: { ...decimal, constraints: { scale: 2 } } },
        { ...money('EUR'), definition: { type: 'STRING', required: true, nullable: false } },
        money('EUR', -1),
        money({ path: [] }),
        { ...money('EUR'), money: { currency: 'EUR', unknown: true } },
    ]) {
        const invalid = {
            ...plan,
            properties: {
                ...plan.properties,
                lines: { kind: 'collection', row: object({ price: bad }) },
            },
        };
        assert.equal(
            validateDocument({ document: empty, plan: invalid }).state,
            'definition-error',
        );
    }
});

test('row reordering retains money profiles, values and editor identity by key', () => {
    const { session, options } = fixture();
    const initial = bindDocumentEditor(session, options).collectionContexts.lines.rows[0];
    session.change({ kind: 'move-row', path: [prop('lines')], key: 'a', before: null });
    const moved = bindDocumentEditor(session, options).collectionContexts.lines.rows[1];
    assert.equal(moved.key, 'a');
    assert.equal(moved.values.price, initial.values.price);
    assert.equal(moved.contexts.price.moneyProfile.scale, 4);
    assert.equal(moved.contexts.price.editingIdentity, initial.contexts.price.editingIdentity);
});

test('malformed monetary restrictions cannot pass document validation or unlock submit', () => {
    for (const currency of ['EUR', { path: [prop('currency')] }]) {
        for (const constraints of [null, false, 0, [], { minimum: null }, { unknown: true }]) {
            const { session, plan } = fixture();
            const invalid = {
                ...plan,
                properties: {
                    ...plan.properties,
                    total: { ...money(currency), definition: { ...decimal, constraints } },
                },
            };
            const before = session.state;
            assert.equal(
                validateDocument({ document: before.current, plan: invalid }).state,
                'definition-error',
            );
            assert.equal(session.submit(invalid).kind, 'blocked');
            assert.equal(session.state, before);
            assert.equal(session.locked, false);
        }
    }
});

test('monetary document validation and submit retain declared own restrictions', () => {
    for (const currency of ['EUR', { path: [prop('currency')] }]) {
        const { session, plan } = fixture();
        const constraints = Object.defineProperty({}, 'minimum', { value: { value: '100' } });
        const definition = Object.defineProperty({ ...decimal }, 'constraints', {
            value: constraints,
        });
        const restricted = {
            ...plan,
            properties: { ...plan.properties, total: { ...money(currency), definition } },
        };
        const result = session.submit(restricted);
        assert.equal(result.kind, 'blocked');
        assert.equal(result.validation.state, 'invalid');
        assert(result.validation.issues.some((issue) => issue.code === 'minimum'));
        assert.equal(session.locked, false);
    }
});
