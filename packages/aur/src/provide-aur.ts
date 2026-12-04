/** SPDX-License-Identifier: Apache-2.0 */
import {
    InjectionToken,
    inject,
    makeEnvironmentProviders,
    provideEnvironmentInitializer,
    type EnvironmentProviders,
} from '@angular/core';
import {
    ThemeRegistry,
    provideThemeRuntime,
    type ThemeDefinition,
    type OptionalControlDefinition,
    type IconCollection,
    composeIconCollection,
} from '@alxarafe/ui-runtime';
import { DEFAULT_THEME } from '@alxarafe/ui-theme-default';

export interface AurOptions {
    readonly icons?: IconCollection;
    readonly themes?: readonly ThemeDefinition[];
    readonly controls?: readonly OptionalControlDefinition[];
}
const AUR_CONFIGURATIONS = new InjectionToken<readonly boolean[]>('AUR local configurations');

/** Configure presentation once per EnvironmentInjector; CSS loading remains explicit. */
export function provideAur(options: AurOptions = {}): EnvironmentProviders {
    if (
        !options ||
        typeof options !== 'object' ||
        Array.isArray(options) ||
        Object.prototype.toString.call(options) !== '[object Object]'
    )
        throw new Error('Invalid AUR options');
    for (const entries of [options.themes, options.controls])
        if (entries !== undefined && !Array.isArray(entries))
            throw new Error('Invalid AUR configuration collection');
    const icons = Object.hasOwn(options, 'icons') ? options.icons : undefined;
    return makeEnvironmentProviders([
        ...provideThemeRuntime(
            [
                icons === undefined
                    ? DEFAULT_THEME
                    : {
                          ...DEFAULT_THEME,
                          icons: composeIconCollection(DEFAULT_THEME.icons!, icons),
                      },
                ...(options.themes ?? []),
            ],
            options.controls ?? [],
        ),
        { provide: AUR_CONFIGURATIONS, multi: true, useValue: true },
        provideEnvironmentInitializer(() => {
            if (inject(AUR_CONFIGURATIONS, { self: true }).length !== 1)
                throw new Error('provideAur must be called once per EnvironmentInjector');
            // Validate the single registry eagerly, including duplicated Default/identities.
            inject(ThemeRegistry);
        }),
    ]);
}
