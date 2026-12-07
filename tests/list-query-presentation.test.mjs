/** SPDX-License-Identifier: Apache-2.0 */
import assert from 'node:assert/strict';
import test from 'node:test';
import { Injector } from '@angular/core';
import {
    AurListQueryPresentation,
    ThemeRegistry,
    ThemeResolver,
    ThemeService,
    provideThemeRuntime,
    THEME_ARTIFACTS,
    EDITOR_KEYS,
} from '../out-tsc/tests/projects/ui-runtime/src/public-api.js';
import { ListQueryGate } from '../out-tsc/tests/projects/ui-runtime/src/grid/list-query-gate.js';
import { DEFAULT_THEME, FieldProbe } from '../out-tsc/tests/tests/fixtures/theme-components.js';
import {
    QueryProbe,
    NonProjectingQueryProbe,
} from '../out-tsc/tests/tests/fixtures/list-query-presentations.js';

const external = { id: 'external', cssClass: 'theme-external' };
const css = { id: 'css-only', cssClass: 'theme-css-only' };
test('list query resolves independently through active, Default and neutral', () => {
    const injector = Injector.create({
        providers: provideThemeRuntime([
            { ...DEFAULT_THEME, components: { listQuery: QueryProbe } },
            { ...external, components: { listQuery: AurListQueryPresentation } },
            css,
        ]),
    });
    const neutral = Injector.create({ providers: provideThemeRuntime([DEFAULT_THEME, css]) });
    try {
        const resolver = injector.get(ThemeResolver),
            service = injector.get(ThemeService);
        const frame = resolver.resolveComponent('listGrid');
        assert.equal(resolver.resolveComponent('listQuery'), QueryProbe);
        service.activate('external');
        assert.equal(resolver.resolveComponent('listQuery'), AurListQueryPresentation);
        assert.equal(resolver.resolveComponent('listGrid'), frame);
        service.activate('css-only');
        assert.equal(resolver.resolveComponent('listQuery'), QueryProbe);
        assert.equal(
            neutral.get(ThemeResolver).resolveComponent('listQuery'),
            AurListQueryPresentation,
        );
        assert.equal(THEME_ARTIFACTS.length, 14);
        assert.equal(EDITOR_KEYS.length, 13);
    } finally {
        injector.destroy();
        neutral.destroy();
    }
});
test('list query registration requires a compiled single catch-all projection and focus methods', () => {
    const components = { listQuery: QueryProbe };
    const registry = new ThemeRegistry([DEFAULT_THEME, { ...external, components }]);
    components.listQuery = AurListQueryPresentation;
    assert.equal(registry.require('external').components.listQuery, QueryProbe);
    assert(Object.isFrozen(registry.require('external').components));
    for (const value of [undefined, null, {}, FieldProbe, NonProjectingQueryProbe]) {
        assert.throws(
            () =>
                new ThemeRegistry([
                    DEFAULT_THEME,
                    { ...external, components: { listQuery: value } },
                ]),
            /Invalid list query presentation contract/,
        );
    }
    for (const components of [
        Object.create({ listQuery: QueryProbe }),
        Object.defineProperty({}, 'listQuery', { value: QueryProbe }),
        Object.defineProperty({}, 'listQuery', {
            enumerable: true,
            get() {
                throw new Error('getter invoked');
            },
        }),
    ]) {
        assert.throws(
            () => new ThemeRegistry([DEFAULT_THEME, { ...external, components }]),
            /Invalid list query presentation contract/,
        );
    }
});
const initial = {
    id: 'list',
    shape: 'search-sort',
    label: 'Query',
    applyLabel: 'Apply',
    enabled: true,
};
function probe() {
    let state = initial,
        implementation = QueryProbe,
        count = 0;
    const gate = new ListQueryGate(
        () => count++,
        () => update(),
    );
    const update = () => gate.update(state, implementation);
    return {
        gate,
        update,
        count: () => count,
        set: (value) => {
            state = value;
        },
        theme: (value) => {
            implementation = value;
        },
    };
}
test('query requests survive captions and equivalent refresh, but not changed input shape or list identity', () => {
    const p = probe(),
        first = p.update();
    assert(Object.isFrozen(first.context));
    assert.equal(p.count(), 0);
    p.set({ ...initial, label: 'New caption', applyLabel: '' });
    const refreshed = p.update();
    assert.equal(refreshed.mount, first.mount);
    assert.equal(refreshed.context.applyLabel, '');
    assert.equal(first.context.request(), true);
    assert.equal(p.count(), 1);
    p.set({ ...initial, shape: 'another-shape' });
    // Refresh on request must reject before the render loop runs.
    assert.equal(first.context.request(), false);
    const changed = p.update();
    assert.equal(changed.mount, first.mount);
    assert.equal(changed.context.request(), true);
    p.set({ ...initial, id: 'other' });
    assert.equal(changed.context.request(), false);
    assert.notEqual(p.update().binding, first.binding);
    assert.equal(p.count(), 2);
});
test('query requests reject locks, observed removal, retired implementations and destroyed owners', () => {
    const p = probe(),
        first = p.update();
    p.set({ ...initial, enabled: false });
    assert.equal(first.context.request(), false);
    const blocked = p.update();
    assert.equal(blocked.mount, first.mount);
    assert.equal(blocked.context.request(), false);
    p.set(initial);
    const unlocked = p.update();
    assert.equal(first.context.request(), false);
    assert.equal(blocked.context.request(), false);
    p.theme(AurListQueryPresentation);
    assert.equal(unlocked.context.request(), false);
    const replaced = p.update();
    assert.equal(replaced.binding, unlocked.binding);
    assert.notEqual(replaced.mount, unlocked.mount);
    p.set(undefined);
    assert.equal(replaced.context.request(), false);
    p.set(initial);
    const reopened = p.update();
    assert.equal(replaced.context.request(), false);
    assert.equal(reopened.context.request(), true);
    p.gate.destroy();
    assert.equal(reopened.context.request(), false);
    assert.equal(p.update(), undefined);
    assert.equal(p.count(), 1);
});
