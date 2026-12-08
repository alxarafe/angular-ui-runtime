/** SPDX-License-Identifier: Apache-2.0 */
import assert from 'node:assert/strict';
import test from 'node:test';
import { Injector, reflectComponentType } from '@angular/core';
import {
    AurFormTextPresentation,
    ThemeRegistry,
    ThemeResolver,
    ThemeService,
    provideThemeRuntime,
} from '../out-tsc/tests/projects/ui-runtime/src/public-api.js';
import {
    DEFAULT_THEME,
    FieldProbe,
    StructureProbe,
    NonStandaloneProbe,
} from '../out-tsc/tests/tests/fixtures/theme-components.js';
import {
    FormTextProbe,
    ProjectingFormTextProbe,
    ActiveFormTextProbe,
    AliasedFormTextProbe,
} from '../out-tsc/tests/tests/fixtures/form-text-presentations.js';

const external = { id: 'external', cssClass: 'theme-external' };
const css = { id: 'css-only', cssClass: 'theme-css-only' };

test('form text independently resolves active, registered Default and neutral presentations', () => {
    const injector = Injector.create({
        providers: provideThemeRuntime([
            { ...DEFAULT_THEME, components: { formText: FormTextProbe } },
            { ...external, components: { formText: AurFormTextPresentation } },
            css,
        ]),
    });
    const neutral = Injector.create({ providers: provideThemeRuntime([DEFAULT_THEME, css]) });
    try {
        const resolver = injector.get(ThemeResolver);
        const service = injector.get(ThemeService);
        const ports = ['formBody', 'feedbackMessages', 'presence'];
        const previous = ports.map((port) => resolver.resolveComponent(port));
        assert.equal(resolver.resolveComponent('formText'), FormTextProbe);
        assert.equal(service.activate('external'), true);
        assert.equal(resolver.resolveComponent('formText'), AurFormTextPresentation);
        assert.equal(service.activate('css-only'), true);
        assert.equal(resolver.resolveComponent('formText'), FormTextProbe);
        assert.deepEqual(
            ports.map((port) => resolver.resolveComponent(port)),
            previous,
        );
        neutral.get(ThemeService).activate('css-only');
        assert.equal(
            neutral.get(ThemeResolver).resolveComponent('formText'),
            AurFormTextPresentation,
        );
        const mirror = reflectComponentType(AurFormTextPresentation);
        assert.equal(mirror.isStandalone, true);
        assert.deepEqual(mirror.ngContentSelectors, []);
        assert.deepEqual(mirror.outputs, []);
    } finally {
        injector.destroy();
        neutral.destroy();
    }
});

test('form text registry snapshots own entries and rejects malformed or active contracts', () => {
    const components = { formText: FormTextProbe };
    const registry = new ThemeRegistry([DEFAULT_THEME, { ...external, components }]);
    components.formText = AurFormTextPresentation;
    assert.equal(registry.require('external').components.formText, FormTextProbe);
    assert(Object.isFrozen(registry.require('external').components));
    assert.equal(
        new ThemeRegistry(registry.all).require('external').components.formText,
        FormTextProbe,
    );
    for (const value of [
        undefined,
        null,
        {},
        FieldProbe,
        StructureProbe,
        NonStandaloneProbe,
        ProjectingFormTextProbe,
        ActiveFormTextProbe,
        AliasedFormTextProbe,
    ]) {
        assert.throws(
            () =>
                new ThemeRegistry([
                    DEFAULT_THEME,
                    { ...external, components: { formText: value } },
                ]),
            /Invalid form text presentation contract/,
        );
    }
    for (const components of [
        Object.create({ formText: FormTextProbe }),
        Object.defineProperty({}, 'formText', { value: FormTextProbe }),
        Object.defineProperty({}, 'formText', {
            enumerable: true,
            get() {
                throw new Error('getter invoked');
            },
        }),
    ]) {
        assert.throws(
            () => new ThemeRegistry([DEFAULT_THEME, { ...external, components }]),
            /Invalid form text presentation contract/,
        );
    }
});
