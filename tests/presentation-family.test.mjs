import assert from 'node:assert/strict';
import test from 'node:test';
import { Injector } from '@angular/core';
import {
    ThemeRegistry,
    ThemeResolver,
    ThemeService,
    provideThemeRuntime,
} from '../out-tsc/tests/projects/ui-runtime/src/public-api.js';
import {
    DEFAULT_THEME,
    CommonFieldFrameProbe,
    TypeFieldFrameProbe,
    InstanceFieldFrameProbe,
    StructureProbe,
    PasswordProbe,
} from '../out-tsc/tests/tests/fixtures/theme-components.js';

const common = CommonFieldFrameProbe;
const typed = TypeFieldFrameProbe;
const instance = InstanceFieldFrameProbe;
const definition = (fieldFrame) => ({ id: 'framed', cssClass: 'theme-framed', fieldFrame });

test('one optional presentation family resolves common, type and exact instance without enumerating members', () => {
    const injector = Injector.create({
        providers: provideThemeRuntime([
            DEFAULT_THEME,
            definition({
                common,
                types: { 'field.PASSWORD': typed },
                instances: { customer_name: instance, undefined: instance },
            }),
        ]),
    });
    try {
        const resolver = injector.get(ThemeResolver);
        assert.equal(resolver.resolveFieldFrame('field.STRING', 'customer_name'), undefined);
        injector.get(ThemeService).activate('framed');
        assert.equal(resolver.resolveFieldFrame('field.STRING', 'customer_name'), instance);
        assert.equal(resolver.resolveFieldFrame('field.STRING', 'customer_name_other'), common);
        assert.equal(resolver.resolveFieldFrame('field.PASSWORD', 'secret'), typed);
        assert.equal(resolver.resolveFieldFrame('field.PASSWORD', 'customer_name'), instance);
        assert.equal(resolver.resolveFieldFrame('field.FUTURE', 'new_field'), common);
        assert.equal(resolver.resolveFieldFrame('control.future', 'new_control'), common);
        assert.equal(resolver.resolveFieldFrame('field.STRING', 'constructor'), common);
        assert.equal(resolver.resolveFieldFrame('field.STRING', undefined), common);
        assert.equal(resolver.resolveFieldFrame('field.PASSWORD', undefined), typed);
        assert.equal(resolver.resolveFieldFrame('field.STRING', 'undefined'), instance);
        assert.equal(resolver.resolve('field.STRING'), DEFAULT_THEME.overrides['field.STRING']);
        injector.get(ThemeService).activate('default');
        assert.equal(resolver.resolveFieldFrame('field.PASSWORD', 'secret'), undefined);
    } finally {
        injector.destroy();
    }
});

test('sparse active definitions inherit the Default frame and do not affect sibling injectors', () => {
    const themes = [
        { ...DEFAULT_THEME, fieldFrame: { common, instances: { local: instance } } },
        definition({ types: { 'field.PASSWORD': typed } }),
    ];
    const a = Injector.create({ providers: provideThemeRuntime(themes) });
    const b = Injector.create({ providers: provideThemeRuntime(themes) });
    try {
        a.get(ThemeService).activate('framed');
        assert.equal(a.get(ThemeResolver).resolveFieldFrame('field.PASSWORD', 'secret'), typed);
        assert.equal(a.get(ThemeResolver).resolveFieldFrame('field.STRING', 'local'), instance);
        assert.equal(a.get(ThemeResolver).resolveFieldFrame('field.STRING', 'other'), common);
        assert.equal(b.get(ThemeResolver).resolveFieldFrame('field.PASSWORD', 'secret'), common);
    } finally {
        a.destroy();
        b.destroy();
    }
});

test('family definitions are detached immutable snapshots; reject active or invalid frames and accessors', () => {
    const source = {
        common,
        types: { 'field.PASSWORD': typed },
        instances: { customer_name: instance },
    };
    const snapshot = new ThemeRegistry([DEFAULT_THEME, definition(source)]).require(
        'framed',
    ).fieldFrame;
    source.common = typed;
    source.types['field.PASSWORD'] = common;
    delete source.instances.customer_name;
    assert.equal(snapshot.common, common);
    assert.equal(snapshot.types['field.PASSWORD'], typed);
    assert.equal(snapshot.instances.customer_name, instance);
    for (const value of [snapshot, snapshot.types, snapshot.instances])
        assert(Object.isFrozen(value));
    let read = false;
    const accessor = {
        get common() {
            read = true;
            return common;
        },
    };
    const mapAccessor = {
        get field() {
            read = true;
            return common;
        },
    };
    for (const invalid of [
        null,
        [],
        { common: StructureProbe },
        { common: PasswordProbe },
        { types: null },
        { instances: { '': common } },
        { extra: common },
        accessor,
        { types: mapAccessor },
    ])
        assert.throws(
            () => new ThemeRegistry([DEFAULT_THEME, definition(invalid)]),
            /presentation family/,
        );
    assert.equal(read, false);
});

test('independent projecting slots resolve independently of identical type and instance keys', () => {
    const config = {
        fieldFrame: { common, types: { 'field.PASSWORD': typed } },
        panel: { common, instances: { customer_name: instance } },
    };
    const defaultTheme = { ...DEFAULT_THEME, presentationFamilies: config };
    const active = {
        id: 'framed',
        cssClass: 'theme-framed',
        presentationFamilies: { fieldFrame: { instances: { customer_name: typed } } },
    };
    const injector = Injector.create({ providers: provideThemeRuntime([defaultTheme, active]) });
    try {
        const resolver = injector.get(ThemeResolver);
        const registered = injector.get(ThemeRegistry).require('default');
        assert.equal(registered.fieldFrame, registered.presentationFamilies.fieldFrame);
        assert(Object.isFrozen(registered.presentationFamilies));
        config.panel.instances.customer_name = typed;
        injector.get(ThemeService).activate('framed');
        assert.equal(
            resolver.resolvePresentationSlot('fieldFrame', 'field.STRING', 'customer_name'),
            typed,
        );
        assert.equal(
            resolver.resolvePresentationSlot('fieldFrame', 'field.PASSWORD', 'secret'),
            typed,
        );
        assert.equal(resolver.resolveFieldFrame('field.FUTURE', 'new'), common);
        assert.equal(resolver.resolvePresentationSlot('panel', 'panel', 'customer_name'), instance);
        assert.equal(resolver.resolvePresentationSlot('panel', 'panel', 'another'), common);
        assert.equal(
            resolver.resolvePresentationSlot('constructor', 'panel', 'customer_name'),
            undefined,
        );
        assert.equal(
            resolver.resolveFieldFrame('field.STRING', 'customer_name', [{ common: instance }]),
            instance,
        );
    } finally {
        injector.destroy();
    }
});

test('family map validates all slots and forbids conflicting field shorthand', () => {
    const same = { common };
    const accepted = new ThemeRegistry([
        DEFAULT_THEME,
        {
            ...definition(same),
            presentationFamilies: { fieldFrame: same, panel: { common: typed } },
        },
    ]).require('framed');
    assert.equal(accepted.fieldFrame, accepted.presentationFamilies.fieldFrame);
    assert.equal(
        new ThemeRegistry([DEFAULT_THEME, accepted]).require('framed').fieldFrame.common,
        common,
    );
    for (const presentationFamilies of [
        null,
        [],
        { panel: undefined },
        { panel: { common: StructureProbe } },
        { fieldFrame: { common: typed } },
        { '': { common } },
    ]) {
        assert.throws(
            () => new ThemeRegistry([DEFAULT_THEME, { ...definition(same), presentationFamilies }]),
            /presentation family/,
        );
    }
});

test('parent slots inherit at the same scope before falling back to distant overrides', () => {
    const theme = {
        id: 'surfaces',
        cssClass: 'theme-surfaces',
        presentationFamilies: {
            panel: { common: typed },
            surface: {
                common,
                types: { listGrid: typed },
                instances: { special_list: instance },
            },
        },
    };
    const injector = Injector.create({ providers: provideThemeRuntime([DEFAULT_THEME, theme]) });
    try {
        injector.get(ThemeService).activate('surfaces');
        const resolver = injector.get(ThemeResolver);
        const panel = ['panel', 'surface'];
        assert.equal(resolver.resolvePresentationSlot(panel, 'panel', undefined), typed);
        assert.equal(resolver.resolvePresentationSlot('surface', 'form', 'ordinary'), common);
        assert.equal(resolver.resolvePresentationSlot('surface', 'listGrid', 'ordinary'), typed);
        assert.equal(
            resolver.resolvePresentationSlot('surface', 'listGrid', 'special_list'),
            instance,
        );
        assert.equal(
            resolver.resolvePresentationSlot('surface', 'future-surface', undefined),
            common,
        );
        assert.equal(
            resolver.resolvePresentationSlot(panel, 'panel', undefined, [
                { surface: { common: instance } },
            ]),
            instance,
        );
        assert.equal(
            resolver.resolvePresentationSlot(panel, 'panel', undefined, [
                { panel: { common: instance }, surface: { common } },
            ]),
            instance,
        );
        assert.equal(
            resolver.resolvePresentationSlot(panel, 'panel', undefined, [
                { fieldFrame: { common } },
            ]),
            typed,
        );
        injector.get(ThemeService).activate('default');
        assert.equal(resolver.resolvePresentationSlot(panel, 'panel', undefined), undefined);
    } finally {
        injector.destroy();
    }
});

test('navigation face inherits the general action slot but does not replace ordinary actions', () => {
    const theme = {
        id: 'faces',
        cssClass: 'theme-faces',
        presentationFamilies: {
            actionFace: { common },
            navigationFace: { types: { tab: typed }, instances: { selected: instance } },
        },
    };
    const injector = Injector.create({ providers: provideThemeRuntime([DEFAULT_THEME, theme]) });
    try {
        const resolver = injector.get(ThemeResolver);
        injector.get(ThemeService).activate('faces');
        const navigation = ['navigationFace', 'actionFace'];
        assert.equal(resolver.resolvePresentationSlot(navigation, 'tab', 'selected'), instance);
        assert.equal(resolver.resolvePresentationSlot(navigation, 'tab', 'other'), typed);
        assert.equal(
            resolver.resolvePresentationSlot(navigation, 'future-navigation', undefined),
            common,
        );
        assert.equal(resolver.resolvePresentationSlot('actionFace', 'tab', 'selected'), common);
        assert.equal(
            resolver.resolvePresentationSlot(navigation, 'tab', 'selected', [
                { actionFace: { common: typed } },
            ]),
            typed,
        );
        assert.equal(
            resolver.resolvePresentationSlot(navigation, 'future-navigation', undefined, [
                { navigationFace: { common: instance } },
            ]),
            instance,
        );
        assert.equal(
            resolver.resolvePresentationSlot('actionFace', 'future', undefined, [
                { navigationFace: { common: instance } },
            ]),
            common,
        );
        injector.get(ThemeService).activate('default');
        assert.equal(resolver.resolvePresentationSlot(navigation, 'tab', 'selected'), undefined);
    } finally {
        injector.destroy();
    }
});

test('feedback text inherits a common passive text definition without crossing action or frame slots', () => {
    const theme = {
        id: 'text-only',
        cssClass: 'theme-text-only',
        presentationFamilies: { textFace: { common } },
    };
    const feedback = {
        id: 'feedback',
        cssClass: 'theme-feedback',
        presentationFamilies: {
            ...theme.presentationFamilies,
            feedbackFace: {
                types: { 'list-loading': typed },
                instances: { customer_name: instance },
            },
            actionFace: { common: typed },
        },
    };
    const injector = Injector.create({
        providers: provideThemeRuntime([DEFAULT_THEME, theme, feedback]),
    });
    try {
        const resolver = injector.get(ThemeResolver);
        const service = injector.get(ThemeService);
        const slots = ['feedbackFace', 'textFace'];
        service.activate('text-only');
        assert.equal(resolver.resolvePresentationSlot(slots, 'future-status', undefined), common);
        assert.equal(resolver.resolvePresentationSlot('textFace', 'field-help', undefined), common);
        assert.equal(
            resolver.resolvePresentationSlot('actionFace', 'feedback', undefined),
            undefined,
        );
        service.activate('feedback');
        assert.equal(resolver.resolvePresentationSlot(slots, 'list-loading', undefined), typed);
        assert.equal(
            resolver.resolvePresentationSlot(slots, 'presence-present', 'customer_name'),
            instance,
        );
        assert.equal(
            resolver.resolvePresentationSlot(slots, 'presence-present', 'customer_name_other'),
            common,
        );
        assert.equal(resolver.resolvePresentationSlot(slots, 'future-status', undefined), common);
        assert.equal(resolver.resolvePresentationSlot('textFace', 'field-help', undefined), common);
        assert.equal(resolver.resolvePresentationSlot('actionFace', 'feedback', undefined), typed);
        assert.equal(
            resolver.resolvePresentationSlot(slots, 'list-loading', undefined, [
                { textFace: { common: instance } },
            ]),
            instance,
        );
        assert.equal(
            resolver.resolvePresentationSlot('textFace', 'field-help', undefined, [
                { feedbackFace: { common: instance } },
            ]),
            common,
        );
        assert.equal(
            resolver.resolvePresentationSlot('fieldFrame', 'field.STRING', 'customer_name'),
            undefined,
        );
        service.activate('default');
        assert.equal(resolver.resolvePresentationSlot(slots, 'list-loading', undefined), undefined);
    } finally {
        injector.destroy();
    }
});
