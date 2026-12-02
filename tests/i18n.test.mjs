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
