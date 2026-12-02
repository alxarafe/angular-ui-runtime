/** SPDX-License-Identifier: Apache-2.0 */
import { Injectable, computed, signal, type Provider, type Signal } from '@angular/core';

export type AurPluralCategory = 'zero' | 'one' | 'two' | 'few' | 'many' | 'other';
export type AurMessage =
    string | Readonly<Partial<Record<AurPluralCategory, string>> & { other: string }>;
export type AurMessageParameters = Readonly<Record<string, string | number | boolean>>;
export interface AurMessageDescriptor {
    readonly id: string;
    readonly parameters?: AurMessageParameters;
    /** Cardinal plural operand; also available as the named parameter "count". */
    readonly count?: number;
    /** English plain-text fallback, used only after the English catalog. */
    readonly fallback?: string;
}
export interface AurCatalog {
    /** Stable owner identity; update replaces this registration atomically. */
    readonly id: string;
    readonly namespace: string;
    readonly language: string;
    readonly messages: Readonly<Record<string, AurMessage>>;
    readonly priority?: number;
    /** Local message keys this layer explicitly permits itself to override. */
    readonly overrides?: readonly string[];
}
export interface AurI18nOptions {
    readonly language?: string;
    readonly locale?: string;
    readonly catalogs?: readonly AurCatalog[];
}

const categories = new Set(['zero', 'one', 'two', 'few', 'many', 'other']);
const keyPattern = /^[a-zA-Z][a-zA-Z0-9_-]*(?:\.[a-zA-Z][a-zA-Z0-9_-]*)*$/;
function identifier(value: string): void {
    if (typeof value !== 'string' || !keyPattern.test(value))
        throw new Error('Invalid i18n identifier');
}
function canonical(value: string): string {
    if (typeof value !== 'string' || !value) throw new Error('Invalid language or locale');
    return Intl.getCanonicalLocales(value)[0]!;
}
function languageTag(value: string): string {
    return new Intl.Locale(canonical(value)).baseName;
}
function snapshot(catalog: AurCatalog): AurCatalog {
    identifier(catalog.id);
    identifier(catalog.namespace);
    const priority = catalog.priority ?? 0;
    if (!Number.isSafeInteger(priority)) throw new Error('Invalid catalog priority');
    if (
        !catalog.messages ||
        typeof catalog.messages !== 'object' ||
        Array.isArray(catalog.messages)
    )
        throw new Error('Invalid catalog messages');
    const messages: Record<string, AurMessage> = Object.create(null);
    for (const [key, message] of Object.entries(catalog.messages)) {
        identifier(key);
        if (typeof message === 'string') messages[key] = message;
        else {
            if (
                !message ||
                typeof message !== 'object' ||
                Array.isArray(message) ||
                !Object.hasOwn(message, 'other') ||
                typeof message.other !== 'string' ||
                Object.entries(message).some(
                    ([category, text]) => !categories.has(category) || typeof text !== 'string',
                )
            )
                throw new Error('Invalid plural message');
            messages[key] = Object.freeze({ ...message });
        }
    }
    const overrides = [...(catalog.overrides ?? [])];
    if (new Set(overrides).size !== overrides.length) throw new Error('Duplicate override key');
    for (const key of overrides) {
        identifier(key);
        if (!Object.hasOwn(messages, key)) throw new Error('Override must name a supplied message');
    }
    return Object.freeze({
        id: catalog.id,
        namespace: catalog.namespace,
        language: languageTag(catalog.language),
        priority,
        messages: Object.freeze(messages),
        overrides: Object.freeze(overrides),
    });
}

/** Representative infrastructure messages only; these catalogs are intentionally incomplete. */
export const AUR_EN_CATALOG: AurCatalog = snapshot({
    id: 'aur.en',
    namespace: 'aur',
    language: 'en',
    priority: -100,
    messages: {
        'i18n.greeting': 'Hello, {name}.',
        'i18n.items': { one: '{count} item', other: '{count} items' },
    },
});
export const AUR_ES_CATALOG: AurCatalog = snapshot({
    id: 'aur.es',
    namespace: 'aur',
    language: 'es',
    priority: -100,
    messages: {
        'i18n.greeting': 'Hola, {name}.',
        'i18n.items': { one: '{count} elemento', other: '{count} elementos' },
    },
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
        if (this.catalogs().some((item) => item.id === catalog.id))
            throw new Error('Catalog already registered');
        this.commit([...this.catalogs(), snapshot(catalog)]);
    }
    updateCatalog(catalog: AurCatalog): void {
        if (!this.catalogs().some((item) => item.id === catalog.id))
            throw new Error('Unknown catalog registration');
        this.commit(
            this.catalogs().map((item) => (item.id === catalog.id ? snapshot(catalog) : item)),
        );
    }
    private commit(catalogs: readonly AurCatalog[]): void {
        indexCatalogs(catalogs);
        this.catalogs.set(Object.freeze([...catalogs]));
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
            const category =
                descriptor.count === undefined
                    ? 'other'
                    : new Intl.PluralRules(resolved!.language).select(descriptor.count);
            text = text[category] ?? text.other;
        }
        const parameters = descriptor.parameters ?? {};
        return text.replace(/\{([a-zA-Z][a-zA-Z0-9_]*)\}/g, (token, key: string) => {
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
