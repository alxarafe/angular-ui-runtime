/** SPDX-License-Identifier: Apache-2.0 */
import assert from 'node:assert/strict';
import test from 'node:test';
import { Injector } from '@angular/core';
import {
    AurFormGroupPresentation,
    AurFormSectionPresentation,
    ThemeRegistry,
    ThemeResolver,
    ThemeService,
    provideThemeRuntime,
} from '../out-tsc/tests/projects/ui-runtime/src/public-api.js';
import { FormSectionGate } from '../out-tsc/tests/projects/ui-runtime/src/form/form-section-gate.js';
import { DEFAULT_THEME } from '../out-tsc/tests/tests/fixtures/theme-components.js';
import {
    GroupProbe,
    SectionProbe,
    NonProjectingGroupProbe,
    NonProjectingSectionProbe,
} from '../out-tsc/tests/tests/fixtures/form-container-presentations.js';
const external = { id: 'external', cssClass: 'theme-external' };
const css = { id: 'css-only', cssClass: 'theme-css-only' };

test('form groups and sections resolve independently through active, Default and neutral', () => {
    const injector = Injector.create({
        providers: provideThemeRuntime([
            { ...DEFAULT_THEME, components: { formGroup: GroupProbe, formSection: SectionProbe } },
            { ...external, components: { formGroup: AurFormGroupPresentation } },
            css,
        ]),
    });
    const neutral = Injector.create({ providers: provideThemeRuntime([DEFAULT_THEME, css]) });
    try {
        const resolver = injector.get(ThemeResolver),
            service = injector.get(ThemeService);
        assert.equal(resolver.resolveComponent('formGroup'), GroupProbe);
        assert.equal(resolver.resolveComponent('formSection'), SectionProbe);
        service.activate('external');
        assert.equal(resolver.resolveComponent('formGroup'), AurFormGroupPresentation);
        assert.equal(resolver.resolveComponent('formSection'), SectionProbe);
        service.activate('css-only');
        assert.equal(resolver.resolveComponent('formGroup'), GroupProbe);
        assert.equal(
            neutral.get(ThemeResolver).resolveComponent('formGroup'),
            AurFormGroupPresentation,
        );
        assert.equal(
            neutral.get(ThemeResolver).resolveComponent('formSection'),
            AurFormSectionPresentation,
        );
    } finally {
        injector.destroy();
        neutral.destroy();
    }
});
test('form container registry freezes ports and rejects malformed projection and focus contracts', () => {
    const components = { formGroup: GroupProbe, formSection: SectionProbe };
    const registry = new ThemeRegistry([DEFAULT_THEME, { ...external, components }]);
    components.formGroup = AurFormGroupPresentation;
    assert.equal(registry.require('external').components.formGroup, GroupProbe);
    assert(Object.isFrozen(registry.require('external').components));
    for (const components of [
        { formGroup: undefined },
        { formGroup: NonProjectingGroupProbe },
        { formSection: GroupProbe },
        { formSection: NonProjectingSectionProbe },
        Object.create({ formGroup: GroupProbe }),
        Object.defineProperty({}, 'formSection', { value: SectionProbe }),
        Object.defineProperty({}, 'formGroup', {
            enumerable: true,
            get() {
                throw new Error('getter invoked');
            },
        }),
    ])
        assert.throws(
            () => new ThemeRegistry([DEFAULT_THEME, { ...external, components }]),
            /Invalid form container presentation contract/,
        );
});
function probe() {
    let state = {
        id: 'section',
        label: 'Section',
        headingId: 'heading',
        contentId: 'content',
        collapsible: true,
        collapsed: false,
        active: true,
    };
    let implementation = SectionProbe;
    const emitted = [];
    const gate = new FormSectionGate(
        (collapsed) => {
            emitted.push(collapsed);
            state = { ...state, collapsed };
        },
        () => update(),
    );
    const update = () => gate.update(state, implementation);
    return {
        gate,
        emitted,
        update,
        set: (next) => {
            state = next && { ...state, ...next };
        },
        theme: (next) => {
            implementation = next;
        },
    };
}
test('section requests express desired state and retain context lifetime on label and state changes', () => {
    const h = probe(),
        old = h.update();
    assert(Object.isFrozen(old.context));
    assert.equal(Object.hasOwn(old.context, 'active'), false);
    assert.equal(old.context.request(true), true);
    assert.equal(old.context.request(true), true);
    assert.equal(old.context.request('false'), false);
    h.set({ label: 'Translated' });
    assert.equal(h.update().mount, old.mount);
    assert.equal(old.context.request(false), true);
    assert.deepEqual(h.emitted, [true, false]);
});
test('section refresh rejects hidden and noncollapsible callbacks without reviving retired admissions', () => {
    const h = probe(),
        old = h.update();
    h.set({ active: false });
    assert.equal(old.context.request(true), false);
    h.set({ active: true });
    assert.equal(old.context.request(true), false);
    const fresh = h.update();
    h.set({ collapsible: false });
    assert.equal(fresh.context.request(true), false);
    h.set({ collapsible: true });
    assert.equal(fresh.context.request(true), false);
    assert.equal(h.update().context.request(true), true);
    assert.deepEqual(h.emitted, [true]);
});
test('section scope removal, implementation replacement and destruction retire requests', () => {
    const h = probe(),
        old = h.update();
    h.theme(AurFormSectionPresentation);
    assert.equal(old.context.request(true), false);
    const themed = h.update();
    assert.equal(themed.binding, old.binding);
    assert.notEqual(themed.mount, old.mount);
    h.set({ id: 'other' });
    assert.equal(themed.context.request(true), false);
    const moved = h.update();
    assert.notEqual(moved.binding, old.binding);
    h.set(undefined);
    assert.equal(moved.context.request(true), false);
    assert.equal(h.update(), undefined);
    h.set({
        id: 'other',
        label: 'Other',
        headingId: 'h',
        contentId: 'c',
        active: true,
        collapsible: true,
        collapsed: false,
    });
    assert.equal(moved.context.request(true), false);
    const live = h.update();
    h.gate.destroy();
    assert.equal(live.context.request(true), false);
    assert.equal(h.update(), undefined);
    assert.deepEqual(h.emitted, []);
});
