import test from 'node:test';
import assert from 'node:assert/strict';
import {
    DocumentSession,
    createDocumentState,
    bindDocumentEditor as bind,
    presentDocumentEditor,
    updateFormInteraction,
    FormComposition,
} from '../out-tsc/tests/projects/ui-runtime/src/public-api.js';
import { observeUserBlur } from '../out-tsc/tests/projects/ui-runtime/src/structure/user-interaction.js';
const p = (name) => ({ kind: 'property', name });
const path = (name) => [p(name)];
const cell = (key) => [p('rows'), { kind: 'row', key }, p('value')];
const field = (input) => ({ kind: 'field', equality: { type: 'exact' }, input });
const strict = {
    kind: 'field',
    definition: {
        type: 'STRING',
        required: true,
        nullable: false,
        constraints: { minimumLength: 3 },
    },
};
const value = (text) => field({ kind: 'value', value: text });
function bindDocumentEditor(session, options) {
    const snapshot = bind(session, options);
    return options.presentation
        ? presentDocumentEditor(snapshot, options.definition, options.presentation)
        : snapshot;
}
function fixture() {
    const session = new DocumentSession(
        createDocumentState({
            kind: 'object',
            properties: {
                header: value(''),
                absent: field({ kind: 'absent' }),
                nullable: value(null),
                raw: value(''),
                deferred: value('yes'),
                definition: value(''),
                rows: {
                    kind: 'collection',
                    ordered: true,
                    allowAdd: true,
                    allowRemove: true,
                    allowReorder: true,
                    rows: ['a', 'b'].map((key) => ({
                        key,
                        value: { kind: 'object', properties: { value: value('') } },
                    })),
                },
            },
        }),
    );
    session.change({ kind: 'field', path: path('raw'), input: { kind: 'raw', text: '' } });
    const plan = {
        kind: 'object',
        properties: {
            ...Object.fromEntries(
                ['header', 'absent', 'nullable', 'raw'].map((id) => [id, strict]),
            ),
            deferred: {
                ...strict,
                definition: {
                    ...strict.definition,
                    constraints: { pattern: { dialect: 'server', source: '.*' } },
                },
            },
            definition: {
                ...strict,
                definition: { ...strict.definition, constraints: { minimumLength: -1 } },
            },
            rows: { kind: 'collection', row: { kind: 'object', properties: { value: strict } } },
        },
    };
    const definition = {
        id: 'qa',
        label: 'QA',
        fields: ['header', 'absent', 'nullable', 'raw', 'deferred', 'definition'].map((id) => ({
            id,
            path: path(id),
            artifact: 'field.STRING',
        })),
        collections: [{ id: 'rows', path: path('rows') }],
    };
    return {
        session,
        options: {
            definition,
            plan,
            fields: Object.fromEntries(definition.fields.map(({ id }) => [id, { id, label: id }])),
            collections: {
                rows: {
                    label: 'Rows',
                    columns: [
                        { id: 'value', field: 'value', label: 'Value', artifact: 'field.STRING' },
                    ],
                },
            },
        },
    };
}
test('local message delay preserves authoritative invalid state, full summary, definition and deferred evidence', () => {
    const { session, options } = fixture();
    const before = session.state,
        original = bindDocumentEditor(session, options);
    options.presentation = { localErrors: 'touched-or-submitted' };
    const delayed = bindDocumentEditor(session, options);
    const projected = presentDocumentEditor(original, options.definition, options.presentation);
    assert.equal(projected.feedback, original.feedback);
    assert.equal(projected.validation, original.validation);
    assert.deepEqual(delayed.validation, original.validation);
    assert.deepEqual(delayed.feedback, original.feedback);
    for (const id of ['header', 'absent', 'nullable', 'raw']) {
        assert(original.contexts[id].feedback.some((text) => text.startsWith('local:')));
        assert.deepEqual(delayed.contexts[id].feedback, []);
        assert.equal(delayed.contexts[id].invalid, true);
        assert.deepEqual(delayed.contexts[id].interaction, { touched: false, submitted: false });
        assert.deepEqual(delayed.contexts[id].documentInput, original.contexts[id].documentInput);
    }
    assert(delayed.contexts.definition.feedback.some((text) => text.startsWith('definition:')));
    assert(delayed.contexts.deferred.feedback.some((text) => text.startsWith('deferred:')));
    assert.equal(delayed.contexts.deferred.invalid, false);
    assert.equal(delayed.collectionContexts.rows.message, undefined);
    assert.equal(delayed.collectionContexts.rows.rows[0].message, undefined);
    assert.equal(session.state, before);
});
test('visual transitions use stable typed paths, retain navigation, and explicitly forget removed/recreated row lifetimes', () => {
    const { session, options } = fixture();
    let state = {
        selectedTab: 'details',
        sections: [{ tabId: 'details', sectionId: 'one', collapsed: false }],
    };
    state = updateFormInteraction(state, { kind: 'touch', path: path('header') });
    state = updateFormInteraction(state, { kind: 'touch', path: cell('a') });
    assert.equal(updateFormInteraction(state, { kind: 'touch', path: cell('a') }), state);
    const bound = () =>
        bindDocumentEditor(session, {
            ...options,
            presentation: { localErrors: 'touched-or-submitted', viewState: state },
        });
    session.change({ kind: 'move-row', path: path('rows'), key: 'b', before: 'a' });
    assert.deepEqual(
        bound().collectionContexts.rows.rows.map((row) => [
            row.key,
            row.contexts.value.interaction.touched,
        ]),
        [
            ['b', false],
            ['a', true],
        ],
    );
    state = updateFormInteraction(state, {
        kind: 'forget',
        path: [p('rows'), { kind: 'row', key: 'a' }],
    });
    session.change({ kind: 'remove-row', path: path('rows'), key: 'a' });
    session.change({
        kind: 'add-row',
        path: path('rows'),
        row: { key: 'a', value: { kind: 'object', properties: { value: value('') } } },
    });
    assert.equal(bound().collectionContexts.rows.rows[1].contexts.value.interaction.touched, false);
    assert.equal(bound().contexts.header.interaction.touched, true);
    state = updateFormInteraction(state, { kind: 'submit' });
    assert(bound().contexts.raw.feedback.some((text) => text.startsWith('local:')));
    state = updateFormInteraction(state, { kind: 'reset' });
    assert.equal(state.selectedTab, 'details');
    assert.equal(state.sections[0].collapsed, false);
    assert.deepEqual(state.touchedPaths, []);
    assert.equal(state.submitted, false);
    assert.equal(bound().contexts.header.interaction.touched, false);
});
test('server errors survive delayed local text and submission policy never changes save eligibility', () => {
    const { session, options } = fixture();
    const relaxed = {
        kind: 'field',
        definition: { type: 'STRING', required: false, nullable: true },
    };
    const plan = {
        kind: 'object',
        properties: {
            ...Object.fromEntries(options.definition.fields.map(({ id }) => [id, relaxed])),
            rows: { kind: 'collection', row: { kind: 'object', properties: { value: relaxed } } },
        },
    };
    const submission = session.submit(plan).submission;
    session.resolve(submission, {
        kind: 'rejected',
        reason: 'validation',
        issues: [{ path: path('header'), code: 'qa', message: 'Server error' }],
    });
    const before = session.state,
        save = session.save;
    options.presentation = { localErrors: 'touched-or-submitted' };
    const delayed = bindDocumentEditor(session, options);
    assert.deepEqual(delayed.contexts.header.feedback, ['server: Server error']);
    options.presentation.viewState = updateFormInteraction({}, { kind: 'submit' });
    const submitted = bindDocumentEditor(session, options);
    assert(submitted.contexts.header.feedback.some((text) => text.startsWith('local:')));
    assert(submitted.contexts.header.feedback.includes('server: Server error'));
    assert.deepEqual(submitted.validation, delayed.validation);
    assert.equal(session.state, before);
    assert.equal(session.save, save);
    assert.equal(session.submit(options.plan).kind, 'blocked');
});
test('touched survives valid correction/repeated raw edits; always-visible default is unchanged', () => {
    const { session, options } = fixture();
    options.presentation = {
        localErrors: 'touched-or-submitted',
        viewState: updateFormInteraction({}, { kind: 'touch', path: path('header') }),
    };
    for (const input of [
        { kind: 'value', value: null },
        { kind: 'absent' },
        { kind: 'value', value: '' },
        { kind: 'raw', text: '' },
        { kind: 'raw', text: 'yes' },
        { kind: 'raw', text: '' },
    ]) {
        session.change({ kind: 'field', path: path('header'), input });
        const bound = bindDocumentEditor(session, options);
        assert.deepEqual(bound.contexts.header.documentInput, input);
        assert.equal(bound.contexts.header.interaction.touched, true);
        assert.equal(
            bound.contexts.header.invalid,
            !(input.kind === 'raw' && input.text === 'yes'),
        );
    }
    delete options.presentation;
    const legacy = bindDocumentEditor(session, options);
    assert.equal(legacy.contexts.header.interaction, undefined);
    assert(legacy.contexts.header.feedback.some((text) => text.startsWith('local:')));
});
test('blur evidence requires a native Tab departure or completed pointer action and cleans up listeners', () => {
    const listeners = new Map(),
        input = {},
        outside = {};
    const document = {
        activeElement: input,
        addEventListener: (type, fn) => listeners.set(type, fn),
        removeEventListener: (type) => listeners.delete(type),
    };
    let blur,
        captures = 0,
        commits = 0;
    const root = {
        ownerDocument: document,
        contains: (node) => node === input,
        addEventListener: (_, fn) => {
            blur = fn;
        },
        removeEventListener: () => {
            blur = undefined;
        },
    };
    const close = observeUserBlur(root, () => {
        captures++;
        return () => {
            commits++;
        };
    });
    const event = { target: input, relatedTarget: outside, isTrusted: true };
    blur(event);
    assert.equal(commits, 0);
    listeners.get('keydown')({ target: input, key: 'Tab', isTrusted: false });
    blur(event);
    assert.equal(commits, 0);
    listeners.get('keydown')({ target: input, key: 'Tab', isTrusted: true });
    blur(event);
    assert.equal(commits, 1);
    listeners.get('pointerdown')({ target: outside, isTrusted: true });
    blur(event);
    assert.equal(captures, 2);
    assert.equal(commits, 1);
    listeners.get('click')({ isTrusted: true });
    assert.equal(commits, 2);
    listeners.get('pointerdown')({ target: outside, isTrusted: true });
    blur(event);
    listeners.get('pointercancel')();
    listeners.get('click')({ isTrusted: true });
    assert.equal(commits, 2);
    listeners.get('click')({ isTrusted: true });
    assert.equal(commits, 2);
    close();
    assert.equal(listeners.size, 0);
    assert.equal(blur, undefined);
});

test('header reveal skips disabled contexts and auxiliary buttons before focusing the actual draft', () => {
    const origin = {},
        document = { activeElement: origin };
    const closest = (selector) => {
        if (selector === 'aur-form-field') return wrapper;
        if (selector === 'aur-form') return root;
        return null;
    };
    const action = {
        tagName: 'BUTTON',
        id: 'auxiliary',
        ownerDocument: document,
        closest,
        focus() {
            document.activeElement = this;
        },
    };
    const draft = {
        tagName: 'TEXTAREA',
        id: 'native-draft',
        ownerDocument: document,
        closest,
        focus() {
            document.activeElement = this;
        },
    };
    const context = { id: 'native', disabled: true };
    let result;
    const wrapper = {
        dataset: { aurField: 'one' },
        closest,
        querySelectorAll: () => [action, draft],
    };
    const root = { querySelectorAll: () => [wrapper] };
    const field = { id: 'one', path: path('one'), artifact: 'field.STRING' };
    const form = {
        definition: () => ({ id: 'form', label: 'Form', fields: [field] }),
        composition: () => ({ unplaced: [field], tabs: [] }),
        boundContexts: () => ({ one: context }),
        root: { nativeElement: root },
        scheduleFocus: (focus, current) => {
            result = current() && focus();
        },
    };
    assert.equal(
        FormComposition.prototype.revealHeader.call(form, path('one'), () => true),
        true,
    );
    assert.equal(result, false);
    assert.equal(document.activeElement, origin);
    context.disabled = false;
    assert.equal(
        FormComposition.prototype.revealHeader.call(form, path('one'), () => true),
        true,
    );
    assert.equal(result, true);
    assert.equal(document.activeElement, draft);
});
