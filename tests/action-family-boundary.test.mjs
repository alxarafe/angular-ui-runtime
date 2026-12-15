import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const read = (file) => readFileSync(`projects/ui-runtime/src/${file}`, 'utf8');

test('all neutral ordinary action buttons share one optional passive face without replacing the trigger', () => {
    const owners = {
        'form/form-actions-presentation.ts': 1,
        'grid/detail-actions-presentation.ts': 1,
        'grid/list-query-presentation.ts': 1,
        'grid/list-pagination-presentation.ts': 2,
        'grid/list-grid-body.ts': 1,
        'feedback/feedback-summary-presentation.ts': 2,
        'form/form-container-presentation.ts': 1,
        'editor/editor-value-presentation.ts': 2,
        'editor/presence-presentation.ts': 2,
    };
    for (const [path, count] of Object.entries(owners)) {
        const source = read(path);
        const buttons = [...source.matchAll(/<button\b[\s\S]*?<\/button>/g)];
        assert.equal(buttons.length, count, path);
        for (const [button] of buttons) {
            assert.match(button, /\(click\)=/, path);
            assert.match(button, /\*aurActionFace=/, path);
            assert.equal([...button.matchAll(/\*aurActionFace=/g)].length, 1, path);
        }
        assert.match(source, /imports:\s*\[\s*AurActionFace/, path);
    }
    const directive = read('theme/action-face.ts');
    assert.match(
        directive,
        /this\.navigation\(\)\s*\?\s*\['navigationFace', 'actionFace'\]\s*:\s*'actionFace'/,
    );
    assert(directive.includes('injectPresentationFamilyOverrides()'));
    assert(!directive.includes('new InjectionToken'));
    assert(!directive.includes('providers:'));
    assert(!directive.includes('output('));
    assert(!directive.includes('addEventListener'));
    assert.match(directive, /if\s*\(component\)\s*target\.createComponent/);
    assert(read('public-api.ts').includes('AurActionFace, AurPassiveFace, actionFaceId'));
});

test('snapshot-local feedback and composite editor identities are never guessed for action faces', () => {
    const feedback = read('feedback/feedback-summary-presentation.ts');
    assert.match(feedback, /\['feedback',\s*undefined,\s*'first-invalid'\]/);
    assert.match(feedback, /\['feedback',\s*undefined,\s*action\]/);
    const editor = read('editor/editor-value-presentation.ts');
    assert.match(editor, /surfaces\.length\s*===\s*1[\s\S]*?access\.id\s*:\s*undefined/);
    const face = read('theme/action-face.ts');
    assert.match(face, /owner === undefined \? undefined : actionFaceId\(type, owner, member\)/);
    assert(face.includes('JSON.stringify([type, owner, member])'));
});
