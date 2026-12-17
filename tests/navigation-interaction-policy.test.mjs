/** SPDX-License-Identifier: Apache-2.0 */
import assert from 'node:assert/strict';
import test from 'node:test';
import { Injector } from '@angular/core';
import {
    ThemeRegistry,
    ThemeResolver,
    ThemeService,
    provideThemeRuntime,
} from '../out-tsc/tests/projects/ui-runtime/src/public-api.js';
import { DEFAULT_THEME } from '../out-tsc/tests/tests/fixtures/theme-components.js';

const theme = (id, extra = {}) => ({ id, cssClass: `theme-${id}`, ...extra });
const setup = (themes) => Injector.create({ providers: provideThemeRuntime(themes) });

test('navigation policies resolve independently across application, active, base and Default', () => {
    const defaults = {
        ...DEFAULT_THEME,
        navigationPolicies: { transient: { closeOnTerminalActivation: false } },
    };
    const base = theme('base', {
        navigationPolicies: { transient: { closeOnOutsideInteraction: false } },
    });
    const child = theme('child', {
        interactionPolicyBase: 'base',
        navigationPolicies: { transient: { exclusiveExpansion: false } },
    });
    const injector = setup([child, defaults, base]);
    try {
        const resolver = injector.get(ThemeResolver);
        injector.get(ThemeService).activate('child');
        assert.deepEqual(resolver.resolveNavigationPolicy('transient'), {
            exclusiveExpansion: false,
            closeOnOutsideInteraction: false,
            closeOnTerminalActivation: false,
        });
        assert.deepEqual(
            resolver.resolveNavigationPolicy('transient', { closeOnOutsideInteraction: true }),
            {
                exclusiveExpansion: false,
                closeOnOutsideInteraction: true,
                closeOnTerminalActivation: false,
            },
        );
        assert.deepEqual(resolver.resolveNavigationPolicy('permanent'), {
            exclusiveExpansion: false,
            closeOnOutsideInteraction: false,
            closeOnTerminalActivation: false,
        });
        injector.get(ThemeService).activate('default');
        assert.equal(resolver.resolveNavigationPolicy('transient').exclusiveExpansion, true);
        assert.equal(resolver.resolveNavigationPolicy('transient').closeOnOutsideInteraction, true);
    } finally {
        injector.destroy();
    }
});

test('registration rejects missing bases, cycles and malformed policies', () => {
    for (const definitions of [
        [theme('a', { interactionPolicyBase: 'missing' })],
        [theme('a', { interactionPolicyBase: 'a' })],
        [theme('a', { interactionPolicyBase: 'b' }), theme('b', { interactionPolicyBase: 'a' })],
        [theme('a', { navigationPolicies: { transient: { exclusiveExpansion: 'false' } } })],
        [theme('a', { navigationPolicies: { unknown: {} } })],
    ]) {
        assert.throws(() => new ThemeRegistry([DEFAULT_THEME, ...definitions]));
    }
});

test('policy snapshots are immutable and application scopes remain isolated', () => {
    const source = theme('a', {
        navigationPolicies: { transient: { exclusiveExpansion: false } },
    });
    const first = setup([DEFAULT_THEME, source]);
    const second = setup([DEFAULT_THEME, source]);
    try {
        first.get(ThemeService).activate('a');
        const registered = first.get(ThemeRegistry).require('a');
        source.navigationPolicies.transient.exclusiveExpansion = true;
        assert(Object.isFrozen(registered.navigationPolicies));
        assert(Object.isFrozen(registered.navigationPolicies.transient));
        const result = first.get(ThemeResolver).resolveNavigationPolicy('transient');
        assert(Object.isFrozen(result));
        assert.equal(result.exclusiveExpansion, false);
        assert.equal(
            second.get(ThemeResolver).resolveNavigationPolicy('transient').exclusiveExpansion,
            true,
        );
        assert.equal(
            first.get(ThemeResolver).resolveNavigationPolicy('transient').exclusiveExpansion,
            false,
        );
    } finally {
        first.destroy();
        second.destroy();
    }
});
