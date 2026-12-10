import assert from 'node:assert/strict';
import test from 'node:test';
import {
    applyDocumentChange,
    createDocumentState,
    resolveAurMoneyProfile,
    validateField,
} from '../out-tsc/tests/projects/ui-runtime/src/public-api.js';

const policy = { required: true, nullable: false, allowExponent: false };
const property = (name) => ({ kind: 'property', name });
const field = (value) => ({
    kind: 'field',
    equality: { type: 'exact' },
    input: { kind: 'value', value },
});
const object = (properties) => ({ kind: 'object', properties });
const currencyPath = [property('currency')];
const pricePath = [property('price')];
const options = { currency: { path: currencyPath }, precision: 2 };
const fixture = () =>
    createDocumentState(object({ currency: field('EUR'), price: field('12.3456') }));
const resolve = (state, source = options) => resolveAurMoneyProfile(source, policy, state.current);

test('fixed and referenced currencies resolve to the same profile', () => {
    const state = fixture();
    assert.deepEqual(resolve(state), resolve(state, { currency: 'EUR', precision: 2 }));
    assert.equal(resolve(state).profile.scale, 4);
});

test('currency changes re-resolve scale without modifying or rounding the price', () => {
    const original = fixture();
    const current = applyDocumentChange(original, {
        kind: 'field',
        path: currencyPath,
        input: { kind: 'value', value: 'JPY' },
    });
    const result = resolve(current);
    assert.equal(result.kind, 'resolved');
    assert.equal(result.profile.scale, 2);
    assert.equal(result.profile.format.currency, 'JPY');
    assert.deepEqual(current.current.properties.price, original.current.properties.price);
    assert.equal(resolve(original).profile.scale, 4);
    const validation = validateField({
        definition: result.profile.definition,
        input: current.current.properties.price.input,
        path: pricePath,
    });
    assert.equal(validation.state, 'invalid');
    assert(validation.issues.some((issue) => issue.code === 'scale'));
});

test('unresolved currency states never silently substitute a default', () => {
    const original = fixture();
    for (const [input, reason] of [
        [{ kind: 'absent' }, 'absent'],
        [{ kind: 'raw', text: 'EU' }, 'raw'],
        [{ kind: 'value', value: null }, 'null'],
        [{ kind: 'value', value: '' }, 'invalid-code'],
        [{ kind: 'value', value: true }, 'invalid-code'],
    ]) {
        const state = applyDocumentChange(original, { kind: 'field', path: currencyPath, input });
        assert.deepEqual(resolve(state), { kind: 'unresolved', reason });
    }
    assert.deepEqual(resolve(original, { currency: { path: [property('missing')] } }), {
        kind: 'unresolved',
        reason: 'missing-path',
    });
    assert.deepEqual(resolve(original, { currency: { path: [property('constructor')] } }), {
        kind: 'unresolved',
        reason: 'missing-path',
    });
    assert.throws(() => resolve(original, { currency: { path: [] } }));
});

test('row currency references use stable keys, including after reordering', () => {
    const linesPath = [property('lines')];
    const source = {
        currency: { path: [...linesPath, { kind: 'row', key: 'b' }, ...currencyPath] },
    };
    const original = createDocumentState(
        object({
            lines: {
                kind: 'collection',
                ordered: true,
                allowAdd: true,
                allowRemove: true,
                allowReorder: true,
                rows: [
                    { key: 'a', value: object({ currency: field('EUR') }) },
                    { key: 'b', value: object({ currency: field('KWD') }) },
                ],
            },
        }),
    );
    assert.equal(resolve(original, source).profile.scale, 3);
    const moved = applyDocumentChange(original, {
        kind: 'move-row',
        path: linesPath,
        key: 'b',
        before: 'a',
    });
    assert.deepEqual(resolve(moved, source), resolve(original, source));
    const removed = applyDocumentChange(moved, { kind: 'remove-row', path: linesPath, key: 'b' });
    assert.deepEqual(resolve(removed, source), { kind: 'unresolved', reason: 'missing-path' });
    assert.deepEqual(resolve(original, { currency: { path: linesPath } }), {
        kind: 'unresolved',
        reason: 'not-field',
    });
});
