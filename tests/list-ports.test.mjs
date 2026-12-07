import { provideAurI18n } from '../out-tsc/tests/projects/ui-runtime/src/public-api.js';
import assert from 'node:assert/strict';
import test from 'node:test';
import { Injector, runInInjectionContext, signal } from '@angular/core';
import {
    ListGrid,
    provideThemeRuntime,
} from '../out-tsc/tests/projects/ui-runtime/src/public-api.js';
import { DEFAULT_THEME } from '../out-tsc/tests/tests/fixtures/theme-components.js';
import {
    validateSelectedKeys,
    validateListPaging,
    snapshotListQuery,
} from '../out-tsc/tests/projects/ui-runtime/src/grid/list-ports.js';
const row = (key) => ({ key, label: 'Repeated', values: { value: '18446744073709551615' } });
const context = {
    id: 'list',
    label: 'List',
    columns: [{ id: 'value', field: 'value', label: 'Value' }],
    rows: [row('a /?#'), row('b')],
    selectable: true,
};
const query = {
    inputs: [
        { id: 'search', label: 'Search', value: '  e\u0301 null 9007199254740993 ' },
        {
            id: 'sort',
            label: 'Sort',
            value: '',
            choices: [
                { value: '', label: 'Default' },
                { value: 'opaque/-?', label: 'Repeated' },
            ],
        },
        { id: 'filter', label: 'Filter', value: '1e-', message: 'Application feedback' },
    ],
};
const page = { offset: 0, pageSize: 2, previous: true, next: true };
function fixture() {
    const injector = Injector.create({
        providers: [provideAurI18n(), provideThemeRuntime([DEFAULT_THEME])],
    });
    const list = runInInjectionContext(injector, () => new ListGrid());
    list.context = signal(context);
    list.selectedKeys = signal(['outside']);
    list.paging = signal(page);
    list.query = signal(query);
    list.disabled = signal(false);
    list.readOnly = signal(false);
    list.busy = signal(false);
    const single = [],
        selection = [],
        ranges = [],
        pages = [],
        edits = [],
        applies = [];
    list.rowSelected.subscribe((e) => single.push(e));
    list.selectionRangeChange.subscribe((e) => ranges.push(e));
    list.selectionChange.subscribe((e) => selection.push(e));
    list.pageChange.subscribe((e) => pages.push(e));
    list.queryChange.subscribe((e) => edits.push(e));
    list.queryApply.subscribe((e) => applies.push(e));
    return {
        list,
        single,
        selection,
        ranges,
        pages,
        edits,
        applies,
        close: () => injector.destroy(),
    };
}
test('legacy activation and controlled multi selection have separate explicit channels; outside-page keys persist', () => {
    const f = fixture();
    try {
        f.list.select('a /?#');
        assert.deepEqual(f.single, ['a /?#']);
        f.list.setSelected('a /?#', true);
        f.list.setSelected('outside', false);
        f.list.setSelected('missing', true);
        assert.deepEqual(f.selection, [{ key: 'a /?#', selected: true }]);
        assert(Object.isFrozen(f.selection[0]));
        assert.deepEqual(f.list.selectedKeys(), ['outside']);
        f.list.selectedKeys.set(['outside', 'a /?#']);
        f.list.setSelected('a /?#', true);
        f.list.setSelected('a /?#', false);
        assert.deepEqual(f.selection.at(-1), { key: 'a /?#', selected: false });
        assert.equal(f.selection.length, 2);
        f.list.context.set({ ...context, rows: [row('c')] });
        assert.deepEqual(f.list.keys(), ['outside', 'a /?#']);
        assert.equal(f.list.outsideCount(), 2);
        f.list.context.set(context);
        assert.equal(f.list.isSelected('a /?#'), true);
        f.list.selectedKeys.set(undefined);
        f.list.setSelected('b', true);
        assert.equal(f.selection.length, 2);
    } finally {
        f.close();
    }
});
test('pager uses explicit availability, safe offsets, known/unknown totals and never guesses from empty/short pages', () => {
    const f = fixture();
    try {
        f.list.requestPage('previous');
        assert.equal(f.pages.length, 0);
        f.list.context.set({ ...context, rows: [] });
        f.list.requestPage('next');
        assert.deepEqual(f.pages, [{ direction: 'next', offset: 2, pageSize: 2 }]);
        assert.equal(f.list.paging().offset, 0);
        f.list.paging.set({ ...page, offset: 2, total: 4 });
        f.list.requestPage('next');
        assert.equal(f.pages.length, 1);
        f.list.requestPage('previous');
        assert.equal(f.pages.at(-1).offset, 0);
        f.list.paging.set({ ...page, offset: 1 });
        f.list.requestPage('previous');
        assert.equal(f.pages.at(-1).offset, 0);
        f.list.paging.set({ ...page, total: 0 });
        f.list.requestPage('next');
        assert.equal(f.pages.length, 3);
        f.list.paging.set({ ...page, next: false });
        f.list.requestPage('next');
        assert.equal(f.pages.length, 3);
        f.list.paging.set({ ...page, offset: Number.MAX_SAFE_INTEGER });
        f.list.requestPage('next');
        assert.equal(f.pages.length, 3);
        assert(f.pages.every(Object.isFrozen));
    } finally {
        f.close();
    }
});
test('query edits retain exact strings and application tokens; only an explicit apply snapshots inputs', () => {
    const f = fixture();
    try {
        const exact = '  null false 9007199254740993 e\u0301 /?#  ';
        f.list.editQuery('search', exact);
        f.list.editQuery('filter', '');
        f.list.editQuery('sort', 'opaque/-?');
        assert.deepEqual(f.edits, [
            { id: 'search', value: exact },
            { id: 'filter', value: '' },
            { id: 'sort', value: 'opaque/-?' },
        ]);
        assert.equal(f.applies.length, 0);
        assert.equal(f.list.query(), query);
        for (const value of [null, false, 1, 'unknown']) f.list.editQuery('sort', value);
        assert.equal(f.edits.length, 3);
        f.list.query.set({
            ...query,
            inputs: query.inputs.map((input) =>
                input.id === 'search' ? { ...input, value: exact } : input,
            ),
        });
        f.list.applyQuery();
        assert.equal(f.applies.length, 1);
        assert.equal(f.applies[0][0].value, exact);
        assert(Object.isFrozen(f.applies[0]));
        assert(Object.isFrozen(f.applies[0][0]));
        assert.equal(f.list.queryContextFor(query.inputs[1]).documentInput.value, '');
        assert.deepEqual(f.list.queryContextFor(query.inputs[2]).feedback, [
            'Application feedback',
        ]);
    } finally {
        f.close();
    }
});
test('busy, disabled and readonly suppress even synthetic intents; input flags suppress only their edits', () => {
    for (const flag of ['busy', 'disabled', 'readOnly']) {
        const f = fixture();
        try {
            f.list[flag].set(true);
            f.list.select('b');
            f.list.setSelected('b', true);
            f.list.requestPage('next');
            f.list.editQuery('filter', 'draft');
            f.list.applyQuery();
            assert.deepEqual(
                [f.single, f.selection, f.pages, f.edits, f.applies],
                [[], [], [], [], []],
            );
        } finally {
            f.close();
        }
    }
    const f = fixture();
    try {
        f.list.query.set({
            inputs: [
                { id: 'locked', label: 'Locked', value: 'x', readOnly: true },
                { id: 'disabled', label: 'Disabled', value: 'x', disabled: true },
            ],
        });
        f.list.editQuery('locked', 'z');
        f.list.editQuery('disabled', 'z');
        assert.equal(f.edits.length, 0);
    } finally {
        f.close();
    }
});
test('malformed ports reject without coercion; query snapshots retain opaque values and repeated labels', () => {
    const snapshot = snapshotListQuery(query);
    assert.notEqual(snapshot.inputs, query.inputs);
    assert(Object.isFrozen(snapshot.inputs[1].choices[0]));
    for (const keys of [null, ['a', 'a'], [''], [1]])
        assert.throws(() => validateSelectedKeys(keys));
    for (const bad of [
        null,
        { ...page, offset: -1 },
        { ...page, pageSize: 0 },
        { ...page, total: 1.2 },
        { ...page, next: 1 },
        { ...page, offset: Number.MAX_SAFE_INTEGER + 1 },
    ])
        assert.throws(() => validateListPaging(bad));
    for (const bad of [
        null,
        { inputs: [query.inputs[0], query.inputs[0]] },
        { inputs: [{ ...query.inputs[0], value: null }] },
        { inputs: [{ ...query.inputs[1], value: 'missing' }] },
        {
            inputs: [
                {
                    ...query.inputs[1],
                    choices: [
                        { value: '', label: 'One' },
                        { value: '', label: 'Two' },
                    ],
                },
            ],
        },
    ])
        assert.throws(() => snapshotListQuery(bad));
});

test('range snapshots use stable keys in visual order, preserve outside selection and never duplicate individual or legacy events', () => {
    const f = fixture();
    try {
        const keys = ['a /?#', 'b', 'c:[]🚀', 'd'];
        f.list.context.set({ ...context, rows: keys.map(row) });
        f.list.selectedKeys.set(['outside', 'b']);
        f.list.setSelected(keys[0], true);
        f.list.selectRange(keys[2]);
        assert.deepEqual(f.ranges, [
            { anchorKey: keys[0], targetKey: keys[2], keys: keys.slice(0, 3), selected: true },
        ]);
        assert(Object.isFrozen(f.ranges[0]));
        assert(Object.isFrozen(f.ranges[0].keys));
        assert.deepEqual(f.list.selectedKeys(), ['outside', 'b']);
        assert.equal(f.selection.length, 1);
        assert.equal(f.single.length, 0);
        f.list.setSelected(keys[3], true);
        f.list.selectRange(keys[1]);
        assert.deepEqual(f.ranges.at(-1).keys, keys.slice(1));
        f.list.selectRange('missing');
        assert.equal(f.ranges.length, 2);
        f.list.selectRange(keys[3]);
        assert.deepEqual(f.ranges.at(-1).keys, [keys[3]]);
        // Even a fully selected range is one explicit additive intention.
        f.list.selectedKeys.set(keys);
        f.list.selectRange(keys[1]);
        assert.deepEqual(f.ranges.at(-1).keys, keys.slice(1));
    } finally {
        f.close();
    }
});
test('anchor survives equivalent refresh and selection updates but invalidates on order, membership, list or page identity', () => {
    const f = fixture();
    try {
        f.list.setSelected('a /?#', true);
        f.list.context.set({
            ...context,
            rows: context.rows.map((r) => ({ ...r, values: { value: 'refresh' } })),
        });
        f.list.selectedKeys.set(['outside']);
        assert.equal(f.list.anchor(), 'a /?#');
        f.list.selectRange('b');
        assert.deepEqual(f.ranges.at(-1).keys, ['a /?#', 'b']);
        const changes = [
            () => f.list.context.set({ ...context, rows: [...context.rows].reverse() }),
            () => f.list.context.set({ ...context, rows: [row('b')] }),
            () => f.list.context.set(context),
            () => f.list.paging.set({ ...page, offset: 2 }),
            () => f.list.paging.set({ ...page, offset: 2, pageSize: 3 }),
            () => f.list.context.set({ ...context, id: 'another-list' }),
        ];
        for (const change of changes) {
            f.list.setSelected('b', true);
            change();
            assert.equal(f.list.anchor(), undefined);
            const before = f.ranges.length;
            f.list.selectRange('b');
            assert.equal(f.ranges.length, before + 1);
            assert.deepEqual(f.ranges.at(-1).keys, ['b']);
        }
        f.list.selectedKeys.set(undefined);
        assert.equal(f.list.anchor(), undefined);
        f.list.selectRange('b');
        assert.deepEqual(f.list.selectedKeys(), undefined);
    } finally {
        f.close();
    }
});
test('range blocks synthetic requests and render emits nothing; empty, missing and boundary keys are safe', () => {
    const f = fixture();
    try {
        assert.equal(f.list.anchor(), undefined);
        f.list.grid();
        f.list.keys();
        f.list.anchorLabel();
        assert.deepEqual(f.ranges, []);
        for (const flag of ['busy', 'disabled', 'readOnly']) {
            f.list[flag].set(true);
            f.list.selectRange('b');
            f.list.setSelected('b', true);
            assert.equal(f.list.anchor(), undefined);
            f.list[flag].set(false);
        }
        f.list.context.set({ ...context, rows: [] });
        f.list.selectRange('b');
        assert.deepEqual(f.ranges, []);
        f.list.context.set(context);
        f.list.selectRange('b');
        assert.deepEqual(f.ranges[0].keys, ['b']);
    } finally {
        f.close();
    }
});

test('keyboard range boundaries do not wrap and preserve the anchor while focus follows stable targets', () => {
    const f = fixture();
    try {
        const focused = [];
        const body = {
            focus: (target) => {
                focused.push(target);
                return true;
            },
        };
        const step = (key, direction, kind = 'selection') =>
            f.list.stepRange({ key, direction, kind }, body);
        step('a /?#', 'previous');
        assert.deepEqual(f.ranges, []);
        step('a /?#', 'next');
        assert.deepEqual(focused, [{ kind: 'selection', key: 'b' }]);
        assert.deepEqual(f.ranges[0], {
            anchorKey: 'a /?#',
            targetKey: 'b',
            keys: ['a /?#', 'b'],
            selected: true,
        });
        step('b', 'next');
        assert.equal(f.ranges.length, 1);
        step('b', 'previous', 'activation');
        assert.deepEqual(f.ranges.at(-1).keys, ['a /?#']);
        for (const flag of ['busy', 'disabled', 'readOnly']) {
            f.list[flag].set(true);
            step('a /?#', 'next');
            f.list[flag].set(false);
        }
        assert.equal(f.ranges.length, 2);
        assert.deepEqual(focused, [
            { kind: 'selection', key: 'b' },
            { kind: 'activation', key: 'a /?#' },
        ]);
        step('a /?#', 'invalid');
        step('a /?#', 'next', 'invalid');
        step('missing', 'next');
        f.list.context.set({ ...context, selectable: false });
        step('a /?#', 'next', 'activation');
        assert.equal(f.ranges.length, 2);
        assert.deepEqual([f.selection, f.single], [[], []]);
        step('a /?#', 'next', 'row');
        assert.deepEqual(focused.at(-1), { kind: 'row', key: 'b' });
        assert.deepEqual(f.ranges.at(-1).keys, ['a /?#', 'b']);
        f.list.selectedKeys.set(undefined);
        step('a /?#', 'next', 'row');
        assert.equal(f.ranges.length, 3);
    } finally {
        f.close();
    }
});

test('list body model owns only immutable localized display values and effective interaction capabilities', () => {
    const f = fixture();
    try {
        f.list.selectedKeys.set(['outside', 'a /?#']);
        f.list.setSelected('a /?#', true);
        const model = f.list.bodyContext();
        assert.equal(model.id, context.id);
        assert.equal(model.multiple, true);
        assert.equal(model.selectable, true);
        assert.equal(model.blocked, false);
        assert.deepEqual(model.columns, [{ id: 'value', label: 'Value' }]);
        assert.deepEqual(
            model.rows.map((r) => r.key),
            ['a /?#', 'b'],
        );
        assert.deepEqual(model.rows[0].cells, [{ id: 'value', text: '18446744073709551615' }]);
        assert.equal(model.rows[0].selected, true);
        assert.equal(model.rows[0].anchor, true);
        assert.notEqual(model.rows[0].includeLabel, model.rows[1].includeLabel);
        for (const value of [
            model,
            model.columns,
            model.columns[0],
            model.rows,
            model.rows[0],
            model.rows[0].cells,
            model.rows[0].cells[0],
        ])
            assert(Object.isFrozen(value));
        f.list.context.set({
            ...context,
            rows: [{ ...context.rows[0], displayValues: { value: '' } }],
        });
        assert.equal(f.list.bodyContext().rows[0].cells[0].text, '');
        f.list.busy.set(true);
        assert.equal(f.list.bodyContext().blocked, true);
        f.list.selectedKeys.set(undefined);
        assert.equal(f.list.bodyContext().multiple, false);
        assert.equal(f.list.bodyContext().rows[0].selected, false);
        assert.equal(f.list.bodyContext().rows[0].anchor, false);
        assert.deepEqual([f.single, f.selection, f.ranges], [[], [], []]);
    } finally {
        f.close();
    }
});
