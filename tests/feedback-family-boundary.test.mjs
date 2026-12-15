import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const read = (file) => readFileSync(`projects/ui-runtime/src/${file}`, 'utf8');

test('passive text, action and navigation share one mount and resolver without semantic ownership', () => {
    const source = read('theme/action-face.ts');
    assert.equal([...source.matchAll(/resolvePresentationSlot\(/g)].length, 1);
    assert.equal([...source.matchAll(/createComponent\(/g)].length, 1);
    assert.equal([...source.matchAll(/createEmbeddedView\(/g)].length, 1);
    assert.equal([...source.matchAll(/mountPassiveFace\(\(\) =>/g)].length, 2);
    assert.equal([...source.matchAll(/injectPresentationFamilyOverrides\(\)/g)].length, 1);
    assert(!source.includes('new InjectionToken'));
    assert(!source.includes('providers:'));
    assert(!source.includes('output('));
    assert(read('public-api.ts').includes('AurPassiveFace'));
});

test('compatible passive feedback regions keep existing semantic nodes and do not invent instance IDs', () => {
    const messages = read('feedback/feedback-messages-presentation.ts');
    assert.equal([...messages.matchAll(/\*aurPassiveFace=/g)].length, 2);
    assert.equal(
        [
            ...messages.matchAll(
                /\[\s*\[\s*'feedbackFace',\s*'textFace'\s*\],\s*context\(\)\.scope\s*\]/g,
            ),
        ].length,
        2,
    );
    assert.match(messages, /@if \(message\.text\)/);
    assert.match(messages, /@if \(joinedText\(\)\)/);
    // Do not introduce template whitespace into a decorated inline caption.
    assert.match(messages, />\{\{ message\.text \}\}<\/ng-container>/);
    assert.match(messages, />\{\{ joinedText\(\) \}\}<\/ng-container>/);
    const summary = read('feedback/feedback-summary-presentation.ts');
    assert.equal([...summary.matchAll(/\*aurPassiveFace=/g)].length, 4);
    for (const [button] of summary.matchAll(/<button\b[\s\S]*?<\/button>/g)) {
        assert.match(button, /\*aurActionFace=/);
        assert(!button.includes('*aurPassiveFace='));
    }
    const presence = read('editor/presence-presentation.ts');
    assert.match(
        presence,
        /\[\s*\[\s*'feedbackFace',\s*'textFace'\s*\],\s*'presence-'\s*\+\s*context\(\)\.state,\s*context\(\)\.access\.id\s*,?\s*\]/,
    );
    const text = read('form/form-text-presentation.ts');
    assert.match(text, /\[\s*'textFace',\s*context\(\)\.scope\s*\]/);
    assert(!text.includes('feedbackFace'));
    for (const owner of [messages, summary, presence, text]) {
        assert(owner.includes('AurPassiveFace'));
        assert(!owner.includes('providers:'));
    }
});
