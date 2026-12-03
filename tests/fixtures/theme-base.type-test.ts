import type { Signal } from '@angular/core';
import type {
    ThemeDefinition,
    RegisteredThemeDefinition,
    ThemeRegistry,
    ThemeService,
    ThemeArtifacts,
} from '../../projects/ui-runtime/src/public-api.js';

// Input definitions need only identity; existing definitions remain assignable.
const minimal: ThemeDefinition = { id: 'corporate', cssClass: 'theme-corporate' };
const legacy: ThemeDefinition = { id: 'legacy', cssClass: 'theme-legacy', overrides: {} };
const inferred = {
    id: 'legacy',
    cssClass: 'theme-legacy',
    overrides: {},
} satisfies ThemeDefinition;
const map: Partial<ThemeArtifacts> = inferred.overrides;
function reads(input: ThemeDefinition, registry: ThemeRegistry, service: ThemeService): void {
    // @ts-expect-error An input definition may omit its overrides.
    const unsafe: Partial<ThemeArtifacts> = input.overrides;
    const safe: Partial<ThemeArtifacts> = input.overrides ?? {};
    const registered: RegisteredThemeDefinition = registry.require('corporate');
    const all: readonly RegisteredThemeDefinition[] = registry.all;
    const found: RegisteredThemeDefinition | undefined = registry.find('corporate');
    const current: Signal<RegisteredThemeDefinition> = service.current;
    const legacyRead: Partial<ThemeArtifacts> = current().overrides;
    Object.keys(registered.components);
    Object.keys(registered.controls);
    const stillAnInput: ThemeDefinition = registered;
    // @ts-expect-error Inputs do not promise normalized collections.
    const notRegistered: RegisteredThemeDefinition = input;
    // @ts-expect-error Normalized maps remain readonly.
    registered.components.form = undefined;
    void [unsafe, safe, all, found, legacyRead, stillAnInput, notRegistered];
}
void [minimal, legacy, map, reads];
