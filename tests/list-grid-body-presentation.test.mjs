/** SPDX-License-Identifier: Apache-2.0 */
import assert from 'node:assert/strict';
import test from 'node:test';
import { Injector, runInInjectionContext, signal } from '@angular/core';
import {
    AurListGridBodyPresentation,
    ListGrid,
    ThemeRegistry,
    ThemeResolver,
    ThemeService,
    provideAurI18n,
    provideThemeRuntime,
    THEME_ARTIFACTS,
    EDITOR_KEYS,
} from '../out-tsc/tests/projects/ui-runtime/src/public-api.js';
import {
    ListGridBodyGate,
    canFocusBody,
} from '../out-tsc/tests/projects/ui-runtime/src/grid/list-grid-body-gate.js';
import { DEFAULT_THEME, FieldProbe } from '../out-tsc/tests/tests/fixtures/theme-components.js';
import {
    BodyProbe,
    ProjectingBodyProbe,
    IncompleteBodyProbe,
} from '../out-tsc/tests/tests/fixtures/list-grid-body-presentations.js';
const external = { id: 'external', cssClass: 'theme-external' };
const css = { id: 'css-only', cssClass: 'theme-css-only' };
test('list body resolves independently through active, Default and neutral', () => {
    const injector = Injector.create({
        providers: provideThemeRuntime([
            { ...DEFAULT_THEME, components: { listGridBody: BodyProbe } },
            { ...external, components: { listGridBody: AurListGridBodyPresentation } },
            css,
        ]),
    });
    const neutral = Injector.create({ providers: provideThemeRuntime([DEFAULT_THEME, css]) });
    try {
        const resolver = injector.get(ThemeResolver),
            service = injector.get(ThemeService);
        const ports = ['listGrid', 'listQuery', 'listPagination', 'detailGrid'];
        const before = ports.map((key) => resolver.resolveComponent(key));
        assert.equal(resolver.resolveComponent('listGridBody'), BodyProbe);
        service.activate('external');
        assert.equal(resolver.resolveComponent('listGridBody'), AurListGridBodyPresentation);
        assert.deepEqual(
            ports.map((key) => resolver.resolveComponent(key)),
            before,
        );
        service.activate('css-only');
        assert.equal(resolver.resolveComponent('listGridBody'), BodyProbe);
        assert.equal(
            neutral.get(ThemeResolver).resolveComponent('listGridBody'),
            AurListGridBodyPresentation,
        );
        assert.equal(THEME_ARTIFACTS.length, 14);
        assert.equal(EDITOR_KEYS.length, 13);
    } finally {
        injector.destroy();
        neutral.destroy();
    }
});
test('list body registration validates and freezes the independent non-projecting focus contract', () => {
    const components = { listGridBody: BodyProbe };
    const registry = new ThemeRegistry([DEFAULT_THEME, { ...external, components }]);
    components.listGridBody = AurListGridBodyPresentation;
    assert.equal(registry.require('external').components.listGridBody, BodyProbe);
    assert(Object.isFrozen(registry.require('external').components));
    for (const value of [undefined, null, {}, FieldProbe, ProjectingBodyProbe, IncompleteBodyProbe])
        assert.throws(
            () =>
                new ThemeRegistry([
                    DEFAULT_THEME,
                    { ...external, components: { listGridBody: value } },
                ]),
            /Invalid list grid body presentation contract/,
        );
    for (const components of [
        Object.create({ listGridBody: BodyProbe }),
        Object.defineProperty({}, 'listGridBody', { value: BodyProbe }),
        Object.defineProperty({}, 'listGridBody', {
            enumerable: true,
            get() {
                throw new Error('getter invoked');
            },
        }),
    ])
        assert.throws(
            () => new ThemeRegistry([DEFAULT_THEME, { ...external, components }]),
            /Invalid list grid body presentation contract/,
        );
});
const key = 'a /?#',
    other = 'b:[]🚀';
const initial = {
    model: {
        id: 'list',
        label: 'List',
        columns: [],
        rows: [
            { key, selected: false },
            { key: other, selected: true },
        ],
        multiple: true,
        selectable: true,
        blocked: false,
    },
    viewKey: 'view-one',
};
function probe() {
    let state = initial,
        implementation = BodyProbe;
    const events = [];
    const gate = new ListGridBodyGate(
        (intent) => events.push(intent),
        () => update(),
    );
    const update = () => gate.update(state, implementation);
    return {
        gate,
        update,
        events,
        set: (value) => {
            state = value;
        },
        theme: (value) => {
            implementation = value;
        },
    };
}
const select = { kind: 'select', key, selected: true };
const range = { kind: 'range', key: other };
const activate = { kind: 'activate', key };
const step = { kind: 'step', target: { kind: 'selection', key, direction: 'next' } };
test('gate admits only typed visible intentions and exposes current controlled selection', () => {
    const p = probe(),
        first = p.update();
    assert(Object.isFrozen(first.context));
    assert(!Object.hasOwn(first.context, 'viewKey'));
    for (const invalid of [
        null,
        {},
        { kind: 'activate', key: 'missing' },
        { ...select, selected: 1 },
        { ...range, key: 'missing' },
        { kind: 'step', target: null },
        { ...step, target: { ...step.target, direction: 'wrong' } },
        { ...step, target: { ...step.target, kind: 'region' } },
    ])
        assert.equal(first.context.request(invalid), false);
    for (const intent of [select, range, activate, step])
        assert.equal(first.context.request(intent), true);
    assert.deepEqual(p.events, [select, range, activate, step]);
    assert.equal(first.context.selected(key), false);
    p.set({
        ...initial,
        model: {
            ...initial.model,
            rows: initial.model.rows.map((row) => ({ ...row, selected: true })),
        },
    });
    assert.equal(first.context.selected(key), true);
    assert.equal(p.update().mount, first.mount);
    assert.equal(first.context.selected('missing'), false);
});
test('view and capability changes retire old callbacks without remount; replacement and destruction retire the mount', () => {
    const p = probe(),
        first = p.update();
    p.set({ ...initial, viewKey: 'new-page' });
    assert.equal(first.context.request(select), false);
    const second = p.update();
    assert.equal(second.mount, first.mount);
    p.set({ ...initial, model: { ...initial.model, blocked: true } });
    assert.equal(second.context.request(activate), false);
    const blocked = p.update();
    for (const intent of [select, range, activate, step])
        assert.equal(blocked.context.request(intent), false);
    p.set({ ...initial, model: { ...initial.model, multiple: false } });
    const single = p.update();
    assert.equal(single.context.request(select), false);
    assert.equal(single.context.request(step), false);
    assert.equal(single.context.request(activate), true);
    assert.equal(canFocusBody(single.context, { kind: 'selection', key }), false);
    assert.equal(canFocusBody(single.context, { kind: 'activation', key }), true);
    assert.equal(canFocusBody(single.context, { kind: 'region' }), true);
    p.set(initial);
    const restored = p.update();
    assert.equal(single.context.request(activate), false);
    p.theme(AurListGridBodyPresentation);
    assert.equal(restored.context.request(range), false);
    const replaced = p.update();
    assert.notEqual(replaced.mount, restored.mount);
    assert.equal(replaced.binding, restored.binding);
    p.set({ ...initial, model: { ...initial.model, id: 'other' } });
    assert.equal(replaced.context.request(activate), false);
    const rebound = p.update();
    assert.notEqual(rebound.binding, replaced.binding);
    p.gate.destroy();
    assert.equal(rebound.context.request(activate), false);
    assert.equal(p.update(), undefined);
    assert.deepEqual(p.events, [activate]);
});
test('ListGrid view identity changes with page or order, not translations or equivalent row refresh', () => {
    const injector = Injector.create({
        providers: [provideAurI18n(), provideThemeRuntime([DEFAULT_THEME])],
    });
    try {
        const list = runInInjectionContext(injector, () => new ListGrid());
        const original = {
            id: 'list',
            label: 'List',
            columns: [{ id: 'x', label: 'Value', field: 'x' }],
            rows: [
                { key, label: 'A', values: { x: '18446744073709551615' } },
                { key: other, label: 'B', values: { x: '1e-' } },
            ],
            selectable: true,
        };
        list.context = signal(original);
        list.selectedKeys = signal([other]);
        list.paging = signal({ offset: 0, pageSize: 2, next: true, previous: true });
        const first = list.bodyPresentationState();
        assert.equal(first.model.rows[0].cells[0].text, '18446744073709551615');
        assert.equal(first.model.rows[1].cells[0].text, '1e-');
        list.context.set({ ...original, label: 'New caption', rows: [...original.rows] });
        assert.equal(list.bodyPresentationState().viewKey, first.viewKey);
        list.context.set({ ...original, rows: [...original.rows].reverse() });
        assert.notEqual(list.bodyPresentationState().viewKey, first.viewKey);
        list.context.set(original);
        list.paging.set({ ...list.paging(), offset: 2 });
        assert.notEqual(list.bodyPresentationState().viewKey, first.viewKey);
    } finally {
        injector.destroy();
    }
});
