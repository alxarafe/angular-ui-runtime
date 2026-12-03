import assert from 'node:assert/strict';
import test from 'node:test';
import { createEnvironmentInjector, computed, signal } from '@angular/core';
import {
    AurI18n,
    provideAurI18n,
    AUR_EN_CATALOG,
} from '../out-tsc/tests/projects/ui-runtime/src/public-api.js';

const catalog = (id, language, messages, extra = {}) => ({
    id,
    language,
    namespace: 'test',
    messages,
    ...extra,
});
function instance(options) {
    const injector = createEnvironmentInjector(provideAurI18n(options));
    return { injector, service: injector.get(AurI18n) };
}

test('default public service and reactive language/locale are independent', () => {
    const { injector, service } = instance();
    try {
        assert.equal(AurI18n.ɵprov.providedIn, 'root');
        assert.equal(service.language(), 'en');
        assert.equal(service.locale(), 'en-GB');
        const greeting = computed(() =>
            service.translate({ id: 'aur.i18n.greeting', parameters: { name: 'Álvaro' } }),
        );
        assert.equal(greeting(), 'Hello, Álvaro.');
        service.setLocale('ES-es');
        service.setLanguage('ES-mx');
        assert.equal(service.language(), 'es-MX');
        assert.equal(service.locale(), 'es-ES');
        assert.equal(greeting(), 'Hola, Álvaro.');
        service.setLanguage('en');
        assert.equal(service.locale(), 'es-ES');
        assert.throws(() => service.setLanguage('not_a_tag'));
        assert.throws(() => service.setLocale(''));
        assert.equal(service.language(), 'en');
    } finally {
        injector.destroy();
    }
});

test('exact, base, English, explicit fallback and unknown key resolution', () => {
    const { injector, service } = instance({
        language: 'es-mx',
        catalogs: [
            catalog('base', 'es', { base: 'base', exact: 'base exact' }),
            catalog('regional', 'ES-mx', { exact: 'regional' }),
            catalog('english', 'en', { english: 'English' }),
        ],
    });
    try {
        assert.equal(service.translate({ id: 'test.exact' }), 'regional');
        assert.equal(service.translate({ id: 'test.base' }), 'base');
        assert.equal(service.translate({ id: 'test.english', fallback: 'ignored' }), 'English');
        service.setLanguage('zu-ZA');
        assert.equal(service.translate({ id: 'test.english' }), 'English');
        assert.equal(
            service.translate({
                id: 'test.missing',
                fallback: 'Fallback {name}',
                parameters: { name: '李' },
            }),
            'Fallback 李',
        );
        assert.equal(service.translate({ id: 'test.missing' }), '[test.missing]');
    } finally {
        injector.destroy();
    }
});

test('dynamic registrations and atomic replacement invalidate existing message signals', () => {
    const { injector, service } = instance();
    try {
        const text = service.message({ id: 'test.dynamic' });
        assert.equal(text(), '[test.dynamic]');
        service.registerCatalog(catalog('dynamic', 'en', { dynamic: 'first', removed: 'old' }));
        assert.equal(text(), 'first');
        service.updateCatalog(catalog('dynamic', 'en', { dynamic: 'second' }));
        assert.equal(text(), 'second');
        assert.equal(service.translate({ id: 'test.removed' }), '[test.removed]');
        assert.throws(
            () => service.registerCatalog(catalog('dynamic', 'es', {})),
            /already registered/,
        );
        assert.throws(() => service.updateCatalog(catalog('absent', 'en', {})), /Unknown/);
    } finally {
        injector.destroy();
    }
});

test('partial layers and explicit overrides have deterministic precedence in either order', () => {
    const base = catalog('base', 'en', { shared: 'base', untouched: 'untouched' });
    const extension = catalog('extension', 'en', { extra: 'extra' });
    const override = catalog(
        'override',
        'en',
        { shared: 'override' },
        { priority: 10, overrides: ['shared'] },
    );
    for (const catalogs of [
        [base, extension, override],
        [override, extension, base],
    ]) {
        const { injector, service } = instance({ catalogs });
        try {
            assert.equal(service.translate({ id: 'test.shared' }), 'override');
            assert.equal(service.translate({ id: 'test.untouched' }), 'untouched');
            assert.equal(service.translate({ id: 'test.extra' }), 'extra');
            assert.throws(
                () =>
                    service.registerCatalog(
                        catalog('collision', 'en', { shared: 'bad' }, { priority: 20 }),
                    ),
                /collision/,
            );
            assert.throws(
                () =>
                    service.registerCatalog(
                        catalog(
                            'tie',
                            'en',
                            { shared: 'bad' },
                            { priority: 10, overrides: ['shared'] },
                        ),
                    ),
                /collision/,
            );
            assert.throws(() => service.updateCatalog({ ...override, overrides: [] }), /collision/);
            assert.equal(service.translate({ id: 'test.shared' }), 'override');
        } finally {
            injector.destroy();
        }
    }
});

test('registration and provider configuration snapshot caller-owned messages and plural branches', () => {
    const plural = { one: 'one', other: 'other' };
    const messages = { immutable: plural };
    const supplied = catalog('immutable', 'en', messages);
    const providers = provideAurI18n({ catalogs: [supplied] });
    plural.one = 'mutated';
    messages.immutable = 'mutated';
    supplied.language = 'es';
    const injector = createEnvironmentInjector(providers);
    const service = injector.get(AurI18n);
    try {
        assert.equal(service.translate({ id: 'test.immutable', count: 1 }), 'one');
        const dynamic = catalog('dynamic', 'en', { dynamic: { other: 'safe' } });
        service.registerCatalog(dynamic);
        dynamic.messages.dynamic.other = 'unsafe';
        assert.equal(service.translate({ id: 'test.dynamic', count: 2 }), 'safe');
        assert(Object.isFrozen(AUR_EN_CATALOG.messages['i18n.items']));
    } finally {
        injector.destroy();
    }
});

test('named interpolation reorders and repeats Unicode without recursive evaluation or HTML handling', () => {
    const { injector, service } = instance({
        catalogs: [
            catalog('parameters', 'en', {
                text: '{second}: {first} {first} {missing}',
            }),
        ],
    });
    try {
        assert.equal(
            service.translate({
                id: 'test.text',
                parameters: { first: 'ñ李{second}', second: '<b>🙂</b>' },
            }),
            '<b>🙂</b>: ñ李{second} ñ李{second} {missing}',
        );
        assert.equal(
            service.translate({
                id: 'test.text',
                parameters: Object.create({ first: 'inherited' }),
            }),
            '{second}: {first} {first} {missing}',
        );
    } finally {
        injector.destroy();
    }
});

test('cardinal plurals use the resolved catalog language, all categories and a required other branch', () => {
    const branches = {
        zero: 'zero',
        one: 'one',
        two: 'two',
        few: 'few',
        many: 'many',
        other: 'other',
    };
    const { injector, service } = instance({
        catalogs: [
            catalog('arabic', 'ar', { plural: branches }),
            catalog('english', 'en', { fallback: { one: 'English one', other: 'English other' } }),
        ],
    });
    try {
        for (const [language, singular, plural] of [
            ['en', '1 item', '2 items'],
            ['es', '1 elemento', '2 elementos'],
        ]) {
            service.setLanguage(language);
            assert.equal(service.translate({ id: 'aur.i18n.items', count: 1 }), singular);
            assert.equal(service.translate({ id: 'aur.i18n.items', count: 2 }), plural);
        }
        service.setLocale('en-GB');
        service.setLanguage('ar-EG');
        for (const [count, expected] of [
            [0, 'zero'],
            [1, 'one'],
            [2, 'two'],
            [3, 'few'],
            [11, 'many'],
            [100, 'other'],
        ]) {
            assert.equal(service.translate({ id: 'test.plural', count }), expected);
        }
        assert.equal(service.translate({ id: 'test.plural' }), 'other');
        assert.equal(service.translate({ id: 'test.fallback', count: 0 }), 'English other');
        service.setLanguage('fr'); // French zero is one; the resolved English catalog must still use other.
        assert.equal(service.translate({ id: 'test.fallback', count: 0 }), 'English other');
        assert.throws(() => service.translate({ id: 'test.plural', count: NaN }));
        assert.throws(() =>
            service.registerCatalog(catalog('invalid', 'en', { invalid: { one: 'one' } })),
        );
        assert.throws(() =>
            service.registerCatalog(
                catalog('invalid', 'en', { invalid: { other: 'other', bogus: 'bad' } }),
            ),
        );
    } finally {
        injector.destroy();
    }
});

test('local providers isolate language, locale and catalog changes from their parent injector', () => {
    const parent = createEnvironmentInjector(provideAurI18n({ language: 'es', locale: 'es-ES' }));
    const child = createEnvironmentInjector(provideAurI18n(), parent);
    try {
        const a = parent.get(AurI18n),
            b = child.get(AurI18n);
        assert.notEqual(a, b);
        b.setLanguage('ar');
        b.setLocale('ar-EG');
        b.registerCatalog(catalog('child', 'en', { child: 'child' }));
        assert.equal(a.language(), 'es');
        assert.equal(a.locale(), 'es-ES');
        assert.equal(a.translate({ id: 'test.child' }), '[test.child]');
    } finally {
        child.destroy();
        parent.destroy();
    }
});

test('runtime overrides are explicit, locale extensions normalize and descriptor callbacks track parameters', () => {
    const { injector, service } = instance({ locale: 'EN-gb-u-nu-latn' });
    try {
        const name = signal('Ada');
        const greeting = service.message(() => ({
            id: 'aur.i18n.greeting',
            parameters: { name: name() },
        }));
        assert.equal(service.locale(), 'en-GB-u-nu-latn');
        service.setLanguage('EN-gb-u-nu-latn');
        assert.equal(service.language(), 'en-GB');
        assert.equal(greeting(), 'Hello, Ada.');
        name.set('李');
        assert.equal(greeting(), 'Hello, 李.');
        const override = {
            id: 'application.en',
            namespace: 'aur',
            language: 'en',
            priority: 10,
            messages: { 'i18n.greeting': 'Welcome {name}' },
        };
        assert.throws(() => service.registerCatalog(override), /collision/);
        service.registerCatalog({ ...override, overrides: ['i18n.greeting'] });
        assert.equal(greeting(), 'Welcome 李');
        service.setLanguage('es');
        assert.equal(greeting(), 'Hola, 李.');
    } finally {
        injector.destroy();
    }
});

test('invalid configuration and registrations fail without publishing partial state', () => {
    assert.throws(() => provideAurI18n({ language: 'bad_tag' }));
    assert.throws(() =>
        provideAurI18n({
            catalogs: [catalog('duplicate', 'en', {}), catalog('duplicate', 'es', {})],
        }),
    );
    const { injector, service } = instance();
    try {
        for (const invalid of [
            catalog('invalid', 'en', { text: 'bad' }, { priority: 0.5 }),
            catalog('invalid', 'bad_tag', { text: 'bad' }),
            catalog('invalid', 'en', { text: 'bad' }, { overrides: ['missing'] }),
            catalog('invalid', 'en', { text: 'bad' }, { overrides: ['text', 'text'] }),
            catalog('invalid', 'en', { text: 'bad' }, { namespace: 'bad namespace' }),
        ])
            assert.throws(() => service.registerCatalog(invalid));
        assert.equal(service.translate({ id: 'test.text' }), '[test.text]');
        service.registerCatalog(catalog('invalid', 'en', { text: '' }));
        assert.equal(service.translate({ id: 'test.text' }), '');
        assert.equal(service.translate({ id: 'test.missing', fallback: '' }), '');
    } finally {
        injector.destroy();
    }
});

test('plural snapshots retain non-enumerable data and never read inherited branches', () => {
    const { injector, service } = instance();
    const previous = Object.getOwnPropertyDescriptor(Object.prototype, 'one');
    try {
        const plural = Object.defineProperty({}, 'other', { value: 'safe other' });
        service.registerCatalog(catalog('hidden', 'en', { hidden: plural }));
        assert.equal(service.translate({ id: 'test.hidden', count: 2 }), 'safe other');
        Object.defineProperty(Object.prototype, 'one', {
            value: 'inherited poison',
            configurable: true,
        });
        assert.equal(service.translate({ id: 'test.hidden', count: 1 }), 'safe other');
    } finally {
        if (previous) Object.defineProperty(Object.prototype, 'one', previous);
        else delete Object.prototype.one;
        injector.destroy();
    }
});

test('catalog symbols and accessor messages reject atomically without evaluating getters', () => {
    const { injector, service } = instance();
    let reads = 0;
    try {
        service.registerCatalog(catalog('stable', 'en', { text: 'stable' }));
        const text = service.message({ id: 'test.text' });
        assert.equal(text(), 'stable');
        const accessor = Object.defineProperty({}, 'other', {
            enumerable: true,
            get() {
                reads++;
                return 'unsafe';
            },
        });
        for (const messages of [
            { text: { other: 'bad', [Symbol('hidden')]: { mutable: true } } },
            { text: accessor },
            Object.defineProperty({}, 'text', {
                enumerable: true,
                get() {
                    reads++;
                    return 'unsafe';
                },
            }),
        ]) {
            assert.throws(() => service.updateCatalog(catalog('stable', 'en', messages)));
            assert.equal(text(), 'stable');
        }
        assert.equal(reads, 0);
    } finally {
        injector.destroy();
    }
});

test('special named parameters are own primitive data and replacement syntax stays literal', () => {
    const { injector, service } = instance({
        catalogs: [
            catalog('special', 'en', {
                special: '{__proto__}|{constructor}|{toString}|{_name}|{name}|{count}',
            }),
        ],
    });
    try {
        const parameters = Object.assign(Object.create(null), {
            constructor: 'constructor',
            toString: '$&',
            _name: 'ñ',
            name: '$1',
        });
        parameters.__proto__ = 'prototype';
        assert.equal(
            service.translate({ id: 'test.special', parameters, count: 0 }),
            'prototype|constructor|$&|ñ|$1|0',
        );
        let executed = false;
        assert.throws(() =>
            service.translate({
                id: 'test.special',
                parameters: {
                    name: {
                        toString() {
                            executed = true;
                            return 'bad';
                        },
                    },
                },
            }),
        );
        assert.equal(executed, false);
        const accessor = Object.defineProperty({}, 'name', {
            get() {
                executed = true;
                return 'bad';
            },
        });
        assert.throws(() => service.translate({ id: 'test.special', parameters: accessor }));
        assert.equal(executed, false);
    } finally {
        injector.destroy();
    }
});

test('late script-region catalogs reactively replace fallbacks and failed relocation preserves all keys', () => {
    const { injector, service } = instance({
        language: 'ZH-hant-tw',
        locale: 'EN-gb-u-nu-latn',
        catalogs: [catalog('fallback', 'en', { text: 'English' })],
    });
    try {
        assert.equal(service.language(), 'zh-Hant-TW');
        const text = service.message({ id: 'test.text' });
        assert.equal(text(), 'English');
        service.registerCatalog(catalog('base', 'zh', { text: '中文' }));
        assert.equal(text(), '中文');
        service.registerCatalog(catalog('script', 'zh-Hant', { text: 'script only' }));
        assert.equal(text(), '中文'); // Contract: exact variant, then bare language.
        service.registerCatalog(catalog('region', 'zh-hant-tw', { text: '繁體中文' }));
        assert.equal(text(), '繁體中文');
        assert.throws(() =>
            service.updateCatalog(
                catalog('region', 'zh', { text: 'collision', added: 'must not leak' }),
            ),
        );
        assert.equal(text(), '繁體中文');
        assert.equal(service.translate({ id: 'test.added' }), '[test.added]');
        assert.equal(service.locale(), 'en-GB-u-nu-latn');
    } finally {
        injector.destroy();
    }
});

test('dynamic precedence is independent of registration order, including namespace boundaries', () => {
    const lower = catalog('lower', 'en', { 'nested.text': 'lower' });
    const higher = catalog(
        'higher',
        'en',
        { text: 'higher' },
        { namespace: 'test.nested', priority: 10, overrides: ['text'] },
    );
    for (const sequence of [
        [lower, higher],
        [higher, lower],
    ]) {
        const { injector, service } = instance();
        try {
            for (const entry of sequence) service.registerCatalog(entry);
            assert.equal(service.translate({ id: 'test.nested.text' }), 'higher');
            assert.throws(() =>
                service.registerCatalog(
                    catalog(
                        'tie',
                        'en',
                        { 'nested.text': 'tie' },
                        { priority: 10, overrides: ['nested.text'] },
                    ),
                ),
            );
            assert.equal(service.translate({ id: 'test.nested.text' }), 'higher');
        } finally {
            injector.destroy();
        }
    }
});

test('pure descriptor producers have no Angular runtime imports and retain public compatibility', async () => {
    const { readFileSync } = await import('node:fs');
    const emitted = readFileSync('out-tsc/tests/tests/fixtures/i18n-descriptor.js', 'utf8');
    assert.doesNotMatch(emitted, /\bimport\b/);
    const { validationMessage } =
        await import('../out-tsc/tests/tests/fixtures/i18n-descriptor.js');
    const { injector, service } = instance();
    try {
        assert.equal(service.translate(validationMessage(3)), 'Minimum 3 for Quantity.');
        const contracts = readFileSync('projects/ui-runtime/src/i18n/contracts.ts', 'utf8');
        assert.doesNotMatch(contracts, /@angular|from\s+['"]/);
    } finally {
        injector.destroy();
    }
});

test('unsupported plural languages never silently adopt the host language rules', () => {
    assert.deepEqual(Intl.PluralRules.supportedLocalesOf('zz'), []);
    const { injector, service } = instance({ language: 'zz' });
    try {
        service.registerCatalog(catalog('unknown', 'zz', { text: 'Valid plain text' }));
        const text = service.message({ id: 'test.text' });
        assert.equal(text(), 'Valid plain text');
        service.updateCatalog(catalog('unknown', 'zz', { text: { other: 'Explicit other' } }));
        assert.equal(text(), 'Explicit other');
        assert.throws(
            () => service.translate({ id: 'test.text', count: 2 }),
            /Plural rules unavailable/,
        );
        assert.equal(service.translate({ id: 'aur.i18n.items', count: 2 }), '2 items');
    } finally {
        injector.destroy();
    }
});

test('semantic identifiers reject terminal line breaks rather than accepting a partial regex match', () => {
    const { injector, service } = instance();
    try {
        for (const suffix of ['\n', '\r', '\r\n', '\u2028', '\u2029']) {
            assert.throws(() =>
                service.registerCatalog(catalog('invalid' + suffix, 'en', { text: 'bad' })),
            );
            assert.throws(() =>
                service.registerCatalog(
                    catalog('invalid', 'en', { text: 'bad' }, { namespace: 'test' + suffix }),
                ),
            );
            assert.throws(() =>
                service.registerCatalog(catalog('invalid', 'en', { ['text' + suffix]: 'bad' })),
            );
            assert.throws(() => service.translate({ id: 'test.text' + suffix }));
        }
        service.registerCatalog(catalog('invalid', 'en', { text: 'valid after rejection' }));
        assert.equal(service.translate({ id: 'test.text' }), 'valid after rejection');
    } finally {
        injector.destroy();
    }
});

test('limited Intl data never prevents importing AUR or translating plain text', async () => {
    const supported = Intl.PluralRules.supportedLocalesOf;
    try {
        Intl.PluralRules.supportedLocalesOf = () => [];
        const { AurI18n: IsolatedI18n } =
            await import('../out-tsc/tests/projects/ui-runtime/src/i18n/i18n.js?limited-intl');
        const service = new IsolatedI18n();
        assert.equal(
            service.translate({ id: 'aur.i18n.greeting', parameters: { name: 'Ada' } }),
            'Hello, Ada.',
        );
        service.setLanguage('es');
        assert.equal(
            service.translate({ id: 'aur.i18n.greeting', parameters: { name: 'Ada' } }),
            'Hola, Ada.',
        );
        assert.equal(service.translate({ id: 'aur.i18n.items' }), '{count} elementos');
        assert.throws(
            () => service.translate({ id: 'aur.i18n.items', count: 2 }),
            /Plural rules unavailable/,
        );
    } finally {
        Intl.PluralRules.supportedLocalesOf = supported;
    }
});

test('consumer French configuration is partial, isolated and uses named French plural messages', () => {
    const { injector, service } = instance({
        language: 'fr',
        locale: 'fr-FR',
        catalogs: [
            catalog('consumer.fr', 'fr', {
                selected: { one: '{name}: {count} commande', other: '{name}: {count} commandes' },
            }),
        ],
    });
    const other = instance();
    try {
        assert.equal(
            service.translate({ id: 'test.selected', count: 0, parameters: { name: 'Ada' } }),
            'Ada: 0 commande',
        );
        assert.equal(
            service.translate({ id: 'test.selected', count: 2, parameters: { name: 'Ada' } }),
            'Ada: 2 commandes',
        );
        assert.equal(service.translate({ id: 'aur.menu.more' }), 'More menus');
        assert.equal(other.service.translate({ id: 'test.selected' }), '[test.selected]');
        for (const [language, locale] of [
            ['en', 'es-ES'],
            ['es', 'en-GB'],
            ['fr', 'fr-FR'],
            ['en', 'hi-IN'],
        ]) {
            service.setLanguage(language);
            service.setLocale(locale);
            assert.equal(service.language(), language);
            assert.equal(service.locale(), locale);
        }
    } finally {
        injector.destroy();
        other.injector.destroy();
    }
});
