import test from 'node:test';
import { FormActionsGate } from '../out-tsc/tests/projects/ui-runtime/src/form/form-actions-gate.js';
import { formActionParameterKeys } from '../out-tsc/tests/projects/ui-runtime/src/form/action-parameters.js';
import { composeForm } from '../out-tsc/tests/projects/ui-runtime/src/form/compose-form.js';
import assert from 'node:assert/strict';
import { resolveDocumentAction } from '../out-tsc/tests/projects/ui-runtime/src/editor/document-actions.js';
import {
    createDocumentState,
    applyDocumentChange,
} from '../out-tsc/tests/projects/ui-runtime/src/state/document-state.js';

const property = (name) => ({ kind: 'property', name });
const path = (...names) => names.map(property);
const field = (value, equality = { type: 'exact' }, flags = {}) => ({
    kind: 'field',
    equality,
    input: { kind: 'value', value },
    ...flags,
});
const object = (properties) => ({ kind: 'object', properties });
const planField = (type, options = {}) => ({
    kind: 'field',
    definition: { type, required: true, nullable: false, ...options },
});
const binding = (name, valuePath = path(name), options = {}) => ({
    name,
    path: valuePath,
    ...options,
});
const definition = (parameters, fields, options = {}) => ({
    id: 'editor',
    label: 'Editor',
    fields: fields.map((item, index) => ({
        id: `field-${index}`,
        artifact: 'field.STRING',
        path: item,
    })),
    actions: [{ id: 'lookup', label: 'Lookup', enabled: true, parameters, ...options }],
});
const edit = (state, valuePath, input) =>
    applyDocumentChange(state, { kind: 'field', path: valuePath, input });
const resolve = (state, plan, def, actionId = 'lookup') =>
    resolveDocumentAction({ state, plan, definition: def, actionId });
const ready = (result) => {
    assert.equal(result.kind, 'ready');
    return result.intent;
};
const codes = (result) => {
    assert.equal(result.kind, 'blocked');
    assert.equal('intent' in result, false);
    return result.diagnostics.map(({ code }) => code);
};
const freeze = (value) => {
    if (value && typeof value === 'object') {
        assert(Object.isFrozen(value));
        for (const child of Object.values(value)) freeze(child);
    }
};
const simple = () => ({
    state: createDocumentState(object({ code: field('ABC') })),
    plan: object({ code: planField('STRING') }),
    def: definition([binding('code')], [path('code')]),
});

test('current parsed values, exact numerics and read-only values, not original or unrelated invalid fields', () => {
    let state = createDocumentState(
        object({
            id: field('18446744073709551615', { type: 'INTEGER' }, { readOnly: true }),
            amount: field('1.00', { type: 'DECIMAL', allowExponent: false }),
            destination: field('OLD'),
            other: field('', { type: 'exact' }, { disabled: true }),
        }),
    );
    const plan = object({
        id: planField('INTEGER', { capacity: { bits: 64, signed: false } }),
        amount: planField('DECIMAL', { allowExponent: false }),
        destination: planField('STRING'),
        other: planField('STRING', { constraints: { minimumLength: 2 } }),
    });
    const def = definition(
        [binding('record', path('id')), binding('amount'), binding('destination')],
        [path('id'), path('amount'), path('destination'), path('other')],
    );
    state = edit(state, path('amount'), { kind: 'raw', text: '12.34000000000000001' });
    state = edit(state, path('destination'), { kind: 'raw', text: '41001' });
    const before = structuredClone(state);
    const result = resolve(state, plan, def);
    const intent = ready(result);
    assert.deepEqual(intent, {
        formId: 'editor',
        actionId: 'lookup',
        revision: state.revision,
        inputs: {
            record: '18446744073709551615',
            amount: '12.34000000000000001',
            destination: '41001',
        },
        checks: [],
    });
    freeze(result);
    assert.deepEqual(state, before);
    assert.equal(state.current.properties.amount.input.kind, 'raw');
    assert.equal(state.dirty, true);
    assert.equal(Object.isFrozen(def.actions[0].parameters[0]), false);
    const later = edit(state, path('destination'), { kind: 'raw', text: '28001' });
    assert.equal(ready(resolve(later, plan, def)).inputs.destination, '28001');
    assert.equal(intent.inputs.destination, '41001');
    assert.notEqual(intent.revision, later.revision);
});

test('absence, null, empty string and false are distinct; blocked parameters never emit partial inputs', () => {
    const state = createDocumentState(
        object({
            missing: field(null, { type: 'exact' }, { input: { kind: 'absent' } }),
            nullable: field(null),
            empty: field(''),
            flag: field(false),
        }),
    );
    const plan = object({
        missing: planField('STRING', { required: false }),
        nullable: planField('STRING', { nullable: true }),
        empty: planField('STRING'),
        flag: planField('BOOLEAN'),
    });
    const fields = ['missing', 'nullable', 'empty', 'flag'].map((name) => path(name));
    const def = definition(
        [binding('missing'), binding('nullable'), binding('empty'), binding('flag')],
        fields,
    );
    assert.deepEqual(codes(resolve(state, plan, def)), ['missing-value', 'null-not-allowed']);
    def.actions[0].parameters[0].required = false;
    def.actions[0].parameters[1].nullable = true;
    const result = ready(resolve(state, plan, def));
    assert.deepEqual(result.inputs, { nullable: null, empty: '', flag: false });
    assert.equal(Object.hasOwn(result.inputs, 'missing'), false);
    const requiredPlan = object({ ...plan.properties, missing: planField('STRING') });
    assert.deepEqual(codes(resolve(state, requiredPlan, def)), ['invalid-value']);
    const invalidBoolean = edit(state, path('flag'), { kind: 'raw', text: 'false' });
    assert.deepEqual(codes(resolve(invalidBoolean, plan, def)), ['invalid-value']);
});

test('unknown, disabled and legacy actions cannot produce a parameterized request; explicit empty list can', () => {
    const { state, plan, def } = simple();
    assert.deepEqual(codes(resolve(state, plan, def, 'unknown')), ['unknown-action']);
    def.actions[0].enabled = false;
    assert.deepEqual(codes(resolve(state, plan, def)), ['disabled-action']);
    def.actions[0].enabled = true;
    delete def.actions[0].parameters;
    assert.deepEqual(codes(resolve(state, plan, def)), ['not-parameterized']);
    def.actions[0].parameters = [];
    assert.deepEqual(ready(resolve(state, plan, def)).inputs, {});
    def.actions.push({ ...def.actions[0] });
    assert.throws(() => resolve(state, plan, def), /Duplicate form action identity/);
});

test('an excluded or unlisted field cannot be extracted from the editing tree', () => {
    const { state, plan, def } = simple();
    def.fields[0].excluded = true;
    assert.deepEqual(codes(resolve(state, plan, def)), ['unavailable-field']);
    def.fields = [];
    assert.deepEqual(codes(resolve(state, plan, def)), ['unavailable-field']);
    def.fields = [{ id: 'missing', artifact: 'field.STRING', path: path('missing') }];
    def.actions[0].parameters = [binding('missing')];
    assert.deepEqual(codes(resolve(state, plan, def)), ['unavailable-field']);
});

test('relevant plan errors block, unrelated definition errors do not poison a field lookup', () => {
    const state = createDocumentState(object({ code: field('ABC'), unrelated: field('X') }));
    const def = definition([binding('code')], [path('code')]);
    const plan = object({ code: planField('STRING') });
    assert.equal(ready(resolve(state, plan, def)).inputs.code, 'ABC');
    assert.deepEqual(codes(resolve(state, object({}), def)), ['definition-error']);
    assert.deepEqual(codes(resolve(state, null, def)), ['definition-error']);
    const invalid = edit(state, path('code'), { kind: 'raw', text: '' });
    const constrained = object({
        code: planField('STRING', { constraints: { minimumLength: 1 } }),
        unrelated: planField('STRING'),
    });
    assert.deepEqual(codes(resolve(invalid, constrained, def)), ['invalid-value']);
});

test('deferred checks are denied by default and remain explicitly unconfirmed when allowed', () => {
    const { state, def } = simple();
    const plan = object({
        code: planField('STRING', {
            constraints: { pattern: { dialect: 'server', source: '^ABC$' } },
        }),
    });
    assert.deepEqual(codes(resolve(state, plan, def)), ['deferred-check']);
    def.actions[0].parameters[0].allowDeferred = true;
    def.actions[0].parameters.push(binding('alias', path('code'), { allowDeferred: true }));
    const intent = ready(resolve(state, plan, def));
    assert.deepEqual(intent.inputs, { code: 'ABC', alias: 'ABC' });
    assert.deepEqual(intent.checks, [{ reason: 'server-pattern', path: path('code') }]);
    freeze(intent);
});

test('typed keyed field paths survive reordering and reject excluded collection or removed row', () => {
    const rows = {
        kind: 'collection',
        ordered: true,
        allowAdd: true,
        allowRemove: true,
        allowReorder: true,
        rows: [
            { key: 'a', value: object({ code: field('A') }) },
            { key: 'b', value: object({ code: field('B') }) },
        ],
    };
    let state = createDocumentState(object({ rows }));
    const plan = object({
        rows: { kind: 'collection', row: object({ code: planField('STRING') }) },
    });
    const cell = [property('rows'), { kind: 'row', key: 'b' }, property('code')];
    const def = definition([binding('code', cell)], [cell]);
    assert.equal(ready(resolve(state, plan, def)).inputs.code, 'B');
    state = applyDocumentChange(state, {
        kind: 'move-row',
        path: path('rows'),
        key: 'b',
        before: 'a',
    });
    assert.equal(ready(resolve(state, plan, def)).inputs.code, 'B');
    def.collections = [{ id: 'rows', path: path('rows'), excluded: true }];
    assert.deepEqual(codes(resolve(state, plan, def)), ['unavailable-field']);
    delete def.collections;
    state = applyDocumentChange(state, { kind: 'remove-row', path: path('rows'), key: 'b' });
    assert.deepEqual(codes(resolve(state, plan, def)), ['unavailable-field']);
});

test('malformed declarative metadata rejects instead of silently binding a different field', () => {
    const { state, plan, def } = simple();
    const malformed = [
        null,
        {},
        new Array(1),
        [binding('')],
        [binding('code'), binding('code')],
        [binding('code', 'code')],
        [binding('code', [])],
        [binding('code', [{ kind: 'row', key: 'x' }])],
        [binding('code', [{ kind: 'property', name: 'code', extra: 1 }])],
        [binding('code', path('code'), { required: 'false' })],
        [binding('code', path('code'), { expression: 'arbitrary-code' })],
    ];
    for (const parameters of malformed) {
        def.actions[0].parameters = parameters;
        assert.throws(() => resolve(state, plan, def), /Invalid/);
    }
    def.actions[0].parameters = [binding('__proto__', path('code'))];
    const inputs = ready(resolve(state, plan, def)).inputs;
    assert.equal(Object.getPrototypeOf(inputs), Object.prototype);
    assert.equal(Object.hasOwn(inputs, '__proto__'), true);
    assert.equal(inputs.__proto__, 'ABC');
});

test('parameter arrays cannot silently omit bindings or rewrite typed paths', () => {
    const { state, plan, def } = simple();
    const skipped = [binding('code')];
    Object.defineProperty(skipped, Symbol.iterator, { value: function* () {} });
    const rewritten = path('code');
    Object.defineProperty(rewritten, 'map', { value: () => [] });
    const sparse = new Array(1);
    sparse.extra = binding('code');
    for (const parameters of [skipped, [binding('code', rewritten)], sparse]) {
        def.actions[0].parameters = parameters;
        assert.throws(() => resolve(state, plan, def), /Invalid action parameter/);
    }
});

test('parameter admission rejects accessors before reading bindings or paths', () => {
    const { state, plan, def } = simple();
    let reads = 0;
    const getter = () => {
        reads++;
        return true;
    };
    const policy = Object.defineProperty(binding('code'), 'allowDeferred', { get: getter });
    const segment = Object.defineProperty(property('code'), 'name', { get: getter });
    const entry = Object.defineProperty([binding('code')], '0', { get: getter });
    const pathEntry = Object.defineProperty(path('code'), '0', { get: getter });
    for (const parameters of [
        [policy],
        [binding('code', [segment])],
        entry,
        [binding('code', pathEntry)],
    ]) {
        def.actions[0].parameters = parameters;
        assert.throws(() => resolve(state, plan, def), /Invalid action parameter/);
    }
    assert.equal(reads, 0);
    def.actions[0].parameters = [binding('code')];
    assert.equal(ready(resolve(state, plan, def)).inputs.code, 'ABC');
});

test('form action catalogues reject executable metadata before reading permissions', () => {
    const { state, plan, def } = simple();
    const action = def.actions[0];
    let reads = 0;
    const accessor = Object.defineProperty({ ...action }, 'enabled', {
        get() {
            reads++;
            return true;
        },
    });
    const iterator = [action];
    iterator[Symbol.iterator] = function* () {
        reads++;
        yield { ...action, enabled: true };
    };
    for (const actions of [[accessor], iterator, Object.assign(new Array(1), { extra: action })]) {
        const invalid = { ...def, actions };
        assert.throws(() => composeForm(invalid), /Invalid action catalogue data/);
        assert.throws(() => resolve(state, plan, invalid), /Invalid action catalogue data/);
        assert.throws(() => formActionParameterKeys(invalid, []), /Invalid action catalogue data/);
    }
    assert.equal(reads, 0);
    const disabled = { ...def, actions: [{ ...action, enabled: false }] };
    assert.deepEqual(codes(resolve(state, plan, disabled)), ['disabled-action']);
});

function actionHost(initial, onAction) {
    let current = initial;
    const implementation = {};
    const gate = new FormActionsGate(onAction, () => update());
    const update = () => {
        const actions = composeForm(current).actions;
        return gate.update(
            {
                id: current.id,
                label: current.label,
                active: true,
                actions,
                parameterKeys: formActionParameterKeys(current, actions),
            },
            implementation,
        );
    };
    return { update, set: (next) => (current = next) };
}

test('admitted form actions resolve the latest edited values and never expose parameters to a theme', () => {
    let { state, plan, def } = simple();
    const emitted = [];
    const host = actionHost(def, (id) => emitted.push(resolve(state, plan, def, id)));
    const old = host.update().context;
    assert.deepEqual(old.actions, [{ id: 'lookup', label: 'Lookup', enabled: true }]);
    assert.equal('parameterKeys' in old, false);
    state = edit(state, path('code'), { kind: 'raw', text: 'CURRENT' });
    def = definition([binding('code', path('code'), { required: true })], [path('code')], {
        label: 'Translated',
    });
    host.set(def);
    assert.equal(old.request('lookup'), true);
    assert.equal(ready(emitted[0]).inputs.code, 'CURRENT');
    assert.equal(ready(emitted[0]).revision, state.revision);
    assert.equal(state.dirty, true);
});

test('observed changes to action parameter contracts retire only affected callbacks', () => {
    const initial = definition([binding('code')], [path('code'), path('other')]);
    const legacy = { id: 'legacy', label: 'Legacy', enabled: true };
    const catalogue = (parameters) => ({
        ...initial,
        actions: [{ ...initial.actions[0], parameters }, legacy],
    });
    const emitted = [];
    const host = actionHost(catalogue([binding('code')]), (id) => emitted.push(id));
    const old = host.update();
    for (const parameters of [
        [binding('code', path('other'))],
        [binding('renamed')],
        [binding('code', path('code'), { required: false })],
        [binding('code', path('code'), { nullable: true })],
        [binding('code', path('code'), { allowDeferred: true })],
        [],
        undefined,
    ]) {
        host.set(catalogue([binding('code')]));
        const before = host.update();
        host.set(catalogue(parameters));
        assert.equal(before.context.request('lookup'), false);
        const next = host.update();
        assert.equal(next.mount, before.mount);
        assert.equal(before.context.request('legacy'), true);
        assert.equal(next.context.request('lookup'), true);
        host.set(catalogue([binding('code')]));
        assert.equal(before.context.request('lookup'), false);
    }
    assert.equal(old.context.request('lookup'), false);
    assert.equal(emitted.length, 14);
});
