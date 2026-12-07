/** SPDX-License-Identifier: Apache-2.0 */
import assert from 'node:assert/strict';
import test from 'node:test';
import { Injector, reflectComponentType } from '@angular/core';
import {
    AurFeedbackSummaryPresentation,
    AurFeedbackMessagesPresentation,
    ThemeRegistry,
    ThemeResolver,
    ThemeService,
    provideThemeRuntime,
} from '../out-tsc/tests/projects/ui-runtime/src/public-api.js';
import { FeedbackSummaryGate } from '../out-tsc/tests/projects/ui-runtime/src/feedback/feedback-summary-gate.js';
import {
    DEFAULT_THEME,
    FieldProbe,
    NonStandaloneProbe,
} from '../out-tsc/tests/tests/fixtures/theme-components.js';
import {
    SummaryProbe,
    ProjectingSummaryProbe,
    OutputSummaryProbe,
    NoFocusSummaryProbe,
} from '../out-tsc/tests/tests/fixtures/feedback-summary-presentations.js';

const theme = { id: 'external', cssClass: 'theme-external' };
const css = { id: 'css-only', cssClass: 'theme-css-only' };
test('interactive summary resolves independently through active, Default and neutral', () => {
    const injector = Injector.create({
        providers: provideThemeRuntime([
            { ...DEFAULT_THEME, components: { feedbackSummary: SummaryProbe } },
            { ...theme, components: { feedbackSummary: AurFeedbackSummaryPresentation } },
            css,
        ]),
    });
    const neutral = Injector.create({ providers: provideThemeRuntime([DEFAULT_THEME, css]) });
    try {
        const resolver = injector.get(ThemeResolver),
            service = injector.get(ThemeService);
        assert.equal(resolver.resolveComponent('feedbackSummary'), SummaryProbe);
        service.activate('external');
        assert.equal(resolver.resolveComponent('feedbackSummary'), AurFeedbackSummaryPresentation);
        assert.equal(
            resolver.resolveComponent('feedbackMessages'),
            AurFeedbackMessagesPresentation,
        );
        service.activate('css-only');
        assert.equal(resolver.resolveComponent('feedbackSummary'), SummaryProbe);
        assert.equal(
            neutral.get(ThemeResolver).resolveComponent('feedbackSummary'),
            AurFeedbackSummaryPresentation,
        );
        const mirror = reflectComponentType(AurFeedbackSummaryPresentation);
        assert.equal(mirror.isStandalone, true);
        assert.deepEqual(mirror.ngContentSelectors, []);
        assert.deepEqual(mirror.outputs, []);
    } finally {
        injector.destroy();
        neutral.destroy();
    }
});
test('registry rejects invalid interactive summary contracts and snapshots registration', () => {
    const components = { feedbackSummary: SummaryProbe };
    const registry = new ThemeRegistry([DEFAULT_THEME, { ...theme, components }]);
    components.feedbackSummary = AurFeedbackSummaryPresentation;
    assert.equal(registry.require('external').components.feedbackSummary, SummaryProbe);
    assert(Object.isFrozen(registry.require('external').components));
    for (const value of [
        undefined,
        null,
        {},
        FieldProbe,
        NonStandaloneProbe,
        ProjectingSummaryProbe,
        OutputSummaryProbe,
        NoFocusSummaryProbe,
        AurFeedbackMessagesPresentation,
    ]) {
        assert.throws(
            () =>
                new ThemeRegistry([
                    DEFAULT_THEME,
                    { ...theme, components: { feedbackSummary: value } },
                ]),
            /Invalid feedback summary presentation contract/,
        );
    }
    for (const invalid of [
        Object.create({ feedbackSummary: SummaryProbe }),
        Object.defineProperty({}, 'feedbackSummary', { value: SummaryProbe }),
        Object.defineProperty({}, 'feedbackSummary', {
            enumerable: true,
            get() {
                throw new Error('getter invoked');
            },
        }),
    ]) {
        assert.throws(
            () => new ThemeRegistry([DEFAULT_THEME, { ...theme, components: invalid }]),
            /Invalid feedback summary presentation contract/,
        );
    }
});
const item = (source, name, message = 'Same') => ({
    source,
    path: name === null ? [] : [{ kind: 'property', name }],
    message,
});
const labels = { label: 'Group', heading: 'Count', emptyText: 'Empty' };
const state = (feedback) => ({
    feedback,
    reveal: () => true,
    busy: false,
    heading: 'Summary',
    errors: labels,
    deferred: labels,
    firstInvalidLabel: 'First',
    text: (item) => item.message,
});
function fixture(feedback) {
    let current = state(feedback),
        implementation = SummaryProbe;
    const events = [];
    const gate = new FeedbackSummaryGate(
        (target) => events.push(target),
        () => gate.update(current, implementation),
    );
    return {
        events,
        gate,
        view: () => gate.update(current, implementation),
        set: (patch) => {
            current = { ...current, ...patch };
        },
        theme: (value) => {
            implementation = value;
        },
    };
}
test('projection is immutable, preserves duplicates and source, and never exposes paths or reveal', () => {
    const root = item('server', null),
        first = item('local', 'private-key'),
        pending = item('deferred', 'pending');
    const f = fixture([root, pending, first, first]);
    const view = f.view();
    assert.deepEqual(view.errors.items, [
        { id: 0, source: 'server', text: 'Same' },
        { id: 2, source: 'local', text: 'Same', action: 'item-2' },
        { id: 3, source: 'local', text: 'Same', action: 'item-3' },
    ]);
    assert.deepEqual(view.deferred.items, [
        { id: 1, source: 'deferred', text: 'Same', action: 'item-1' },
    ]);
    assert.deepEqual(view.firstInvalid, { label: 'First', enabled: true });
    assert(!JSON.stringify(view).includes('private-key'));
    assert(!Object.hasOwn(view, 'reveal'));
    assert(!Object.hasOwn(view, 'feedback'));
    assert(
        [
            view,
            view.errors,
            view.deferred,
            view.errors.items,
            view.deferred.items,
            view.firstInvalid,
            ...view.errors.items,
            ...view.deferred.items,
        ].every(Object.isFrozen),
    );
    assert.equal(view.request('item-0'), false);
    assert.equal(view.request('item-99'), false);
    assert.equal(view.request({}), false);
    assert.equal(view.request('item-1'), true);
    assert.equal(view.request('item-3'), true);
    assert.equal(view.request('first-invalid'), true);
    assert.deepEqual(f.events, [pending, first, 'first-invalid']);
    assert.equal(f.events[1], first);
});
test('root-only, deferred-only and missing reveal preserve visibility without inventing actions', () => {
    const f = fixture([item('server', null), item('deferred', 'pending')]);
    const root = f.view();
    assert.deepEqual(root.firstInvalid, { label: 'First', enabled: false });
    assert.equal(root.request('first-invalid'), false);
    f.set({ feedback: [item('deferred', 'pending')] });
    const deferred = f.view();
    assert.equal(deferred.firstInvalid, undefined);
    assert.equal(deferred.request('item-0'), true);
    f.set({ reveal: undefined });
    const noReveal = f.view();
    assert.equal(noReveal.deferred.items[0].action, undefined);
    assert.equal(noReveal.request('item-0'), false);
    assert.equal(deferred.request('item-0'), false);
});
test('translation retains admission; refresh rejects changed feedback, reveal, busy, retired mount and destroyed owner', () => {
    const entries = [item('local', 'private')];
    const f = fixture(entries);
    const en = f.view();
    f.set({ heading: 'Otro', text: () => 'Traducido' });
    const es = f.view();
    assert.equal(es.errors.items[0].text, 'Traducido');
    assert.equal(en.request('item-0'), true);
    assert.equal(es.request('item-0'), true);
    f.set({ busy: true });
    assert.equal(es.request('item-0'), false);
    const busy = f.view();
    f.set({ busy: false });
    assert.equal(busy.request('item-0'), false);
    assert.equal(en.request('item-0'), false);
    const idle = f.view();
    f.set({ feedback: [...entries] });
    assert.equal(idle.request('item-0'), false);
    const replacement = f.view();
    f.set({ reveal: () => false });
    assert.equal(replacement.request('item-0'), false);
    const reveal = f.view();
    f.theme(AurFeedbackSummaryPresentation);
    assert.equal(reveal.request('item-0'), false);
    const external = f.view();
    f.theme(SummaryProbe);
    f.view();
    assert.equal(external.request('item-0'), false);
    assert.equal(reveal.request('item-0'), false);
    const last = f.view();
    f.gate.destroy();
    assert.equal(last.request('item-0'), false);
    assert.equal(f.view(), undefined);
    assert.deepEqual(f.events, [entries[0], entries[0]]);
});
