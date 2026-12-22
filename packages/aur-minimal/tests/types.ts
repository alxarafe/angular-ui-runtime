import type { EnvironmentProviders, Signal } from '@angular/core';
import {
    provideAur,
    ThemeRegistry,
    ThemeService,
    type AurOptions,
    type ThemeDefinition,
    type RegisteredThemeDefinition,
} from '../src/public-api.js';
const minimal: ThemeDefinition = { id: 'corporate', cssClass: 'theme-corporate' };
const options: AurOptions = { themes: [minimal], controls: [] };
const providers: EnvironmentProviders = provideAur(options);
function typed(registry: ThemeRegistry, service: ThemeService): void {
    const theme: RegisteredThemeDefinition = registry.require('default');
    const current: Signal<RegisteredThemeDefinition> = service.current;
    Object.keys(theme.overrides);
    void current;
}
void [providers, typed];
