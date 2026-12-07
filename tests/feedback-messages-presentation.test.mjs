/** SPDX-License-Identifier: Apache-2.0 */
import assert from 'node:assert/strict';
import test from 'node:test';
import { Injector, reflectComponentType } from '@angular/core';
import {
    AurFeedbackMessagesPresentation,
    AurI18n,
    ThemeRegistry,
    ThemeResolver,
    ThemeService,
    provideAurI18n,
    provideThemeRuntime,
    THEME_ARTIFACTS,
    EDITOR_KEYS,
} from '../out-tsc/tests/projects/ui-runtime/src/public-api.js';
import { projectFeedbackMessages } from '../out-tsc/tests/projects/ui-runtime/src/feedback/feedback-messages-projection.js';
import {
    DEFAULT_THEME,
    FieldProbe,
    NonStandaloneProbe,
    StructureProbe,
} from '../out-tsc/tests/tests/fixtures/theme-components.js';
import {
    ActiveFeedbackMessagesProbe,
    AliasedFeedbackMessagesProbe,
    FeedbackMessagesProbe,
    ProjectingFeedbackMessagesProbe,
} from '../out-tsc/tests/tests/fixtures/feedback-messages-presentations.js';

const external = { id: 'external', cssClass: 'theme-external' };
const css = { id: 'css-only', cssClass: 'theme-css-only' };

test('passive feedback resolves independently through active, Default and neutral', () => {
    const injector = Injector.create({
        providers: provideThemeRuntime([
            { ...DEFAULT_THEME, components: { feedbackMessages: FeedbackMessagesProbe } },
            { ...external, components: { feedbackMessages: AurFeedbackMessagesPresentation } },
            css,
        ]),
    });
    const neutral = Injector.create({ providers: provideThemeRuntime([DEFAULT_THEME, css]) });
    try {
        const resolver = injector.get(ThemeResolver);
        const service = injector.get(ThemeService);
        const ports = ['form', 'presence', 'listGridBody', 'detailGridBody'];
        const previous = ports.map((port) => resolver.resolveComponent(port));
        assert.equal(resolver.resolveComponent('feedbackMessages'), FeedbackMessagesProbe);
        assert.equal(service.activate('external'), true);
        assert.equal(
            resolver.resolveComponent('feedbackMessages'),
            AurFeedbackMessagesPresentation,
        );
        assert.equal(neutral.get(ThemeService).current().id, 'default');
        assert.equal(service.activate('css-only'), true);
        assert.equal(resolver.resolveComponent('feedbackMessages'), FeedbackMessagesProbe);
        assert.equal(service.activate('unknown'), false);
        assert.equal(resolver.resolveComponent('feedbackMessages'), FeedbackMessagesProbe);
        assert.deepEqual(
            ports.map((port) => resolver.resolveComponent(port)),
            previous,
        );
        neutral.get(ThemeService).activate('css-only');
        assert.equal(
            neutral.get(ThemeResolver).resolveComponent('feedbackMessages'),
            AurFeedbackMessagesPresentation,
        );
        assert.equal(THEME_ARTIFACTS.length, 14);
        assert.equal(EDITOR_KEYS.length, 13);
        const mirror = reflectComponentType(AurFeedbackMessagesPresentation);
        assert.equal(mirror.isStandalone, true);
        assert.deepEqual(mirror.ngContentSelectors, []);
        assert.deepEqual(mirror.outputs, []);
    } finally {
        injector.destroy();
        neutral.destroy();
    }
});

test('passive feedback registry snapshots and rejects malformed or active contracts', () => {
    const components = { feedbackMessages: FeedbackMessagesProbe };
    const registry = new ThemeRegistry([DEFAULT_THEME, { ...external, components }]);
    components.feedbackMessages = AurFeedbackMessagesPresentation;
    assert.equal(registry.require('external').components.feedbackMessages, FeedbackMessagesProbe);
    assert(Object.isFrozen(registry.require('external').components));
    assert.deepEqual(registry.require('default').components, {});
    assert.equal(
        new ThemeRegistry(registry.all).require('external').components.feedbackMessages,
        FeedbackMessagesProbe,
    );
    for (const value of [
        undefined,
        null,
        {},
        FieldProbe,
        StructureProbe,
        NonStandaloneProbe,
        ProjectingFeedbackMessagesProbe,
        ActiveFeedbackMessagesProbe,
        AliasedFeedbackMessagesProbe,
    ]) {
        assert.throws(
            () =>
                new ThemeRegistry([
                    DEFAULT_THEME,
                    { ...external, components: { feedbackMessages: value } },
                ]),
            /Invalid feedback messages presentation contract/,
        );
    }
    for (const invalid of [
        Object.create({ feedbackMessages: FeedbackMessagesProbe }),
        Object.defineProperty({}, 'feedbackMessages', { value: FeedbackMessagesProbe }),
        Object.defineProperty({}, 'feedbackMessages', {
            enumerable: true,
            get() {
                throw new Error('getter invoked');
            },
        }),
    ]) {
        assert.throws(
            () => new ThemeRegistry([DEFAULT_THEME, { ...external, components: invalid }]),
            /Invalid feedback messages presentation contract/,
        );
    }
});

test('projection preserves order, duplicates, literal text and semantic precedence', () => {
    const legacy = ['literal', '', 'literal'];
    const semantic = [
        { message: 'same', source: 'server' },
        { message: 'same', source: 'local' },
        { message: 'same', source: 'local' },
        { message: 'no source' },
    ];
    const translate = (message) => message.message;
    for (const scope of ['field', 'row', 'collection']) {
        const view = projectFeedbackMessages(scope, semantic, legacy, translate);
        assert.deepEqual(view, {
            scope,
            messages: [
                { text: 'same', source: 'server' },
                { text: 'same', source: 'local' },
                { text: 'same', source: 'local' },
                { text: 'no source' },
            ],
        });
        assert(Object.isFrozen(view));
        assert(Object.isFrozen(view.messages));
        assert(view.messages.every(Object.isFrozen));
        assert.deepEqual(projectFeedbackMessages(scope, [], legacy, translate).messages, []);
        assert.deepEqual(
            projectFeedbackMessages(scope, undefined, legacy, translate).messages,
            legacy.map((text) => ({ text })),
        );
    }
    const view = projectFeedbackMessages('field', semantic, legacy, translate);
    semantic[0].message = 'changed';
    assert.equal(view.messages[0].text, 'same');
    const literal = projectFeedbackMessages('field', undefined, legacy, translate);
    legacy[0] = 'changed';
    assert.equal(literal.messages[0].text, 'literal');
});

test('projection delegates semantic translation and never translates legacy text', () => {
    const injector = Injector.create({ providers: provideAurI18n({ language: 'en' }) });
    try {
        const i18n = injector.get(AurI18n);
        const semantic = [
            {
                message: 'English fallback',
                messageDescriptor: { id: 'aur.feedback.authoritativePending' },
                source: 'deferred',
            },
            { message: 'Consumer literal' },
        ];
        const project = () =>
            projectFeedbackMessages('field', semantic, undefined, (message) =>
                i18n.feedback(message),
            );
        const en = project();
        assert.equal(en.messages[0].text, i18n.feedback(semantic[0]));
        i18n.setLanguage('es');
        const es = project();
        assert.equal(es.messages[0].text, i18n.feedback(semantic[0]));
        assert.notEqual(es.messages[0].text, en.messages[0].text);
        assert.deepEqual(es.messages[1], { text: 'Consumer literal' });
        assert.deepEqual(
            projectFeedbackMessages('field', undefined, ['aur.feedback.label'], () => {
                throw new Error('Legacy text must not be translated');
            }).messages,
            [{ text: 'aur.feedback.label' }],
        );
    } finally {
        injector.destroy();
    }
});
