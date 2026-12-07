/** SPDX-License-Identifier: Apache-2.0 */
import assert from 'node:assert/strict';
import test from 'node:test';
import { Injector } from '@angular/core';
import {
    AurFormBodyPresentation,
    AurFormGroupPresentation,
    ThemeRegistry,
    ThemeResolver,
    ThemeService,
    provideThemeRuntime,
} from '../out-tsc/tests/projects/ui-runtime/src/public-api.js';
import { DEFAULT_THEME } from '../out-tsc/tests/tests/fixtures/theme-components.js';
import {
    BodyProbe,
    NonProjectingBodyProbe,
    MultipleProjectionBodyProbe,
} from '../out-tsc/tests/tests/fixtures/form-body-presentations.js';
import { GroupProbe } from '../out-tsc/tests/tests/fixtures/form-container-presentations.js';
const external = { id: 'external', cssClass: 'theme-external' };
const css = { id: 'css-only', cssClass: 'theme-css-only' };

test('form body resolves independently through active, Default and neutral', () => {
    const injector = Injector.create({
        providers: provideThemeRuntime([
            { ...DEFAULT_THEME, components: { formBody: BodyProbe, formGroup: GroupProbe } },
            { ...external, components: { formBody: AurFormBodyPresentation } },
            css,
        ]),
    });
    const neutral = Injector.create({ providers: provideThemeRuntime([DEFAULT_THEME, css]) });
    try {
        const resolver = injector.get(ThemeResolver),
            service = injector.get(ThemeService);
        assert.equal(resolver.resolveComponent('formBody'), BodyProbe);
        service.activate('external');
        assert.equal(resolver.resolveComponent('formBody'), AurFormBodyPresentation);
        assert.equal(resolver.resolveComponent('formGroup'), GroupProbe);
        service.activate('css-only');
        assert.equal(resolver.resolveComponent('formBody'), BodyProbe);
        assert.equal(
            neutral.get(ThemeResolver).resolveComponent('formBody'),
            AurFormBodyPresentation,
        );
        assert.equal(
            neutral.get(ThemeResolver).resolveComponent('formGroup'),
            AurFormGroupPresentation,
        );
    } finally {
        injector.destroy();
        neutral.destroy();
    }
});
test('form body registry snapshots optional entries and rejects malformed projection ports', () => {
    const components = { formBody: BodyProbe };
    const registry = new ThemeRegistry([DEFAULT_THEME, { ...external, components }]);
    components.formBody = AurFormBodyPresentation;
    assert.equal(registry.require('external').components.formBody, BodyProbe);
    assert(Object.isFrozen(registry.require('external').components));
    for (const components of [
        { formBody: undefined },
        { formBody: NonProjectingBodyProbe },
        { formBody: MultipleProjectionBodyProbe },
        Object.create({ formBody: BodyProbe }),
        Object.defineProperty({}, 'formBody', { value: BodyProbe }),
        Object.defineProperty({}, 'formBody', {
            enumerable: true,
            get() {
                throw new Error('getter invoked');
            },
        }),
    ])
        assert.throws(
            () => new ThemeRegistry([DEFAULT_THEME, { ...external, components }]),
            /Invalid form body presentation contract/,
        );
});
