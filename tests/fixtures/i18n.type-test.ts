import { computed, inject, type Provider, type Signal } from '@angular/core';
import {
    AurI18n,
    provideAurI18n,
    type AurCatalog,
    type AurI18nOptions,
    type AurMessage,
    type AurMessageDescriptor,
    type AurMessageParameters,
    type AurPluralCategory,
} from '../../projects/ui-runtime/src/public-api.js';

const category: AurPluralCategory = 'few';
const plural: AurMessage = { [category]: 'A few', other: '{count} entries' };
const parameters: AurMessageParameters = { name: 'Ada', enabled: true, ordinal: 1 };
const descriptor: AurMessageDescriptor = {
    id: 'extension.entries',
    count: 3,
    parameters,
    fallback: 'Entries',
};
const catalog: AurCatalog = {
    id: 'extension.en',
    namespace: 'extension',
    language: 'en',
    messages: { entries: plural },
};
const options: AurI18nOptions = { catalogs: [catalog], language: 'en', locale: 'en-GB' };
export const providers: Provider[] = provideAurI18n(options);
export function reactiveConsumer(): Signal<string> {
    const i18n = inject(AurI18n);
    i18n.registerCatalog(catalog);
    i18n.updateCatalog(catalog);
    i18n.setLanguage('es');
    i18n.setLocale('en-GB');
    const label: Signal<string> = i18n.message(() => descriptor);
    return computed(() => label() + i18n.translate(descriptor));
}
// @ts-expect-error Every plural message needs an other branch.
const missingOther: AurMessage = { one: 'one' };
// @ts-expect-error Plural categories follow Intl.PluralRules.
const unsupportedCategory: AurPluralCategory = 'single';
void missingOther;
void unsupportedCategory;
