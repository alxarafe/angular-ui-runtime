/** SPDX-License-Identifier: Apache-2.0 */
import assert from 'node:assert/strict';
import test from 'node:test';
import { Injector, runInInjectionContext, signal } from '@angular/core';
import {
    AurListPaginationPresentation,
    ListGrid,
    ThemeRegistry,
    ThemeResolver,
    ThemeService,
    provideAurI18n,
    provideThemeRuntime,
    THEME_ARTIFACTS,
    EDITOR_KEYS,
} from '../out-tsc/tests/projects/ui-runtime/src/public-api.js';
import { ListPaginationGate } from '../out-tsc/tests/projects/ui-runtime/src/grid/list-pagination-gate.js';
import { DEFAULT_THEME, FieldProbe } from '../out-tsc/tests/tests/fixtures/theme-components.js';
import {
    PaginationProbe,
    ProjectingPaginationProbe,
    IncompletePaginationProbe,
} from '../out-tsc/tests/tests/fixtures/list-pagination-presentations.js';

const external = { id: 'external', cssClass: 'theme-external' };
const css = { id: 'css-only', cssClass: 'theme-css-only' };
test('pagination resolves independently through active, Default and neutral', () => {
    const injector = Injector.create({
        providers: provideThemeRuntime([
            { ...DEFAULT_THEME, components: { listPagination: PaginationProbe } },
            { ...external, components: { listPagination: AurListPaginationPresentation } },
            css,
        ]),
    });
    const neutral = Injector.create({ providers: provideThemeRuntime([DEFAULT_THEME, css]) });
    try {
        const resolver = injector.get(ThemeResolver),
            service = injector.get(ThemeService);
        const frame = resolver.resolveComponent('listGrid');
        const query = resolver.resolveComponent('listQuery');
        assert.equal(resolver.resolveComponent('listPagination'), PaginationProbe);
        service.activate('external');
        assert.equal(resolver.resolveComponent('listPagination'), AurListPaginationPresentation);
        assert.equal(resolver.resolveComponent('listGrid'), frame);
        assert.equal(resolver.resolveComponent('listQuery'), query);
        service.activate('css-only');
        assert.equal(resolver.resolveComponent('listPagination'), PaginationProbe);
        assert.equal(
            neutral.get(ThemeResolver).resolveComponent('listPagination'),
            AurListPaginationPresentation,
        );
        assert.equal(THEME_ARTIFACTS.length, 14);
        assert.equal(EDITOR_KEYS.length, 13);
    } finally {
        injector.destroy();
        neutral.destroy();
    }
});
test('pagination registration freezes and validates a non-projecting focus contract', () => {
    const components = { listPagination: PaginationProbe };
    const registry = new ThemeRegistry([DEFAULT_THEME, { ...external, components }]);
    components.listPagination = AurListPaginationPresentation;
    assert.equal(registry.require('external').components.listPagination, PaginationProbe);
    assert(Object.isFrozen(registry.require('external').components));
    for (const value of [
        undefined,
        null,
        {},
        FieldProbe,
        ProjectingPaginationProbe,
        IncompletePaginationProbe,
    ]) {
        assert.throws(
            () =>
                new ThemeRegistry([
                    DEFAULT_THEME,
                    { ...external, components: { listPagination: value } },
                ]),
            /Invalid list pagination presentation contract/,
        );
    }
    for (const components of [
        Object.create({ listPagination: PaginationProbe }),
        Object.defineProperty({}, 'listPagination', { value: PaginationProbe }),
        Object.defineProperty({}, 'listPagination', {
            enumerable: true,
            get() {
                throw new Error('getter invoked');
            },
        }),
    ]) {
        assert.throws(
            () => new ThemeRegistry([DEFAULT_THEME, { ...external, components }]),
            /Invalid list pagination presentation contract/,
        );
    }
});
const initial = {
    id: 'list',
    pageKey: '[0,2,4,true,true]',
    label: 'Pagination',
    summary: 'Page one',
    previousLabel: 'Previous',
    nextLabel: 'Next',
    previousEnabled: false,
    nextEnabled: true,
};
function probe() {
    let state = initial,
        implementation = PaginationProbe;
    const events = [];
    const gate = new ListPaginationGate(
        (direction) => events.push(direction),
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
test('pagination admission rejects invalid directions and stale page snapshots, not caption changes', () => {
    const p = probe(),
        first = p.update();
    assert(Object.isFrozen(first.context));
    assert.equal(Object.hasOwn(first.context, 'pageKey'), false);
    for (const direction of ['previous', 'other', null, 0, undefined]) {
        assert.equal(first.context.request(direction), false);
    }
    p.set({ ...initial, label: 'New caption', summary: 'New summary', nextLabel: 'Continue' });
    const refreshed = p.update();
    assert.equal(refreshed.mount, first.mount);
    assert.equal(refreshed.context.summary, 'New summary');
    assert.equal(first.context.request('next'), true);
    p.set({ ...initial, pageKey: '[2,2,4,true,true]', previousEnabled: true, nextEnabled: false });
    assert.equal(refreshed.context.request('next'), false);
    const second = p.update();
    assert.equal(second.mount, first.mount);
    assert.equal(second.context.request('previous'), true);
    assert.equal(second.context.request('next'), false);
    p.set({ ...initial, id: 'other' });
    assert.equal(second.context.request('previous'), false);
    assert.notEqual(p.update().binding, first.binding);
    assert.deepEqual(p.events, ['next', 'previous']);
});
test('pagination admission retires callbacks on effective locks, theme replacement, removal and destruction', () => {
    const p = probe(),
        first = p.update();
    p.set({ ...initial, nextEnabled: false });
    assert.equal(first.context.request('next'), false);
    const blocked = p.update();
    assert.equal(blocked.mount, first.mount);
    p.set(initial);
    const unlocked = p.update();
    assert.equal(first.context.request('next'), false);
    assert.equal(blocked.context.request('next'), false);
    p.theme(AurListPaginationPresentation);
    assert.equal(unlocked.context.request('next'), false);
    const replaced = p.update();
    assert.equal(replaced.binding, unlocked.binding);
    assert.notEqual(replaced.mount, unlocked.mount);
    p.set(undefined);
    assert.equal(replaced.context.request('next'), false);
    p.set(initial);
    const reopened = p.update();
    assert.equal(replaced.context.request('next'), false);
    assert.equal(reopened.context.request('next'), true);
    p.gate.destroy();
    assert.equal(reopened.context.request('next'), false);
    assert.equal(p.update(), undefined);
    assert.deepEqual(p.events, ['next']);
});
test('ListGrid derives localized effective chrome and owns safe controlled page events', () => {
    const injector = Injector.create({
        providers: [provideAurI18n(), provideThemeRuntime([DEFAULT_THEME])],
    });
    try {
        const list = runInInjectionContext(injector, () => new ListGrid());
        list.context = signal({
            id: 'list',
            label: 'List',
            columns: [{ id: 'a', field: 'a', label: 'A' }],
            rows: [],
        });
        const initialPage = { offset: 0, pageSize: 2, previous: true, next: true };
        list.paging = signal(initialPage);
        list.busy = signal(false);
        const pages = [];
        list.pageChange.subscribe((event) => pages.push(event));
        const gate = new ListPaginationGate(
            (direction) => list.requestPage(direction),
            () => update(),
        );
        const update = () => gate.update(list.paginationPresentationState(), PaginationProbe);
        const first = update();
        assert.equal(first.context.previousEnabled, false);
        assert.equal(first.context.nextEnabled, true);
        assert.equal(typeof first.context.summary, 'string');
        assert.equal(first.context.request('next'), true);
        assert.deepEqual(pages, [{ direction: 'next', offset: 2, pageSize: 2 }]);
        assert.equal(list.paging(), initialPage);
        list.paging.set({ ...initialPage, offset: 2, total: 4 });
        assert.equal(first.context.request('next'), false);
        const last = update();
        assert.equal(last.context.nextEnabled, false);
        assert.equal(last.context.request('previous'), true);
        assert.deepEqual(pages.at(-1), { direction: 'previous', offset: 0, pageSize: 2 });
        list.paging.set({ ...initialPage, offset: Number.MAX_SAFE_INTEGER });
        assert.equal(update().context.nextEnabled, false);
        list.paging.set(initialPage);
        const ready = update();
        list.busy.set(true);
        assert.equal(ready.context.request('next'), false);
        assert.equal(update().context.nextEnabled, false);
        list.paging.set(undefined);
        assert.equal(update(), undefined);
        assert.equal(pages.length, 2);
        assert(pages.every(Object.isFrozen));
        gate.destroy();
    } finally {
        injector.destroy();
    }
});
