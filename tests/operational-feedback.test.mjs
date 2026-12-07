import assert from 'node:assert/strict';
import test from 'node:test';
import { projectOperationalFeedback } from '../out-tsc/tests/projects/ui-runtime/src/feedback/feedback-messages-projection.js';

const scopes = ['list-selection', 'list-loading', 'control-fallback', 'summary-status'];
test('operational feedback is immutable localized display text without validation origin or actions', () => {
    for (const scope of scopes) {
        const text = '  <em>Literal</em> — e\u0301  ';
        const view = projectOperationalFeedback(scope, text);
        assert.deepEqual(view, { scope, messages: [{ text }] });
        assert(Object.isFrozen(view));
        assert(Object.isFrozen(view.messages));
        assert(Object.isFrozen(view.messages[0]));
        assert.throws(() => {
            view.messages[0].text = 'changed';
        }, TypeError);
        assert.throws(() => {
            view.messages.push({ text: 'extra' });
        }, TypeError);
        const translated = projectOperationalFeedback(scope, 'Texto localizado');
        assert.equal(translated.messages[0].text, 'Texto localizado');
        assert.equal(view.messages[0].text, text);
    }
});
test('empty operational text has no synthetic message or validation source', () => {
    for (const scope of scopes) {
        const view = projectOperationalFeedback(scope, '');
        assert.deepEqual(view, { scope, messages: [] });
        assert(Object.isFrozen(view.messages));
    }
});
