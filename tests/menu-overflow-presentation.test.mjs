/** SPDX-License-Identifier: Apache-2.0 */
import assert from 'node:assert/strict';
import test from 'node:test';
import { Injector, reflectComponentType } from '@angular/core';
import {
    AurMenuOverflowPresentation,
    AurMenuPresentation,
    ThemeRegistry,
    ThemeResolver,
    ThemeService,
    provideThemeRuntime,
} from '../out-tsc/tests/projects/ui-runtime/src/public-api.js';
import { MenuOverflowGate } from '../out-tsc/tests/projects/ui-runtime/src/menu/menu-overflow-gate.js';
import { DEFAULT_THEME } from '../out-tsc/tests/tests/fixtures/theme-components.js';
import {
    OverflowProbe,
    NonProjectingOverflowProbe,
} from '../out-tsc/tests/tests/fixtures/menu-overflow-presentations.js';

const sparse = { id: 'sparse', cssClass: 'theme-sparse' };
const external = { id: 'external', cssClass: 'theme-external' };
test('overflow is independently resolved, with Default and neutral fallback', () => {
    const injector = Injector.create({
        providers: provideThemeRuntime([
            { ...DEFAULT_THEME, components: { menuOverflow: OverflowProbe } },
            { ...external, components: { menuOverflow: AurMenuOverflowPresentation } },
            sparse,
        ]),
    });
    const legacy = Injector.create({ providers: provideThemeRuntime([DEFAULT_THEME, sparse]) });
    try {
        const resolver = injector.get(ThemeResolver);
        const service = injector.get(ThemeService);
        assert.equal(resolver.resolveComponent('menuOverflow'), OverflowProbe);
        const menu = resolver.resolveComponent('menu');
        service.activate('external');
        assert.equal(resolver.resolveComponent('menuOverflow'), AurMenuOverflowPresentation);
        assert.equal(resolver.resolveComponent('menu'), menu);
        service.activate('sparse');
        assert.equal(resolver.resolveComponent('menuOverflow'), OverflowProbe);
        assert.equal(
            legacy.get(ThemeResolver).resolveComponent('menuOverflow'),
            AurMenuOverflowPresentation,
        );
        assert.deepEqual(reflectComponentType(AurMenuOverflowPresentation).ngContentSelectors, [
            '*',
        ]);
    } finally {
        injector.destroy();
        legacy.destroy();
    }
});
test('overflow registration rejects non-projecting, malformed or inherited contracts', () => {
    const components = { menuOverflow: OverflowProbe };
    const registry = new ThemeRegistry([DEFAULT_THEME, { ...external, components }]);
    components.menuOverflow = AurMenuOverflowPresentation;
    assert.equal(registry.require('external').components.menuOverflow, OverflowProbe);
    for (const value of [undefined, null, {}, AurMenuPresentation, NonProjectingOverflowProbe]) {
        assert.throws(
            () =>
                new ThemeRegistry([
                    DEFAULT_THEME,
                    { ...external, components: { menuOverflow: value } },
                ]),
            /Invalid menu overflow presentation contract/,
        );
    }
    for (const invalid of [
        Object.create({ menuOverflow: OverflowProbe }),
        Object.defineProperty({}, 'menuOverflow', { value: OverflowProbe }),
    ]) {
        assert.throws(
            () => new ThemeRegistry([DEFAULT_THEME, { ...external, components: invalid }]),
            /Invalid menu overflow presentation contract/,
        );
    }
});
test('overflow requests use current state, retire absent or replaced mounts and never toggle implicitly', () => {
    let state = { open: false, count: 2, label: 'More', closeLabel: 'Close' };
    let implementation = {};
    const events = [];
    const gate = new MenuOverflowGate(
        (open) => {
            events.push(open);
            state = { ...state, open };
        },
        () => gate.update(state, implementation),
    );
    const original = gate.update(state, implementation);
    assert(Object.isFrozen(original.context));
    assert.equal(original.context.request(true), true);
    assert.equal(original.context.request(true), true);
    assert.deepEqual(events, [true]);
    state = { ...state, label: 'Más', count: 1 };
    assert.equal(original.context.request(false), true);
    assert.deepEqual(events, [true, false]);
    implementation = {};
    assert.equal(original.context.request(true), false);
    const replacement = gate.update(state, implementation);
    assert.equal(replacement.context.request('true'), false);
    state = { ...state, count: 0 };
    assert.equal(replacement.context.request(true), false);
    state = { ...state, count: 1 };
    const returned = gate.update(state, implementation);
    assert.notEqual(returned.mount, replacement.mount);
    assert.equal(replacement.context.request(true), false);
    gate.destroy();
    assert.equal(returned.context.request(true), false);
    assert.deepEqual(events, [true, false]);
});
