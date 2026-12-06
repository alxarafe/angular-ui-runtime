/** SPDX-License-Identifier: Apache-2.0 */
import assert from 'node:assert/strict';
import test from 'node:test';
import { Injector } from '@angular/core';
import {
    AurFormTabsPresentation,
    ThemeRegistry,
    ThemeResolver,
    ThemeService,
    provideThemeRuntime,
} from '../out-tsc/tests/projects/ui-runtime/src/public-api.js';
import { FormTabsGate } from '../out-tsc/tests/projects/ui-runtime/src/form/form-tabs-gate.js';
import { nextFormTab } from '../out-tsc/tests/projects/ui-runtime/src/form/form-tabs-presentation.js';
import { DEFAULT_THEME } from '../out-tsc/tests/tests/fixtures/theme-components.js';
import {
    TabsProbe,
    NonProjectingTabsProbe,
} from '../out-tsc/tests/tests/fixtures/form-tabs-presentations.js';
import { GroupProbe } from '../out-tsc/tests/tests/fixtures/form-container-presentations.js';
const external = { id: 'external', cssClass: 'theme-external' };
const css = { id: 'css-only', cssClass: 'theme-css-only' };
const tab = (id) => ({ id, label: id, tabId: `tab-${id}`, panelId: `panel-${id}` });

test('form tabs resolve independently through active, Default and neutral', () => {
    const injector = Injector.create({
        providers: provideThemeRuntime([
            { ...DEFAULT_THEME, components: { formTabs: TabsProbe, formGroup: GroupProbe } },
            { ...external, components: { formTabs: AurFormTabsPresentation } },
            css,
        ]),
    });
    const neutral = Injector.create({ providers: provideThemeRuntime([DEFAULT_THEME, css]) });
    try {
        const resolver = injector.get(ThemeResolver),
            service = injector.get(ThemeService);
        assert.equal(resolver.resolveComponent('formTabs'), TabsProbe);
        service.activate('external');
        assert.equal(resolver.resolveComponent('formTabs'), AurFormTabsPresentation);
        assert.equal(resolver.resolveComponent('formGroup'), GroupProbe);
        service.activate('css-only');
        assert.equal(resolver.resolveComponent('formTabs'), TabsProbe);
        assert.equal(
            neutral.get(ThemeResolver).resolveComponent('formTabs'),
            AurFormTabsPresentation,
        );
    } finally {
        injector.destroy();
        neutral.destroy();
    }
});
test('form tab registry rejects malformed ports and snapshots optional entries', () => {
    const components = { formTabs: TabsProbe };
    const registry = new ThemeRegistry([DEFAULT_THEME, { ...external, components }]);
    components.formTabs = AurFormTabsPresentation;
    assert.equal(registry.require('external').components.formTabs, TabsProbe);
    assert(Object.isFrozen(registry.require('external').components));
    for (const components of [
        { formTabs: undefined },
        { formTabs: NonProjectingTabsProbe },
        { formTabs: GroupProbe },
        Object.create({ formTabs: TabsProbe }),
        Object.defineProperty({}, 'formTabs', { value: TabsProbe }),
        Object.defineProperty({}, 'formTabs', {
            enumerable: true,
            get() {
                throw new Error('getter invoked');
            },
        }),
    ])
        assert.throws(
            () => new ThemeRegistry([DEFAULT_THEME, { ...external, components }]),
            /Invalid form tabs presentation contract/,
        );
});
function probe() {
    let state = { id: 'form', label: 'Tabs', tabs: [tab('a'), tab('b')], selectedTab: 'a' };
    let implementation = TabsProbe;
    const emitted = [];
    const gate = new FormTabsGate(
        (id) => emitted.push(id),
        () => gate.update(state, implementation),
    );
    return {
        gate,
        emitted,
        current: () => gate.update(state, implementation),
        change: (next) => {
            state = next;
        },
        swap: () => {
            implementation = AurFormTabsPresentation;
        },
        get state() {
            return state;
        },
    };
}
test('tab requests preserve controlled selection and survive labels and ordering changes', () => {
    const p = probe(),
        first = p.current();
    assert(Object.isFrozen(first.context.tabs[0]));
    assert(Object.isFrozen(first.context.tabs));
    assert.equal(first.context.request('b'), true);
    assert.equal(p.current().context.selectedTab, 'a');
    p.change({
        ...p.state,
        label: 'Other',
        tabs: [{ ...tab('b'), label: 'B' }, tab('a')],
        selectedTab: 'b',
    });
    assert.equal(p.current().mount, first.mount);
    assert.equal(first.context.request('a'), true);
    assert.equal(first.context.request('unknown'), false);
    assert.deepEqual(p.emitted, ['b', 'a']);
});
test('tab admission refreshes current state and retires removed, replaced and destroyed callbacks', () => {
    const p = probe(),
        first = p.current();
    p.change({ ...p.state, tabs: [tab('a')] });
    assert.equal(first.context.request('b'), false);
    p.change({ ...p.state, tabs: [tab('a'), tab('b')] });
    assert.equal(first.context.request('b'), false);
    const second = p.current();
    assert.equal(second.context.request('b'), true);
    p.swap();
    assert.equal(second.context.request('a'), false);
    const third = p.current();
    assert.equal(third.binding, first.binding);
    p.change({ ...p.state, id: 'other-form' });
    assert.equal(third.context.request('a'), false);
    const fourth = p.current();
    p.change(undefined);
    assert.equal(fourth.context.request('a'), false);
    assert.equal(p.current(), undefined);
    p.change({ id: 'form', label: 'Tabs', tabs: [tab('a')], selectedTab: 'a' });
    const last = p.current();
    p.gate.destroy();
    assert.equal(last.context.request('a'), false);
    assert.equal(p.current(), undefined);
    assert.deepEqual(p.emitted, ['b']);
});
test('neutral keyboard navigation uses the local logical tab order and wraps', () => {
    const tabs = [tab('first'), tab('second'), tab('third')];
    assert.equal(nextFormTab(tabs, 'first', 'ArrowLeft'), 'third');
    assert.equal(nextFormTab(tabs, 'third', 'ArrowRight'), 'first');
    assert.equal(nextFormTab(tabs, 'second', 'Home'), 'first');
    assert.equal(nextFormTab(tabs, 'second', 'End'), 'third');
    assert.equal(nextFormTab(tabs, 'nested', 'ArrowRight'), undefined);
    assert.equal(nextFormTab(tabs, 'first', 'Tab'), undefined);
    assert.equal(nextFormTab([], 'first', 'Home'), undefined);
});
