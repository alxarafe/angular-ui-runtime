import { provideAurI18n } from '@alxarafe/ui-runtime';
import assert from 'node:assert/strict';
import test from 'node:test';
import { Injector, runInInjectionContext, reflectComponentType } from '@angular/core';
import {
    ThemeRegistry,
    THEME_ARTIFACTS,
    provideThemeRuntime,
    ThemeResolver,
    ThemeService,
} from '@alxarafe/ui-runtime';
import {
    DEFAULT_THEME,
    DEFAULT_ARTIFACTS,
    DefaultEnumRenderer,
    DefaultNumberRenderer,
    DefaultPresencePresentation,
    DefaultMenuPresentation,
    DefaultMenuOverflowPresentation,
    DefaultFormActionsPresentation,
    DefaultFormGroupPresentation,
    DefaultFormSectionPresentation,
    DefaultFormTabsPresentation,
    DefaultFormBodyPresentation,
    DefaultListQueryPresentation,
    DefaultListPaginationPresentation,
    DefaultListGridBodyPresentation,
    DefaultDetailActionsPresentation,
    DefaultDetailGridBodyPresentation,
    DefaultFeedbackMessagesPresentation,
    DefaultFeedbackSummaryPresentation,
} from '../out-tests/src/public-api.js';

test('independent compiled default is complete and backs sparse and unknown selection', () => {
    assert.equal(new ThemeRegistry([DEFAULT_THEME]).all.length, 1);
    assert.deepEqual(Object.keys(DEFAULT_ARTIFACTS).sort(), [...THEME_ARTIFACTS].sort());
    const injector = Injector.create({
        providers: [
            provideAurI18n(),
            provideThemeRuntime([DEFAULT_THEME, { id: 'empty', cssClass: 'empty', overrides: {} }]),
        ],
    });
    try {
        const service = injector.get(ThemeService),
            resolver = injector.get(ThemeResolver);
        assert.equal(DEFAULT_THEME.components.presence, DefaultPresencePresentation);
        assert.equal(resolver.resolveComponent('presence'), DefaultPresencePresentation);
        assert.equal(DEFAULT_THEME.components.menu, DefaultMenuPresentation);
        assert.equal(resolver.resolveComponent('menu'), DefaultMenuPresentation);
        assert.equal(DEFAULT_THEME.components.menuOverflow, DefaultMenuOverflowPresentation);
        assert.equal(resolver.resolveComponent('menuOverflow'), DefaultMenuOverflowPresentation);
        assert.equal(DEFAULT_THEME.components.formActions, DefaultFormActionsPresentation);
        assert.equal(resolver.resolveComponent('formActions'), DefaultFormActionsPresentation);
        assert.equal(resolver.resolveComponent('formGroup'), DefaultFormGroupPresentation);
        assert.equal(resolver.resolveComponent('formSection'), DefaultFormSectionPresentation);
        assert.equal(DEFAULT_THEME.components.formTabs, DefaultFormTabsPresentation);
        assert.equal(resolver.resolveComponent('formTabs'), DefaultFormTabsPresentation);
        assert.equal(DEFAULT_THEME.components.formBody, DefaultFormBodyPresentation);
        assert.equal(resolver.resolveComponent('formBody'), DefaultFormBodyPresentation);
        assert.equal(DEFAULT_THEME.components.listQuery, DefaultListQueryPresentation);
        assert.equal(resolver.resolveComponent('listQuery'), DefaultListQueryPresentation);
        assert.equal(DEFAULT_THEME.components.listPagination, DefaultListPaginationPresentation);
        assert.equal(
            resolver.resolveComponent('listPagination'),
            DefaultListPaginationPresentation,
        );
        assert.equal(DEFAULT_THEME.components.listGridBody, DefaultListGridBodyPresentation);
        assert.equal(resolver.resolveComponent('listGridBody'), DefaultListGridBodyPresentation);
        for (const port of ['detailRowActions', 'detailCollectionActions']) {
            assert.equal(DEFAULT_THEME.components[port], DefaultDetailActionsPresentation);
            assert.equal(resolver.resolveComponent(port), DefaultDetailActionsPresentation);
        }
        assert.equal(DEFAULT_THEME.components.detailGridBody, DefaultDetailGridBodyPresentation);
        assert.equal(
            DEFAULT_THEME.components.feedbackMessages,
            DefaultFeedbackMessagesPresentation,
        );
        assert.equal(
            resolver.resolveComponent('feedbackMessages'),
            DefaultFeedbackMessagesPresentation,
        );
        assert.equal(
            resolver.resolveComponent('detailGridBody'),
            DefaultDetailGridBodyPresentation,
        );
        assert.equal(DEFAULT_THEME.components.feedbackSummary, DefaultFeedbackSummaryPresentation);
        assert.equal(
            resolver.resolveComponent('feedbackSummary'),
            DefaultFeedbackSummaryPresentation,
        );
        service.activate('empty');
        assert.equal(
            resolver.resolveComponent('feedbackSummary'),
            DefaultFeedbackSummaryPresentation,
        );
        assert.equal(
            resolver.resolveComponent('feedbackMessages'),
            DefaultFeedbackMessagesPresentation,
        );
        assert.equal(
            resolver.resolveComponent('detailGridBody'),
            DefaultDetailGridBodyPresentation,
        );
        for (const port of ['detailRowActions', 'detailCollectionActions'])
            assert.equal(resolver.resolveComponent(port), DefaultDetailActionsPresentation);
        assert.equal(resolver.resolveComponent('listGridBody'), DefaultListGridBodyPresentation);
        assert.equal(
            resolver.resolveComponent('listPagination'),
            DefaultListPaginationPresentation,
        );
        assert.equal(resolver.resolveComponent('listQuery'), DefaultListQueryPresentation);
        assert.equal(resolver.resolveComponent('formBody'), DefaultFormBodyPresentation);
        assert.equal(resolver.resolveComponent('formTabs'), DefaultFormTabsPresentation);
        assert.equal(resolver.resolveComponent('formActions'), DefaultFormActionsPresentation);
        assert.equal(resolver.resolveComponent('formGroup'), DefaultFormGroupPresentation);
        assert.equal(resolver.resolveComponent('formSection'), DefaultFormSectionPresentation);
        assert.equal(resolver.resolveComponent('menuOverflow'), DefaultMenuOverflowPresentation);
        assert.equal(resolver.resolveComponent('menu'), DefaultMenuPresentation);
        assert.equal(resolver.resolveComponent('presence'), DefaultPresencePresentation);
        for (const artifact of THEME_ARTIFACTS) {
            assert.equal(resolver.resolve(artifact), DEFAULT_ARTIFACTS[artifact]);
            const mirror = reflectComponentType(resolver.resolve(artifact));
            assert(mirror.isStandalone);
            if (artifact === 'field.PASSWORD') {
                assert.deepEqual(
                    mirror.inputs.map((input) => input.templateName),
                    ['context'],
                );
                assert.deepEqual(mirror.outputs, []);
                assert.deepEqual(mirror.ngContentSelectors, ['*']);
            } else if (artifact.startsWith('field.')) {
                assert(mirror.inputs.some((input) => input.templateName === 'context'));
                assert(mirror.outputs.some((output) => output.templateName === 'valueChange'));
            }
        }
        assert.equal(service.activate('missing'), false);
        assert.equal(service.current().id, 'default');
    } finally {
        injector.destroy();
    }
});

test('ENUM distinguishes null, empty and sentinel-looking strings and rejects invalid indexes', () => {
    const injector = Injector.create({ providers: [provideAurI18n()] });
    try {
        const renderer = runInInjectionContext(injector, () => new DefaultEnumRenderer());
        // Unit seam for method semantics; real Angular context bindings are tested in Chromium.
        const context = { id: 'enum', label: 'Enum', value: null, choices: ['', 'Not set', '0'] };
        Object.defineProperty(renderer, 'context', { value: () => context });
        const received = [];
        renderer.valueChange.subscribe((value) => received.push(value));
        for (const index of [0, 1, 2, 3, -1, 50]) renderer.selectIndex(index);
        assert.deepEqual(received, [null, '', 'Not set', '0']);
        context.disabled = true;
        renderer.selectIndex(1);
        context.disabled = false;
        context.readOnly = true;
        renderer.selectIndex(1);
        assert.equal(received.length, 4);
    } finally {
        injector.destroy();
    }
});

test('lossless ENUM placeholder never emits and explicit indexed choices retain exact text', () => {
    const injector = Injector.create({ providers: [provideAurI18n()] });
    try {
        for (const input of [
            { kind: 'absent' },
            { kind: 'value', value: null },
            { kind: 'value', value: 'UNKNOWN' },
            { kind: 'raw', text: 'OPEN' },
            { kind: 'raw', text: 'invalid\ud800' },
        ]) {
            const renderer = runInInjectionContext(injector, () => new DefaultEnumRenderer());
            const context = {
                id: 'enum',
                label: 'Enum',
                value: null,
                documentInput: input,
                choices: ['', ' spaced ', 'e\u0301', 'é'],
            };
            Object.defineProperty(renderer, 'context', { value: () => context });
            const received = [];
            renderer.valueChange.subscribe((value) => received.push(value));
            assert(renderer.placeholder().length);
            renderer.selectIndex(0);
            assert.deepEqual(received, []);
            for (const index of [1, 2, 3, 4]) renderer.selectIndex(index);
            assert.deepEqual(received, context.choices);
            assert.deepEqual(context.documentInput, input);
            context.readOnly = true;
            renderer.selectIndex(1);
            context.readOnly = false;
            context.disabled = true;
            renderer.selectIndex(1);
            assert.equal(received.length, context.choices.length);
        }
    } finally {
        injector.destroy();
    }
});
test('paged choices use exact IDs, ignore stale DOM options and suppress busy or blocked edits', () => {
    const injector = Injector.create({ providers: [provideAurI18n()] });
    try {
        const renderer = runInInjectionContext(injector, () => new DefaultEnumRenderer());
        const context = {
            id: 'choice',
            label: 'Choice',
            value: '',
            selector: {
                options: [
                    { value: '', label: 'Same' },
                    { value: 'opaque /?#', label: 'Same' },
                ],
                previous: false,
                next: true,
            },
        };
        Object.defineProperty(renderer, 'context', { value: () => context });
        const values = [];
        renderer.valueChange.subscribe((value) => values.push(value));
        const select = (value) => renderer.selectChoice({ selectedOptions: [{ value }] });
        select('');
        select('opaque /?#');
        assert.deepEqual(values, ['', 'opaque /?#']);
        context.selector = { ...context.selector, options: [{ value: 'new', label: 'New' }] };
        select('opaque /?#');
        context.selector.busy = true;
        select('new');
        context.selector.busy = false;
        context.disabled = true;
        select('new');
        context.disabled = false;
        context.readOnly = true;
        select('new');
        assert.equal(values.length, 2);
        assert.equal(context.value, '');
    } finally {
        injector.destroy();
    }
});

test('the canonical INTEGER renderer keeps exact strings and null without numeric coercion', () => {
    const injector = Injector.create({ providers: [provideAurI18n()] });
    try {
        const renderer = runInInjectionContext(injector, () => new DefaultNumberRenderer());
        const context = { id: 'n', label: 'Number', value: null };
        Object.defineProperty(renderer, 'context', { value: () => context });
        const received = [];
        renderer.valueChange.subscribe((value) => received.push(value));
        const values = [
            '-1',
            '1',
            '0',
            '-128',
            '127',
            '255',
            '-32768',
            '32767',
            '65535',
            '-2147483648',
            '2147483647',
            '4294967295',
            '-9223372036854775808',
            '9223372036854775807',
            '18446744073709551615',
            '9007199254740993',
            '-',
            '007',
            '1e3',
            '12.5',
            '9007199254740993.123456789',
            null,
        ];
        for (const value of values) renderer.update(value);
        assert.deepEqual(received, values);
        context.disabled = true;
        renderer.update('999');
        context.disabled = false;
        context.readOnly = true;
        renderer.update('999');
        assert.deepEqual(received, values);
    } finally {
        injector.destroy();
    }
});

test('number renderers keep their original dependency boundary without an i18n provider', () => {
    const injector = Injector.create({ providers: [] });
    try {
        const renderer = runInInjectionContext(injector, () => new DefaultNumberRenderer());
        Object.defineProperty(renderer, 'context', {
            value: () => ({
                id: 'number',
                label: 'Number',
                value: '18446744073709551615.000000001',
            }),
        });
        assert.equal(renderer.text(), '18446744073709551615.000000001');
    } finally {
        injector.destroy();
    }
});
