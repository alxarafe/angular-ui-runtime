import assert from 'node:assert/strict';
import test from 'node:test';
import { Injector, runInInjectionContext, signal } from '@angular/core';
import {
    composeForm,
    DetailGrid,
    provideAurI18n,
    provideThemeRuntime,
    resolveDetailGridAction,
} from '../out-tsc/tests/projects/ui-runtime/src/public-api.js';
import { DEFAULT_THEME } from '../out-tsc/tests/tests/fixtures/theme-components.js';
import { FormActionsGate } from '../out-tsc/tests/projects/ui-runtime/src/form/form-actions-gate.js';
import { DetailActionsGate } from '../out-tsc/tests/projects/ui-runtime/src/grid/detail-actions-gate.js';
import {
    detailBusinessActionState,
    formCollectionBusinessContext,
} from '../out-tsc/tests/projects/ui-runtime/src/grid/detail-business-actions.js';
import { validateGrid } from '../out-tsc/tests/projects/ui-runtime/src/grid/grid-definition.js';
import {
    createDocumentState,
    applyDocumentChange,
} from '../out-tsc/tests/projects/ui-runtime/src/state/document-state.js';

const property = (name) => ({ kind: 'property', name });
const path = (name) => [property(name)];
const cell = (key, name) => [...path('lines'), { kind: 'row', key }, property(name)];
const object = (properties) => ({ kind: 'object', properties });
const field = (value) => ({
    kind: 'field',
    equality: { type: 'exact' },
    input: { kind: 'value', value },
});
const planField = (type) => ({
    kind: 'field',
    definition: { type, required: true, nullable: false },
});
const binding = (name, valuePath = path(name)) => ({ name, path: valuePath });
const action = (options = {}) => ({ id: 'lookup', label: 'Lookup', enabled: true, ...options });
function fixture() {
    const rows = ['a', 'b'].map((key) => ({
        key,
        value: object({ code: field(key.toUpperCase()), secret: field('hidden') }),
    }));
    const state = createDocumentState(
        object({
            header: field('H'),
            lines: {
                kind: 'collection',
                ordered: true,
                allowAdd: true,
                allowRemove: true,
                allowReorder: true,
                rows,
            },
        }),
    );
    const plan = object({
        header: planField('STRING'),
        lines: {
            kind: 'collection',
            row: object({ code: planField('STRING'), secret: planField('STRING') }),
        },
    });
    const definition = {
        id: 'form',
        label: 'Form',
        fields: [{ id: 'header', artifact: 'field.STRING', path: path('header') }],
        collections: [{ id: 'lines', path: path('lines') }],
    };
    const context = {
        id: 'lines',
        label: 'Lines',
        path: path('lines'),
        ordered: true,
        readOnly: false,
        allowAdd: true,
        allowRemove: true,
        allowReorder: true,
        columns: [{ id: 'code', field: 'code', label: 'Code', artifact: 'field.STRING' }],
        actions: [
            action({ parameters: [binding('header'), binding('explicit', cell('a', 'code'))] }),
        ],
        rows: rows.map(({ key }) => ({
            key,
            label: key,
            values: { code: 'STALE DISPLAY' },
            actions: [
                action({ parameters: [binding('header')], rowParameters: [binding('code')] }),
            ],
        })),
    };
    const selection = {
        collectionId: 'lines',
        collectionPath: path('lines'),
        rowKey: 'b',
        actionId: 'lookup',
    };
    return { state, plan, definition, context, selection };
}
const ready = (result) => {
    assert.equal(result.kind, 'ready');
    return result.intent;
};
const blocked = (result, code) => {
    assert.equal(result.kind, 'blocked');
    assert.equal('intent' in result, false);
    assert.deepEqual(
        result.diagnostics.map((item) => item.code),
        [code],
    );
};

test('row origin resolves canonical draft values by stable key across reorder', () => {
    const f = fixture();
    f.state = applyDocumentChange(f.state, {
        kind: 'field',
        path: cell('b', 'code'),
        input: { kind: 'raw', text: 'CURRENT' },
    });
    f.state = applyDocumentChange(f.state, {
        kind: 'move-row',
        path: path('lines'),
        key: 'b',
        before: 'a',
    });
    f.context.rows.reverse();
    const intent = ready(resolveDetailGridAction(f));
    assert.deepEqual(intent.inputs, { header: 'H', code: 'CURRENT' });
    assert.deepEqual(intent.origin, f.selection);
    assert.equal(intent.revision, f.state.revision);
    assert(Object.isFrozen(intent.origin));
    assert(Object.isFrozen(intent.origin.collectionPath[0]));
    assert(Object.isFrozen(intent.inputs));
    assert.equal(f.state.dirty, true);
});

test('grid column parameters preserve exact parsed integers and ignore unrelated validation failures', () => {
    const f = fixture();
    const current = structuredClone(f.state.current);
    for (const row of current.properties.lines.rows) {
        row.value.properties.code = {
            ...field('18446744073709551614'),
            equality: { type: 'INTEGER' },
        };
        row.value.properties.secret = field('');
    }
    f.state = createDocumentState(current);
    f.state = applyDocumentChange(f.state, {
        kind: 'field',
        path: cell('b', 'code'),
        input: { kind: 'raw', text: '18446744073709551615' },
    });
    f.plan.properties.lines.row.properties.code = {
        kind: 'field',
        definition: {
            type: 'INTEGER',
            required: true,
            nullable: false,
            capacity: { bits: 64, signed: false },
        },
    };
    f.plan.properties.lines.row.properties.secret.definition.constraints = { minimumLength: 2 };
    f.context.columns[0].artifact = 'field.INTEGER';
    assert.equal(ready(resolveDetailGridAction(f)).inputs.code, '18446744073709551615');
    f.state = applyDocumentChange(f.state, {
        kind: 'field',
        path: cell('b', 'code'),
        input: { kind: 'raw', text: '18446744073709551616' },
    });
    blocked(resolveDetailGridAction(f), 'invalid-value');
});

test('collection actions have independent identity and can bind an explicit keyed column', () => {
    const f = fixture();
    delete f.selection.rowKey;
    assert.deepEqual(ready(resolveDetailGridAction(f)).inputs, { header: 'H', explicit: 'A' });
    f.context.actions[0].parameters = [binding('hidden', cell('a', 'secret'))];
    blocked(resolveDetailGridAction(f), 'unavailable-field');
});

test('row-relative binding cannot widen the authorized field catalogue or cross rows', () => {
    const f = fixture();
    const row = f.context.rows[1];
    row.actions = [action({ rowParameters: [binding('secret')] })];
    blocked(resolveDetailGridAction(f), 'unavailable-field');
    row.actions = [action({ parameters: [binding('other', cell('a', 'code'))] })];
    blocked(resolveDetailGridAction(f), 'unavailable-field');
    row.actions = [action({ rowParameters: [binding('code')] })];
    f.definition.fields.push({
        id: 'excluded',
        path: cell('b', 'code'),
        artifact: 'field.STRING',
        excluded: true,
    });
    blocked(resolveDetailGridAction(f), 'unavailable-field');
});

test('missing or excluded origins block even parameterless actions', () => {
    const f = fixture();
    f.context.rows[1].actions = [action({ rowParameters: [] })];
    assert.deepEqual(ready(resolveDetailGridAction(f)).inputs, {});
    f.definition.collections[0].excluded = true;
    blocked(resolveDetailGridAction(f), 'unavailable-origin');
    f.definition.collections[0].excluded = false;
    f.selection.collectionPath = path('wrong');
    blocked(resolveDetailGridAction(f), 'unavailable-origin');
    f.selection.collectionPath = path('lines');
    f.state = applyDocumentChange(f.state, { kind: 'remove-row', path: path('lines'), key: 'b' });
    blocked(resolveDetailGridAction(f), 'unavailable-origin');
});

test('grid disabled and effective action state are independent of readonly and structural operations', () => {
    const f = fixture();
    f.context.readOnly = true;
    f.context.allowRemove = false;
    assert.equal(resolveDetailGridAction(f).kind, 'ready');
    f.context.disabled = true;
    blocked(resolveDetailGridAction(f), 'disabled-action');
    f.context.disabled = false;
    f.context.rows[1].actions[0].enabled = false;
    blocked(resolveDetailGridAction(f), 'disabled-action');
    f.context.rows[1].actions = [];
    blocked(resolveDetailGridAction(f), 'unknown-action');
});

test('malformed row metadata rejects duplicate names, nested relative paths and collection-relative declarations', () => {
    const f = fixture();
    const row = f.context.rows[1];
    for (const actions of [
        [
            action({
                parameters: [binding('code', path('header'))],
                rowParameters: [binding('code')],
            }),
        ],
        [action({ rowParameters: [binding('bad', [property('nested'), property('code')])] })],
        [action(), action()],
    ]) {
        row.actions = actions;
        assert.throws(() => validateGrid(f.context, true), /Invalid|immediate property/);
    }
    row.actions = [];
    f.context.actions = [action({ rowParameters: [] })];
    assert.throws(() => validateGrid(f.context, true), /require a row action/);
});

test('business projection reuses form gate without metadata, invalidates changed contracts and removed rows', () => {
    const { context } = fixture();
    const implementation = {},
        emitted = [];
    const gate = new FormActionsGate(
        (id) => emitted.push(id),
        () => update(),
    );
    const update = () => gate.update(detailBusinessActionState(context, 'b'), implementation);
    const first = update();
    assert.deepEqual(first.context.actions, [{ id: 'lookup', label: 'Lookup', enabled: true }]);
    assert.equal('parameterKeys' in first.context, false);
    context.rows.reverse();
    assert.equal(first.context.request('lookup'), true);
    const row = context.rows.find(({ key }) => key === 'b');
    row.actions[0].rowParameters = [binding('renamed', path('code'))];
    assert.equal(first.context.request('lookup'), false);
    const next = update();
    assert.equal(next.mount, first.mount);
    context.rows = context.rows.filter(({ key }) => key !== 'b');
    assert.equal(next.context.request('lookup'), false);
    context.rows.push(row);
    assert.equal(next.context.request('lookup'), false);
    assert.equal(update().context.request('lookup'), true);
    assert.deepEqual(emitted, ['lookup', 'lookup']);
});

test('grid host emits one immutable business origin without structural edits', () => {
    const { context } = fixture();
    const injector = Injector.create({
        providers: [provideAurI18n(), provideThemeRuntime([DEFAULT_THEME])],
    });
    try {
        const grid = runInInjectionContext(injector, () => new DetailGrid());
        grid.context = signal(context);
        grid.readOnly = signal(true);
        const events = [],
            structural = [];
        grid.actionSelected.subscribe((event) => events.push(event));
        grid.gridChange.subscribe((event) => structural.push(event));
        const gate = new FormActionsGate(
            (id) => grid.requestBusinessAction('b', id),
            () => gate.update(grid.businessActionState(['row', 'b']), grid),
        );
        const old = gate.update(grid.businessActionState(['row', 'b']), grid);
        assert.equal(old.context.request('lookup'), true);
        assert.deepEqual(events, [
            {
                collectionId: 'lines',
                collectionPath: path('lines'),
                rowKey: 'b',
                actionId: 'lookup',
            },
        ]);
        assert(Object.isFrozen(events[0]));
        assert(Object.isFrozen(events[0].collectionPath[0]));
        grid.requestBusinessAction(undefined, 'lookup');
        assert.deepEqual(events[1], {
            collectionId: 'lines',
            collectionPath: path('lines'),
            actionId: 'lookup',
        });
        assert.deepEqual(structural, []);
        grid.context.set({ ...context, rows: context.rows.filter((row) => row.key !== 'b') });
        assert.equal(old.context.request('lookup'), false);
        grid.requestBusinessAction('b', 'lookup');
        grid.context.set({ ...context, disabled: true });
        grid.requestBusinessAction(undefined, 'lookup');
        assert.equal(events.length, 2);
    } finally {
        injector.destroy();
    }
});

test('form collection owner only admits the current visible placement and exact identity', () => {
    const { definition, context } = fixture();
    const layout = {
        actions: [],
        tabs: [
            {
                id: 'tab',
                actions: [],
                sections: [
                    {
                        id: 'section',
                        collapsible: true,
                        initiallyCollapsed: false,
                        actions: [],
                        groups: [{ id: 'group', fields: [], collections: [path('lines')] }],
                    },
                ],
            },
        ],
    };
    const state = {
        formId: definition.id,
        composition: composeForm(definition, layout),
        contexts: { lines: context },
        selectedTab: 'tab',
        collapsed: () => false,
    };
    const scope = [definition.id, 'tab', 'section', 'group'];
    const lookup = (location = scope, valuePath = path('lines')) =>
        formCollectionBusinessContext(location, 'lines', valuePath, state);
    assert.equal(lookup(), context);
    assert.equal(lookup([definition.id]), undefined);
    assert.equal(lookup(['other', ...scope.slice(1)]), undefined);
    assert.equal(lookup(scope, path('wrong')), undefined);
    state.selectedTab = 'elsewhere';
    assert.equal(lookup(), undefined);
    state.selectedTab = 'tab';
    state.collapsed = () => true;
    assert.equal(lookup(), undefined);
    state.collapsed = () => false;
    state.composition = composeForm(definition);
    assert.equal(lookup(), undefined);
    assert.equal(lookup([definition.id]), context);
    state.composition = composeForm({
        ...definition,
        collections: [{ ...definition.collections[0], excluded: true }],
    });
    assert.equal(lookup([definition.id]), undefined);
});

test('structural grid actions reject an obsolete parent snapshot and placement', () => {
    const { definition, context } = fixture();
    const injector = Injector.create({
        providers: [provideAurI18n(), provideThemeRuntime([DEFAULT_THEME])],
    });
    try {
        const grid = runInInjectionContext(injector, () => new DetailGrid());
        grid.context = signal(context);
        const current = signal(context);
        const composition = signal(composeForm(definition));
        const parentReadOnly = signal(false);
        grid.businessActionOwner = signal({
            scope: [definition.id],
            source: (scope, id, valuePath) =>
                formCollectionBusinessContext(scope, id, valuePath, {
                    formId: definition.id,
                    composition: composition(),
                    contexts: { lines: current() },
                    selectedTab: undefined,
                    collapsed: () => false,
                }),
            readOnly: parentReadOnly,
        });
        const events = [];
        grid.gridChange.subscribe((event) => events.push(event));
        const make = (key) => {
            const update = () => gate.update(grid.detailActionsState(key), grid);
            const gate = new DetailActionsGate((id) => grid.requestDetailAction(key, id), update);
            return update;
        };
        const add = make(undefined);
        const row = make('b');
        const initialAdd = add().context;
        const initialRow = row().context;

        // The parent has replaced its snapshot; the child input has not caught up.
        const reordered = { ...context, rows: [...context.rows].reverse() };
        current.set(reordered);
        assert.equal(initialAdd.request('add'), false);
        assert.equal(initialRow.request('remove'), false);
        assert.equal(initialRow.request('move-up'), false);
        grid.add();
        grid.remove('b');
        grid.move('b', 'a');
        grid.step('b', -1);
        assert.deepEqual(events, []);
        grid.context.set(reordered);
        assert.equal(initialRow.request('remove'), false);
        assert.equal(row().context.request('move-down'), true);

        // Removal/exclusion of the current placement also closes admission.
        const visible = add().context;
        composition.set(composeForm({ ...definition, collections: [] }));
        assert.equal(visible.request('add'), false);
        grid.add();
        assert.equal(events.length, 1);
        composition.set(composeForm(definition));
        assert.equal(visible.request('add'), false);
        assert.equal(add().context.request('add'), true);
        assert.deepEqual(
            events.map((event) => event.kind),
            ['move-row', 'add-row'],
        );
    } finally {
        injector.destroy();
    }
});

test('structural actions consult live parent readonly without disabling business actions', () => {
    const { context } = fixture();
    const injector = Injector.create({
        providers: [provideAurI18n(), provideThemeRuntime([DEFAULT_THEME])],
    });
    try {
        const grid = runInInjectionContext(injector, () => new DetailGrid());
        grid.context = signal(context);
        grid.readOnly = signal(false);
        const parentReadOnly = signal(false);
        grid.businessActionOwner = signal({
            scope: ['form'],
            source: () => context,
            readOnly: parentReadOnly,
        });
        const events = [],
            business = [];
        grid.gridChange.subscribe((event) => events.push(event));
        grid.actionSelected.subscribe((event) => business.push(event));
        const update = () => gate.update(grid.detailActionsState('b'), grid);
        const gate = new DetailActionsGate((id) => grid.requestDetailAction('b', id), update);
        const initial = update().context;
        parentReadOnly.set(true);
        assert.equal(initial.request('remove'), false);
        assert(update().context.actions.every((action) => !action.enabled));
        grid.add();
        grid.remove('b');
        grid.move('b', 'a');
        grid.requestBusinessAction('b', 'lookup');
        assert.deepEqual(events, []);
        assert.equal(business.length, 1);
        parentReadOnly.set(false);
        assert.equal(initial.request('remove'), false);
        assert.equal(update().context.request('remove'), true);
        assert.equal(events.length, 1);
    } finally {
        injector.destroy();
    }
});

test('form-owned cell intents require current placement, snapshot and parent edit permission', () => {
    const { context: original } = fixture();
    const context = {
        ...original,
        rows: original.rows.map((row) => ({
            ...row,
            contexts: { code: { selector: { options: [], previous: false, next: true } } },
        })),
    };
    const injector = Injector.create({
        providers: [provideAurI18n(), provideThemeRuntime([DEFAULT_THEME])],
    });
    try {
        const grid = runInInjectionContext(injector, () => new DetailGrid());
        grid.context = signal(context);
        grid.readOnly = signal(false);
        const current = signal(context);
        const parentReadOnly = signal(false);
        grid.businessActionOwner = signal({
            scope: ['form'],
            source: () => current(),
            readOnly: parentReadOnly,
        });
        const events = [];
        grid.gridChange.subscribe((event) => events.push(['change', event]));
        grid.gridEdit.subscribe((event) => events.push(['edit', event]));
        grid.gridPage.subscribe((event) => events.push(['page', event]));
        grid.gridTouched.subscribe((event) => events.push(['touch', event]));
        const request = () => {
            grid.edit('b', 'code', 'new');
            grid.editInput('b', 'code', { kind: 'value', value: 'new' });
            grid.page('b', 'code', 'next');
            grid.touch('b', 'code');
        };

        // The child remains bound to the old rows after the parent has removed one.
        current.set({ ...context, rows: context.rows.filter((row) => row.key !== 'b') });
        request();
        current.set(undefined);
        request();
        current.set(context);
        parentReadOnly.set(true);
        request();
        assert.deepEqual(events, []);

        // A newer per-cell permission must not be bypassed before input propagation.
        parentReadOnly.set(false);
        const restricted = {
            ...context,
            rows: context.rows.map((row) =>
                row.key === 'b'
                    ? { ...row, contexts: { code: { ...row.contexts.code, readOnly: true } } }
                    : row,
            ),
        };
        current.set(restricted);
        request();
        grid.context.set(restricted);
        request();
        assert.deepEqual(events, []);

        current.set(context);
        grid.context.set(context);
        request();
        assert.deepEqual(
            events.map(([kind]) => kind),
            ['change', 'edit', 'page', 'touch'],
        );
        for (const [, event] of events) {
            assert.equal(event.collectionId, 'lines');
            assert.deepEqual(event.path, cell('b', 'code'));
        }
    } finally {
        injector.destroy();
    }
});

test('grid host refreshes authoritative owner before admitting captured business actions', () => {
    const { context } = fixture();
    const injector = Injector.create({
        providers: [provideAurI18n(), provideThemeRuntime([DEFAULT_THEME])],
    });
    try {
        const grid = runInInjectionContext(injector, () => new DetailGrid());
        grid.context = signal(context);
        const current = signal(context);
        grid.businessActionOwner = signal({
            scope: ['form', 'tab', 'section', 'group'],
            source: () => current(),
        });
        const events = [];
        grid.actionSelected.subscribe((event) => events.push(event));
        const update = () => gate.update(grid.businessActionState(['row', 'b']), grid);
        const gate = new FormActionsGate((id) => grid.requestBusinessAction('b', id), update);
        const old = update();
        current.set({
            ...context,
            rows: context.rows.map((row) => (row.key === 'b' ? { ...row, actions: [] } : row)),
        });
        assert.equal(old.context.request('lookup'), false);
        current.set(context);
        assert.equal(old.context.request('lookup'), false);
        const live = update();
        current.set(undefined);
        assert.equal(live.context.request('lookup'), false);
        grid.requestBusinessAction('b', 'lookup');
        assert.deepEqual(events, []);
        current.set(context);
        assert.equal(update().context.request('lookup'), true);
        assert.equal(events.length, 1);
    } finally {
        injector.destroy();
    }
});
