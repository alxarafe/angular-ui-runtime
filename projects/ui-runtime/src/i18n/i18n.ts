/** SPDX-License-Identifier: Apache-2.0 */
import { Injectable, computed, inject, signal, type Provider, type Signal } from '@angular/core';
import { formatAurValue, type AurValueFormat } from './value-format.js';

import type {
    AurCatalog,
    AurI18nOptions,
    AurMessage,
    AurMessageDescriptor,
    AurFeedbackMessage,
} from './contracts.js';

import { EN_MESSAGES, ES_MESSAGES } from './catalog-messages.js';

const categories = Object.freeze(['zero', 'one', 'two', 'few', 'many', 'other']);
const keyPattern = /^[a-zA-Z][a-zA-Z0-9_-]*(?:\.[a-zA-Z][a-zA-Z0-9_-]*)*$/;
function identifier(value: string): void {
    if (typeof value !== 'string' || keyPattern.exec(value)?.[0] !== value)
        throw new Error('Invalid i18n identifier');
}
function canonical(value: string): string {
    if (typeof value !== 'string' || !value) throw new Error('Invalid language or locale');
    return Intl.getCanonicalLocales(value)[0]!;
}
function languageTag(value: string): string {
    return new Intl.Locale(canonical(value)).baseName;
}
/** Copy own data, including non-enumerable entries, without invoking accessors. */
function dataEntries(value: unknown): [string, unknown][] {
    if (!value || typeof value !== 'object' || Array.isArray(value))
        throw new Error('Invalid i18n data record');
    return Reflect.ownKeys(value).map((key) => {
        const property = Object.getOwnPropertyDescriptor(value, key)!;
        if (typeof key !== 'string' || !Object.hasOwn(property, 'value'))
            throw new Error('I18n data records cannot contain symbols or accessors');
        return [key, property.value];
    });
}
function snapshot(catalog: AurCatalog): AurCatalog {
    // Read metadata once so admission and publication use the same identity.
    const {
        id,
        namespace,
        language,
        priority = 0,
        messages: source,
        overrides: supplied = [],
    } = catalog;
    identifier(id);
    identifier(namespace);
    const normalizedLanguage = languageTag(language);
    if (!Number.isSafeInteger(priority)) throw new Error('Invalid catalog priority');
    const messages: Record<string, AurMessage> = Object.create(null);
    for (const [key, message] of dataEntries(source)) {
        identifier(key);
        if (typeof message === 'string') messages[key] = message;
        else {
            const branches: Partial<Record<string, string>> = Object.create(null);
            for (const [category, text] of dataEntries(message)) {
                if (!categories.includes(category) || typeof text !== 'string')
                    throw new Error('Invalid plural message');
                branches[category] = text;
            }
            if (!Object.hasOwn(branches, 'other')) throw new Error('Invalid plural message');
            messages[key] = Object.freeze(branches) as Exclude<AurMessage, string>;
        }
    }
    if (!Array.isArray(supplied)) throw new Error('Invalid catalog overrides');
    const overrides = [...supplied];
    if (new Set(overrides).size !== overrides.length) throw new Error('Duplicate override key');
    for (const key of overrides) {
        identifier(key);
        if (!Object.hasOwn(messages, key)) throw new Error('Override must name a supplied message');
    }
    return Object.freeze({
        id,
        namespace,
        language: normalizedLanguage,
        priority,
        messages: Object.freeze(messages),
        overrides: Object.freeze(overrides),
    });
}

/** Complete runtime, validation, diagnostic, binding and theme catalogs. */
export const AUR_EN_CATALOG: AurCatalog = snapshot({
    id: 'aur.en',
    namespace: 'aur',
    language: 'en',
    priority: -100,
    messages: EN_MESSAGES,
});
export const AUR_ES_CATALOG: AurCatalog = snapshot({
    id: 'aur.es',
    namespace: 'aur',
    language: 'es',
    priority: -100,
    messages: ES_MESSAGES,
});

type Resolved = { readonly message: AurMessage; readonly language: string };
function indexCatalogs(catalogs: readonly AurCatalog[]): ReadonlyMap<string, Resolved> {
    const result = new Map<string, Resolved>();
    const owners = new Map<string, AurCatalog>();
    for (const catalog of [...catalogs].sort(
        (a, b) => a.priority! - b.priority! || a.id.localeCompare(b.id),
    )) {
        for (const [key, message] of Object.entries(catalog.messages)) {
            const fullKey = `${catalog.language}:${catalog.namespace}.${key}`;
            const previous = owners.get(fullKey);
            if (
                previous &&
                (previous.priority === catalog.priority || !catalog.overrides!.includes(key))
            )
                throw new Error(`Catalog collision: ${fullKey}`);
            owners.set(fullKey, catalog);
            result.set(fullKey, { message, language: catalog.language });
        }
    }
    return result;
}

/** App-scoped by default; provideAurI18n creates an independent local instance. */
@Injectable({ providedIn: 'root' })
export class AurI18n {
    private readonly activeLanguage = signal('en');
    private readonly activeLocale = signal('en-GB');
    private readonly catalogs = signal<readonly AurCatalog[]>([AUR_EN_CATALOG, AUR_ES_CATALOG]);
    private readonly messages = computed(() => indexCatalogs(this.catalogs()));
    readonly language = this.activeLanguage.asReadonly();
    readonly locale = this.activeLocale.asReadonly();

    setLanguage(language: string): void {
        this.activeLanguage.set(languageTag(language));
    }
    setLocale(locale: string): void {
        this.activeLocale.set(canonical(locale));
    }
    registerCatalog(catalog: AurCatalog): void {
        const registration = snapshot(catalog);
        if (this.catalogs().some((item) => item.id === registration.id))
            throw new Error('Catalog already registered');
        this.commit([...this.catalogs(), registration]);
    }
    updateCatalog(catalog: AurCatalog): void {
        const registration = snapshot(catalog);
        if (!this.catalogs().some((item) => item.id === registration.id))
            throw new Error('Unknown catalog registration');
        this.commit(
            this.catalogs().map((item) => (item.id === registration.id ? registration : item)),
        );
    }
    private commit(catalogs: readonly AurCatalog[]): void {
        indexCatalogs(catalogs);
        this.catalogs.set(Object.freeze([...catalogs]));
    }
    /** Resolve at the presentation boundary. Opaque external bodies stay literal. */
    feedback(item: AurFeedbackMessage): string {
        const message = item.messageDescriptor
            ? this.translate(item.messageDescriptor)
            : item.message;
        return item.source === undefined
            ? message
            : this.translate({
                  id: 'aur.feedback.item',
                  parameters: {
                      source: this.translate({ id: 'aur.feedback.source.' + item.source }),
                      message,
                  },
              });
    }
    /** A signal read by this method makes template/computed callers reactive. */
    translate(descriptor: AurMessageDescriptor): string {
        identifier(descriptor.id);
        if (descriptor.count !== undefined && !Number.isFinite(descriptor.count))
            throw new Error('Invalid plural count');
        const language = this.language();
        const chain = [...new Set([language, new Intl.Locale(language).language, 'en'])];
        let resolved: Resolved | undefined;
        for (const candidate of chain) {
            resolved = this.messages().get(`${candidate}:${descriptor.id}`);
            if (resolved) break;
        }
        let text = resolved?.message ?? descriptor.fallback ?? `[${descriptor.id}]`;
        if (typeof text !== 'string') {
            if (
                descriptor.count !== undefined &&
                Intl.PluralRules.supportedLocalesOf(resolved!.language).length === 0
            )
                throw new Error('Plural rules unavailable for catalog language');
            const category =
                descriptor.count === undefined
                    ? 'other'
                    : new Intl.PluralRules(resolved!.language).select(descriptor.count);
            text = Object.hasOwn(text, category) ? text[category]! : text.other;
        }
        const parameters: Record<string, string | number | boolean> = Object.create(null);
        for (const [key, value] of dataEntries(descriptor.parameters ?? {})) {
            if (!['string', 'number', 'boolean'].includes(typeof value))
                throw new Error('Invalid message parameter');
            parameters[key] = value as string | number | boolean;
        }
        return text.replace(/\{([a-zA-Z_][a-zA-Z0-9_]*)\}/g, (token, key: string) => {
            if (key === 'count' && descriptor.count !== undefined) return String(descriptor.count);
            return Object.hasOwn(parameters, key) ? String(parameters[key]) : token;
        });
    }
    /** Use a callback to track reactive descriptors as well as language/catalog changes. */
    message(descriptor: AurMessageDescriptor | (() => AurMessageDescriptor)): Signal<string> {
        return computed(() =>
            this.translate(typeof descriptor === 'function' ? descriptor() : descriptor),
        );
    }
}

@Injectable({ providedIn: 'root' })
export class AurFormatter {
    private readonly i18n = inject(AurI18n);
    format(value: string, format: AurValueFormat): string {
        return formatAurValue(value, this.i18n.locale(), format);
    }
    value(
        value: string | (() => string),
        format: AurValueFormat | (() => AurValueFormat),
    ): Signal<string> {
        return computed(() =>
            this.format(
                typeof value === 'function' ? value() : value,
                typeof format === 'function' ? format() : format,
            ),
        );
    }
}

/** Configuration is copied when the provider is created; instances never share mutable state. */
export function provideAurI18n(options: AurI18nOptions = {}): Provider[] {
    const language = languageTag(options.language ?? 'en');
    const locale = canonical(options.locale ?? 'en-GB');
    const catalogs = (options.catalogs ?? []).map(snapshot);
    indexCatalogs([AUR_EN_CATALOG, AUR_ES_CATALOG, ...catalogs]);
    if (
        new Set(['aur.en', 'aur.es', ...catalogs.map((catalog) => catalog.id)]).size !==
        catalogs.length + 2
    )
        throw new Error('Catalog already registered');
    return [
        AurFormatter,
        {
            provide: AurI18n,
            useFactory: () => {
                const service = new AurI18n();
                service.setLanguage(language);
                service.setLocale(locale);
                for (const catalog of [...catalogs].sort((a, b) => a.priority! - b.priority!))
                    service.registerCatalog(catalog);
                return service;
            },
        },
    ];
}
