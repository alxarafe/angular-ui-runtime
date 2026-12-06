/** SPDX-License-Identifier: Apache-2.0 */
import assert from 'node:assert/strict';
import test from 'node:test';
import { Injector, reflectComponentType } from '@angular/core';
import {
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
    PresenceProbe,
    InvalidPresenceProbe,
} from '../out-tsc/tests/tests/fixtures/presence-presentations.js';

const CSS_ONLY = { id: 'css-only', cssClass: 'theme-css-only' };
const EXTERNAL = { id: 'external', cssClass: 'theme-external' };

test('presence is independently resolved by active, Default and neutral fallback', () => {
    const injector = Injector.create({
        providers: provideThemeRuntime([
            { ...DEFAULT_THEME, components: { presence: PresenceProbe } },
            { ...EXTERNAL, components: { presence: AurPresencePresentation } },
            CSS_ONLY,
        ]),
    });
    const legacy = Injector.create({ providers: provideThemeRuntime([DEFAULT_THEME, CSS_ONLY]) });
    try {
        const resolver = injector.get(ThemeResolver);
        const service = injector.get(ThemeService);
        const frame = resolver.resolveComponent('form');
        assert.equal(resolver.resolveComponent('presence'), PresenceProbe);
        assert.equal(service.activate('external'), true);
        assert.equal(resolver.resolveComponent('presence'), AurPresencePresentation);
        assert.equal(resolver.resolveComponent('form'), frame);
        assert.equal(resolver.resolveComponent('listGrid'), frame);
        assert.equal(resolver.resolveComponent('detailGrid'), frame);
        service.activate('css-only');
        assert.equal(resolver.resolveComponent('presence'), PresenceProbe);
        assert.equal(service.activate('unknown'), false);
        assert.equal(resolver.resolveComponent('presence'), PresenceProbe);
        assert.equal(
            legacy.get(ThemeResolver).resolveComponent('presence'),
            AurPresencePresentation,
        );
        legacy.get(ThemeService).activate('css-only');
        assert.equal(
            legacy.get(ThemeResolver).resolveComponent('presence'),
            AurPresencePresentation,
        );
        assert.throws(() => resolver.resolveComponent('unknown'), /Unknown theme component/);
        assert.equal(THEME_ARTIFACTS.length, 14);
        assert.equal(EDITOR_KEYS.length, 13);
        assert.equal(reflectComponentType(AurPresencePresentation).isStandalone, true);
    } finally {
        injector.destroy();
        legacy.destroy();
    }
});

test('presence registration snapshots optional entries and rejects malformed contracts', () => {
    const components = { presence: PresenceProbe };
    const registry = new ThemeRegistry([DEFAULT_THEME, { ...EXTERNAL, components }]);
    components.presence = AurPresencePresentation;
    assert.equal(registry.require('external').components.presence, PresenceProbe);
    assert.ok(Object.isFrozen(registry.require('external').components));
    assert.deepEqual(registry.require('default').components, {});
    assert.equal(
        new ThemeRegistry(registry.all).require('external').components.presence,
        PresenceProbe,
    );
    for (const value of [
        undefined,
        null,
        {},
        FieldProbe,
        StructureProbe,
        NonStandaloneProbe,
        InvalidPresenceProbe,
    ]) {
        assert.throws(
            () =>
                new ThemeRegistry([
                    DEFAULT_THEME,
                    { ...EXTERNAL, components: { presence: value } },
                ]),
            /Invalid presence presentation contract/,
        );
    }
    for (const invalid of [
        Object.create({ presence: PresenceProbe }),
        Object.defineProperty({}, 'presence', { value: PresenceProbe }),
        Object.defineProperty({}, 'presence', {
            enumerable: true,
            get() {
                throw new Error('getter invoked');
            },
        }),
    ]) {
        assert.throws(
            () => new ThemeRegistry([DEFAULT_THEME, { ...EXTERNAL, components: invalid }]),
            /Invalid presence presentation contract/,
        );
    }
    // A non-projecting presence component must not be accepted as a projecting frame.
    assert.throws(
        () =>
            new ThemeRegistry([
                DEFAULT_THEME,
                { ...EXTERNAL, components: { form: PresenceProbe } },
            ]),
        /Invalid form presentation contract/,
    );
});
