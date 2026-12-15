/** SPDX-License-Identifier: Apache-2.0 */
import assert from 'node:assert/strict';
import test from 'node:test';
import { Injector, reflectComponentType } from '@angular/core';
import {
    AurMenuPresentation,
    AurPresencePresentation,
    ThemeRegistry,
    ThemeResolver,
    ThemeService,
    provideThemeRuntime,
    THEME_ARTIFACTS,
    EDITOR_KEYS,
} from '../out-tsc/tests/projects/ui-runtime/src/public-api.js';
import {
    DEFAULT_THEME,
    FieldProbe,
    NonStandaloneProbe,
    StructureProbe,
} from '../out-tsc/tests/tests/fixtures/theme-components.js';
import {
    MenuProbe,
    InvalidMenuProbe,
    ProjectingMenuProbe,
} from '../out-tsc/tests/tests/fixtures/menu-presentations.js';

const CSS_ONLY = { id: 'css-only', cssClass: 'theme-css-only' };
const EXTERNAL = { id: 'external', cssClass: 'theme-external' };

test('typed menu presentation resolves independently through active, Default and neutral', () => {
    const injector = Injector.create({
        providers: provideThemeRuntime([
            { ...DEFAULT_THEME, components: { menu: MenuProbe } },
            { ...EXTERNAL, components: { menu: AurMenuPresentation } },
            CSS_ONLY,
        ]),
    });
    const legacy = Injector.create({ providers: provideThemeRuntime([DEFAULT_THEME, CSS_ONLY]) });
    try {
        const resolver = injector.get(ThemeResolver);
        const service = injector.get(ThemeService);
        const frame = resolver.resolveComponent('form');
        assert.equal(resolver.resolveComponent('menu'), MenuProbe);
        assert.equal(service.activate('external'), true);
        assert.equal(resolver.resolveComponent('menu'), AurMenuPresentation);
        assert.equal(resolver.resolveComponent('presence'), AurPresencePresentation);
        assert.equal(resolver.resolveComponent('form'), frame);
        assert.equal(resolver.resolveComponent('listGrid'), frame);
        assert.equal(resolver.resolveComponent('detailGrid'), frame);
        service.activate('css-only');
        assert.equal(resolver.resolveComponent('menu'), MenuProbe);
        assert.equal(service.activate('unknown'), false);
        assert.equal(resolver.resolveComponent('menu'), MenuProbe);
        assert.equal(legacy.get(ThemeResolver).resolveComponent('menu'), AurMenuPresentation);
        legacy.get(ThemeService).activate('css-only');
        assert.equal(legacy.get(ThemeResolver).resolveComponent('menu'), AurMenuPresentation);
        assert.equal(THEME_ARTIFACTS.length, 15);
        assert.equal(EDITOR_KEYS.length, 13);
        const mirror = reflectComponentType(AurMenuPresentation);
        assert.equal(mirror.isStandalone, true);
        assert.deepEqual(mirror.ngContentSelectors, []);
    } finally {
        injector.destroy();
        legacy.destroy();
    }
});

test('menu registration snapshots optional entries and rejects malformed contracts', () => {
    const components = { menu: MenuProbe };
    const registry = new ThemeRegistry([DEFAULT_THEME, { ...EXTERNAL, components }]);
    components.menu = AurMenuPresentation;
    assert.equal(registry.require('external').components.menu, MenuProbe);
    assert.ok(Object.isFrozen(registry.require('external').components));
    assert.deepEqual(registry.require('default').components, {});
    assert.equal(new ThemeRegistry(registry.all).require('external').components.menu, MenuProbe);
    for (const menu of [
        undefined,
        null,
        {},
        FieldProbe,
        StructureProbe,
        NonStandaloneProbe,
        AurPresencePresentation,
        InvalidMenuProbe,
        ProjectingMenuProbe,
    ]) {
        assert.throws(
            () => new ThemeRegistry([DEFAULT_THEME, { ...EXTERNAL, components: { menu } }]),
            /Invalid menu presentation contract/,
        );
    }
    for (const invalid of [
        Object.create({ menu: MenuProbe }),
        Object.defineProperty({}, 'menu', { value: MenuProbe }),
        Object.defineProperty({}, 'menu', {
            enumerable: true,
            get() {
                throw new Error('getter invoked');
            },
        }),
    ]) {
        assert.throws(
            () => new ThemeRegistry([DEFAULT_THEME, { ...EXTERNAL, components: invalid }]),
            /Invalid menu presentation contract/,
        );
    }
    assert.throws(
        () => new ThemeRegistry([DEFAULT_THEME, { ...EXTERNAL, components: { form: MenuProbe } }]),
        /Invalid form presentation contract/,
    );
});

test('optional menu expansion policy admits only unique declared menu kinds', () => {
    try {
        for (const invalid of ['primary', ['unknown'], ['primary', 'primary'], null]) {
            Object.defineProperty(MenuProbe, 'exclusiveExpansion', {
                value: invalid,
                configurable: true,
            });
            assert.throws(
                () =>
                    new ThemeRegistry([
                        DEFAULT_THEME,
                        { ...EXTERNAL, components: { menu: MenuProbe } },
                    ]),
                /Invalid menu expansion policy/,
            );
        }
        Object.defineProperty(MenuProbe, 'exclusiveExpansion', {
            value: Object.freeze(['primary']),
            configurable: true,
        });
        const registry = new ThemeRegistry([
            DEFAULT_THEME,
            { ...EXTERNAL, components: { menu: MenuProbe } },
        ]);
        assert.deepEqual(registry.require('external').components.menu.exclusiveExpansion, [
            'primary',
        ]);
    } finally {
        delete MenuProbe.exclusiveExpansion;
    }
});
