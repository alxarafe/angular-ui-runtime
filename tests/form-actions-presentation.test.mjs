/** SPDX-License-Identifier: Apache-2.0 */
import assert from 'node:assert/strict';
import test from 'node:test';
import { ElementRef, Injector, runInInjectionContext, signal } from '@angular/core';
import {
    AurFormActionsPresentation,
    ThemeRegistry,
    ThemeResolver,
    ThemeService,
    provideThemeRuntime,
    THEME_ARTIFACTS,
    EDITOR_KEYS,
    DocumentSession,
    createDocumentState,
    bindDocumentEditor,
    FormComposition,
    provideAurI18n,
} from '../out-tsc/tests/projects/ui-runtime/src/public-api.js';
import { FormActionsGate } from '../out-tsc/tests/projects/ui-runtime/src/form/form-actions-gate.js';
import { DEFAULT_THEME, FieldProbe } from '../out-tsc/tests/tests/fixtures/theme-components.js';
import {
    ActionsProbe,
    ProjectingActionsProbe,
} from '../out-tsc/tests/tests/fixtures/form-actions-presentations.js';

const external = { id: 'external', cssClass: 'theme-external' };
const css = { id: 'css-only', cssClass: 'theme-css-only' };
test('form actions resolve independently through active, Default and neutral', () => {
    const injector = Injector.create({
        providers: provideThemeRuntime([
            { ...DEFAULT_THEME, components: { formActions: ActionsProbe } },
            { ...external, components: { formActions: AurFormActionsPresentation } },
            css,
        ]),
    });
    const neutral = Injector.create({ providers: provideThemeRuntime([DEFAULT_THEME, css]) });
    try {
        const resolver = injector.get(ThemeResolver),
            service = injector.get(ThemeService);
        const form = resolver.resolveComponent('form');
        assert.equal(resolver.resolveComponent('formActions'), ActionsProbe);
        service.activate('external');
        assert.equal(resolver.resolveComponent('formActions'), AurFormActionsPresentation);
        assert.equal(resolver.resolveComponent('form'), form);
        service.activate('css-only');
        assert.equal(resolver.resolveComponent('formActions'), ActionsProbe);
        assert.equal(
            neutral.get(ThemeResolver).resolveComponent('formActions'),
            AurFormActionsPresentation,
        );
        assert.equal(THEME_ARTIFACTS.length, 15);
        assert.equal(EDITOR_KEYS.length, 13);
    } finally {
        injector.destroy();
        neutral.destroy();
    }
});
test('form actions registration validates and freezes an independent non-projecting port', () => {
    const components = { formActions: ActionsProbe };
    const registry = new ThemeRegistry([DEFAULT_THEME, { ...external, components }]);
    components.formActions = AurFormActionsPresentation;
    assert.equal(registry.require('external').components.formActions, ActionsProbe);
    assert(Object.isFrozen(registry.require('external').components));
    for (const value of [undefined, null, {}, FieldProbe, ProjectingActionsProbe]) {
        assert.throws(
            () =>
                new ThemeRegistry([
                    DEFAULT_THEME,
                    { ...external, components: { formActions: value } },
                ]),
            /Invalid form actions presentation contract/,
        );
    }
    for (const components of [
        Object.create({ formActions: ActionsProbe }),
        Object.defineProperty({}, 'formActions', { value: ActionsProbe }),
        Object.defineProperty({}, 'formActions', {
            enumerable: true,
            get() {
                throw new Error('getter invoked');
            },
        }),
    ]) {
        assert.throws(
            () => new ThemeRegistry([DEFAULT_THEME, { ...external, components }]),
            /Invalid form actions presentation contract/,
        );
    }
});
const action = (id, enabled = true, label = id) => ({ id, label, enabled });

test('automatic fields admit only the current visible parent binding', () => {
    const path = (name) => [{ kind: 'property', name }];
    const entry = { id: 'value', path: path('value'), artifact: 'field.STRING' };
    const fallback = { ...entry, id: 'fallback', path: path('fallback') };
    const definition = { id: 'record', label: 'Record', fields: [entry, fallback] };
    const context = { id: 'record-value', label: 'Value', value: 'original' };
    const additional = { ...context, id: 'record-fallback' };
    const layout = {
        actions: [],
        tabs: [
            {
                id: 'active',
                actions: [],
                sections: [
                    {
                        id: 'section',
                        collapsible: true,
                        initiallyCollapsed: false,
                        actions: [],
                        groups: [{ id: 'group', fields: [entry.path] }],
                    },
                ],
            },
            { id: 'other', actions: [], sections: [] },
        ],
    };
    const injector = Injector.create({
        providers: [
            provideAurI18n(),
            { provide: ElementRef, useValue: { nativeElement: {} } },
            { provide: ThemeService, useValue: { current: () => ({ cssClass: 'default' }) } },
        ],
    });
    try {
        const form = runInInjectionContext(injector, () => new FormComposition());
        form.definition = signal(definition);
        form.contexts = signal({ value: context, fallback: additional });
        form.slotTemplates = () => new Map();
        form.layout = signal(layout);
        form.readOnly = signal(false);
        form.viewState = signal({ selectedTab: 'active' });
        const placed = form.composition().tabs[0].sections[0].groups[0].fields[0];
        const unplaced = form.composition().unplaced[0];
        const admit = form.fieldOwnerAdmission;
        assert(admit(placed, context));
        assert(admit(unplaced, additional));
        assert(!admit({ ...placed }, context));
        form.readOnly.set(true);
        assert(!admit(placed, context));
        assert(!admit(unplaced, additional));
        form.readOnly.set(false);
        form.viewState.set({ selectedTab: 'other' });
        assert(!admit(placed, context));
        assert(admit(unplaced, additional));
        form.viewState.set({
            selectedTab: 'active',
            sections: [{ tabId: 'active', sectionId: 'section', collapsed: true }],
        });
        assert(!admit(placed, context));
        form.viewState.set({ selectedTab: 'active' });
        const updated = { ...context, disabled: true };
        form.contexts.set({ value: updated, fallback: additional });
        assert(!admit(placed, context));
        form.contexts.set({ value: context, fallback: additional });
        assert(admit(placed, context));
        form.layout.set(undefined);
        assert(!admit(placed, context));
        const relocated = form.composition().unplaced[0];
        assert(admit(relocated, context));
        form.definition.set({ ...definition, fields: [{ ...entry, excluded: true }, fallback] });
        assert(!admit(relocated, context));
        assert(admit(form.composition().unplaced[0], additional));
    } finally {
        injector.destroy();
    }
});

test('action-only form root, tab and section reject callbacks from a replaced document', () => {
    const definition = {
        id: 'record',
        label: 'Record',
        fields: [],
        actions: [action('root'), action('tab'), action('section')],
    };
    const options = {
        definition,
        fields: {},
        collections: {},
        plan: { kind: 'object', properties: {} },
    };
    const newSession = () =>
        new DocumentSession(createDocumentState({ kind: 'object', properties: {} }));
    const session = newSession();
    const injector = Injector.create({
        providers: [
            provideAurI18n(),
            { provide: ElementRef, useValue: { nativeElement: {} } },
            { provide: ThemeService, useValue: { current: () => ({ cssClass: 'default' }) } },
        ],
    });
    try {
        const form = runInInjectionContext(injector, () => new FormComposition());
        form.definition = signal(definition);
        form.contexts = signal({});
        form.slotTemplates = () => new Map();
        form.layout = signal({
            actions: [{ id: 'root' }],
            tabs: [
                {
                    id: 'tab',
                    actions: [{ id: 'tab' }],
                    sections: [
                        {
                            id: 'section',
                            collapsible: false,
                            initiallyCollapsed: false,
                            groups: [],
                            actions: [{ id: 'section' }],
                        },
                    ],
                },
            ],
        });
        form.editingIdentity = signal(bindDocumentEditor(session, options).editingIdentity);
        const emitted = [];
        const implementation = {};
        const scopes = [['root'], ['tab', 'tab'], ['section', 'tab', 'section']];
        const hosts = scopes.map((scope) => {
            const gate = new FormActionsGate(
                (id) => emitted.push(id),
                () => update(),
            );
            const update = () => gate.update(form.actionSource(scope), implementation);
            return { update, initial: update().context };
        });
        hosts.forEach(({ initial }, i) => {
            assert.equal(initial.request(scopes[i][0]), true);
            assert.equal('bindingIdentities' in initial, false);
        });
        const submission = session.submit(options.plan).submission;
        assert(submission);
        assert(session.resolve(submission, { kind: 'accepted', document: submission.document }));
        // Retirement must be effective even before the next projection.
        hosts.forEach(({ initial }, i) => assert.equal(initial.request(scopes[i][0]), false));
        form.editingIdentity.set(bindDocumentEditor(session, options).editingIdentity);
        const reset = hosts.map(({ update }) => update().context);
        form.editingIdentity.set(bindDocumentEditor(newSession(), options).editingIdentity);
        reset.forEach((previous, i) => assert.equal(previous.request(scopes[i][0]), false));
        hosts.forEach(({ update }, i) =>
            assert.equal(update().context.request(scopes[i][0]), true),
        );
        assert.deepEqual(emitted, ['root', 'tab', 'section', 'root', 'tab', 'section']);
    } finally {
        injector.destroy();
    }
});

function probe() {
    let state = {
        id: 'root',
        label: 'Actions',
        active: true,
        actions: [action('save'), action('other')],
    };
    let implementation = ActionsProbe;
    const emitted = [];
    const gate = new FormActionsGate(
        (id) => emitted.push(id),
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
test('form actions project immutable ordered effective actions and keep label/reorder callbacks', () => {
    const h = probe(),
        old = h.update();
    assert(Object.isFrozen(old.context));
    assert(Object.isFrozen(old.context.actions));
    assert(Object.isFrozen(old.context.actions[0]));
    h.set({ label: 'Translated', actions: [action('other'), action('save', true, 'Guardar')] });
    assert.equal(old.context.request('save'), true);
    assert.equal(old.context.request('forged'), false);
    assert.deepEqual(h.emitted, ['save']);
    assert.equal(h.update().mount, old.mount);
});
test('form actions refresh before admission and never revive removed or disabled captured actions', () => {
    const h = probe(),
        old = h.update().context;
    h.set({ actions: [action('save', false), action('other')] });
    assert.equal(old.request('save'), false);
    assert.equal(old.request('other'), true);
    h.set({ actions: [action('save'), action('other')] });
    assert.equal(old.request('save'), false);
    const fresh = h.update().context;
    h.set({ actions: [action('other')] });
    assert.equal(fresh.request('save'), false);
    h.set({ actions: [action('save'), action('other')] });
    assert.equal(fresh.request('save'), false);
    assert.equal(h.update().context.request('save'), true);
    assert.deepEqual(h.emitted, ['other', 'save']);
});
test('form action visibility, scope, theme and destruction retire captured activation', () => {
    const h = probe(),
        old = h.update();
    h.set({ active: false });
    assert.equal(old.context.request('save'), false);
    h.set({ active: true });
    assert.equal(old.context.request('save'), false);
    const next = h.update();
    assert.equal(next.mount, old.mount);
    h.theme(AurFormActionsPresentation);
    assert.equal(next.context.request('save'), false);
    const themed = h.update();
    assert.equal(themed.binding, old.binding);
    assert.notEqual(themed.mount, old.mount);
    h.set({ id: 'section' });
    assert.equal(themed.context.request('save'), false);
    const moved = h.update();
    assert.notEqual(moved.binding, old.binding);
    h.set(undefined);
    assert.equal(moved.context.request('save'), false);
    h.set({ id: 'section', active: true, label: 'New', actions: [action('save')] });
    assert.equal(moved.context.request('save'), false);
    const live = h.update();
    h.gate.destroy();
    assert.equal(live.context.request('save'), false);
    assert.equal(h.update(), undefined);
    assert.deepEqual(h.emitted, []);
});

test('form action icon changes preserve action identity and accessible label', () => {
    const h = probe();
    h.set({ actions: [{ ...action('save', true, 'Save'), icon: 'save' }] });
    const before = h.update();
    assert.equal(before.context.actions[0].icon, 'save');
    h.set({ actions: [{ ...action('save', true, 'Guardar'), icon: 'edit' }] });
    assert.equal(before.context.request('save'), true);
    assert.equal(h.update().context.actions[0].icon, 'edit');
    assert.equal(h.update().context.actions[0].label, 'Guardar');
    assert.deepEqual(h.emitted, ['save']);
});
