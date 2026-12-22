import assert from 'node:assert/strict';
import test from 'node:test';
import { Injector, createEnvironmentInjector } from '@angular/core';
import * as facade from '../out-tests/src/public-api.js';
import * as runtime from '@alxarafe/ui-runtime';
import * as defaults from '@alxarafe/ui-theme-default';
const root = Injector.create({ providers: [runtime.provideAurI18n()] });
const css = { id: 'corporate', cssClass: 'theme-corporate' };

test('icon overrides validate before composition and preserve Default and injector snapshots', () => {
    const icons = { save: defaults.DefaultIcon, 'com.acme.approve': defaults.DefaultIcon };
    const parent = createEnvironmentInjector([facade.provideAur({ icons })], root);
    const child = createEnvironmentInjector([facade.provideAur()], parent);
    icons.save = null;
    try {
        const registry = parent.get(runtime.ThemeRegistry);
        for (const name of runtime.OFFICIAL_ICON_NAMES)
            assert(parent.get(runtime.ThemeResolver).resolveIcon(name));
        assert.equal(registry.require('default').icons.save, defaults.DefaultIcon);
        assert.notEqual(registry.require('default').icons, defaults.DEFAULT_ICONS);
        assert(parent.get(runtime.ThemeResolver).resolveIcon('com.acme.approve'));
        assert.throws(
            () => child.get(runtime.ThemeResolver).resolveIcon('com.acme.approve'),
            runtime.UnknownIconError,
        );
        assert.equal(Object.hasOwn(defaults.DEFAULT_ICONS, 'com.acme.approve'), false);
    } finally {
        child.destroy();
        parent.destroy();
    }
    for (const invalid of [null, [], new Map(), new Set(), new Date(), { save: undefined }])
        assert.throws(() => facade.provideAur({ icons: invalid }), runtime.IconConfigurationError);
    const inherited = createEnvironmentInjector(
        [facade.provideAur(Object.create({ icons: { save: null } }))],
        root,
    );
    try {
        assert.equal(
            inherited.get(runtime.ThemeResolver).resolveIcon('save').component,
            defaults.DefaultIcon,
        );
    } finally {
        inherited.destroy();
    }
});

test('omitted options, empty options and empty collections have identical normalized configuration', () => {
    class EmptyOptions {
        themes = [];
        controls = [];
    }
    for (const options of [
        undefined,
        {},
        { themes: [], controls: [] },
        Object.create(null),
        new EmptyOptions(),
    ]) {
        const injector = createEnvironmentInjector([facade.provideAur(options)], root);
        try {
            const registry = injector.get(runtime.ThemeRegistry);
            assert.deepEqual(
                registry.all.map((theme) => theme.id),
                ['default'],
            );
            assert.deepEqual(registry.controls, []);
            assert.equal(injector.get(runtime.ThemeService).current().id, 'default');
            for (const key of runtime.THEME_ARTIFACTS)
                assert.equal(
                    injector.get(runtime.ThemeResolver).resolve(key),
                    defaults.DEFAULT_ARTIFACTS[key],
                );
        } finally {
            injector.destroy();
        }
    }
});

test('all public reexports preserve identity without colliding or embedding implementations', () => {
    assert.deepEqual(
        Object.keys(runtime).filter((key) => key in defaults),
        [],
    );
    for (const api of [runtime, defaults])
        for (const key of Object.keys(api)) assert.equal(facade[key], api[key], key);
});
test('Default, CSS fallback, unknown activation and inherited i18n use the original services', () => {
    const injector = createEnvironmentInjector([facade.provideAur({ themes: [css] })], root);
    try {
        const service = injector.get(runtime.ThemeService),
            resolver = injector.get(runtime.ThemeResolver);
        assert.equal(service.current().id, 'default');
        assert.equal(injector.get(runtime.AurI18n), root.get(runtime.AurI18n));
        assert.equal(service.activate(css.id), true);
        for (const key of runtime.THEME_ARTIFACTS)
            assert.equal(resolver.resolve(key), defaults.DEFAULT_ARTIFACTS[key]);
        assert.equal(service.activate('unknown'), false);
        assert.equal(service.current().id, 'default');
    } finally {
        injector.destroy();
    }
});
test('repeated calls and duplicate identities, including Default, fail locally', () => {
    for (const providers of [
        [facade.provideAur(), facade.provideAur()],
        [facade.provideAur({ themes: [defaults.DEFAULT_THEME] })],
        [facade.provideAur({ themes: [css, css] })],
    ])
        assert.throws(() => createEnvironmentInjector(providers, root), /once per|duplicate/);
    for (const invalid of [null, [], false, new Date(), new Map(), new Set()])
        assert.throws(() => facade.provideAur(invalid), /options/);
    for (const key of ['themes', 'controls'])
        assert.throws(() => facade.provideAur({ [key]: null }), /collection/);
});
test('independent siblings and parent/child configurations share code, never selection state', () => {
    const parent = createEnvironmentInjector([facade.provideAur({ themes: [css] })], root);
    const child = createEnvironmentInjector([facade.provideAur({ themes: [css] })], parent);
    const sibling = createEnvironmentInjector([facade.provideAur()], root);
    try {
        parent.get(runtime.ThemeService).activate(css.id);
        assert.equal(child.get(runtime.ThemeService).current().id, 'default');
        assert.equal(sibling.get(runtime.ThemeService).current().id, 'default');
        child.get(runtime.ThemeService).activate(css.id);
        parent.get(runtime.ThemeService).activate('default');
        assert.equal(child.get(runtime.ThemeService).current().id, css.id);
        assert.notEqual(parent.get(runtime.ThemeRegistry), child.get(runtime.ThemeRegistry));
    } finally {
        child.destroy();
        sibling.destroy();
        parent.destroy();
    }
});
test('optional controls keep Default unavailable behavior and compatible active renderers', () => {
    const domain = { semantic: 'flag', values: [true, false] };
    const injector = createEnvironmentInjector(
        [
            facade.provideAur({
                controls: [{ id: 'flag', domain }],
                themes: [
                    {
                        ...css,
                        controls: { flag: { component: defaults.DefaultBooleanRenderer, domain } },
                    },
                ],
            }),
        ],
        root,
    );
    try {
        const resolver = injector.get(runtime.ThemeResolver);
        assert.throws(() => resolver.resolveControl('flag'), /No compatible/);
        injector.get(runtime.ThemeService).activate(css.id);
        assert.equal(resolver.resolveControl('flag').component, defaults.DefaultBooleanRenderer);
        assert.throws(
            () => resolver.resolveControl('flag', { domain: { ...domain, values: [null] } }),
            /No compatible/,
        );
    } finally {
        injector.destroy();
    }
});

import * as minimal from '@alxarafe/aur-minimal';
import { ALTERNATIVE_THEME } from '@alxarafe/ui-theme-alternative';
import { CYBERPUNK_THEME } from '@alxarafe/ui-theme-cyberpunk';
import { VINTAGE_THEME } from '@alxarafe/ui-theme-vintage';
import { HIGH_CONTRAST_THEME } from '@alxarafe/ui-theme-high-contrast';

test('standard facade shares minimal identities and additional theme definitions', () => {
    for (const key of Object.keys(minimal)) assert.equal(facade[key], minimal[key], key);
    for (const [key, theme] of Object.entries({
        ALTERNATIVE_THEME,
        CYBERPUNK_THEME,
        VINTAGE_THEME,
        HIGH_CONTRAST_THEME,
    }))
        assert.equal(facade[key], theme);
    assert.throws(() =>
        createEnvironmentInjector([minimal.provideAur(), facade.provideAur()], root),
    );
});
