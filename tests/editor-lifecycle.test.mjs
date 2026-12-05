import assert from 'node:assert/strict';
import test from 'node:test';
import {
    DocumentSession,
    createDocumentState,
    bindDocumentEditor,
    presentDocumentEditor,
    createEditorBindingIdentity,
} from '../out-tsc/tests/projects/ui-runtime/src/public-api.js';
import { EditorLifecycle } from '../out-tsc/tests/projects/ui-runtime/src/editor/editor-lifecycle.js';
import { fieldEditsBlocked } from '../out-tsc/tests/projects/ui-runtime/src/editor/input-behavior.js';
import { DocumentInput } from '../out-tsc/tests/projects/ui-runtime/src/editor/document-input.js';

const prop = (name) => ({ kind: 'property', name });
const path = [prop('text')];
const field = () => ({
    kind: 'field',
    equality: { type: 'exact' },
    input: { kind: 'value', value: 'old' },
});
const row = (key) => ({ key, value: { kind: 'object', properties: { text: field() } } });
function fixture() {
    const document = {
        kind: 'object',
        properties: {
            text: field(),
            rows: {
                kind: 'collection',
                ordered: true,
                allowAdd: true,
                allowRemove: true,
                allowReorder: true,
                rows: [row('a'), row('b')],
            },
        },
    };
    const definition = {
        id: 'editor',
        label: 'Editor',
        fields: [{ id: 'text', path, artifact: 'field.STRING' }],
        collections: [{ id: 'rows', path: [prop('rows')] }],
    };
    const string = {
        kind: 'field',
        definition: { type: 'STRING', required: false, nullable: true },
    };
    const options = {
        definition,
        plan: {
            kind: 'object',
            properties: {
                text: string,
                rows: { kind: 'collection', row: { kind: 'object', properties: { text: string } } },
            },
        },
        fields: { text: { id: 'text', label: 'Text' } },
        collections: {
            rows: {
                label: 'Rows',
                columns: [{ id: 'text', field: 'text', label: 'Text', artifact: 'field.STRING' }],
            },
        },
    };
    return { session: new DocumentSession(createDocumentState(document)), options };
}
const header = (session, options) => bindDocumentEditor(session, options).contexts.text;
const cell = (session, options, key) =>
    bindDocumentEditor(session, options).collectionContexts.rows.rows.find((row) => row.key === key)
        .contexts.text;

test('binding identity survives rapid input, feedback, language labels, presentation and keyed reorder', () => {
    const { session, options } = fixture();
    const initial = header(session, options),
        a = cell(session, options, 'a'),
        b = cell(session, options, 'b');
    assert.ok(Object.isFrozen(initial.editingIdentity));
    const lifecycle = new EditorLifecycle();
    const implementation = {};
    const captured = lifecycle.update(initial, 'text', implementation);
    for (const text of ['1', '1e', '1e-', '9007199254740993.000000001']) {
        session.change({ kind: 'field', path, input: { kind: 'raw', text } });
        options.fields.text = { id: 'text', label: 'Texto', feedback: ['New feedback'] };
        const current = header(session, options);
        assert.equal(current.editingIdentity, initial.editingIdentity);
        assert.equal(lifecycle.update(current, 'text', implementation), captured);
        assert.equal(lifecycle.accepts(captured, captured, current), true);
    }
    const presented = presentDocumentEditor(
        bindDocumentEditor(session, options),
        options.definition,
        { localErrors: 'touched-or-submitted', viewState: { touchedPaths: [path] } },
    );
    assert.equal(presented.contexts.text.editingIdentity, initial.editingIdentity);
    session.change({ kind: 'move-row', path: [prop('rows')], key: 'b', before: 'a' });
    assert.equal(cell(session, options, 'a').editingIdentity, a.editingIdentity);
    assert.equal(cell(session, options, 'b').editingIdentity, b.editingIdentity);
});

test('same IDs in another session are different bindings and cancelled discard retains identity', async () => {
    const { session, options } = fixture();
    const initial = header(session, options);
    const other = fixture().session;
    const lifecycle = new EditorLifecycle(),
        implementation = {};
    const captured = lifecycle.update(initial, 'text', implementation);
    const replacement = header(other, options);
    const current = lifecycle.update(replacement, 'text', implementation);
    assert.notEqual(current.binding, captured.binding);
    assert.notEqual(current.mount, captured.mount);
    assert.equal(lifecycle.accepts(captured, current, replacement), false);
    session.change({ kind: 'field', path, input: { kind: 'raw', text: 'dirty' } });
    assert.equal(await session.requestDiscard('cancel', async () => false), 'cancelled');
    assert.equal(header(session, options).editingIdentity, initial.editingIdentity);
    assert.equal(await session.requestDiscard('discard', async () => true), 'allowed');
    assert.equal(fieldEditsBlocked(initial), true, 'retired even before context refresh');
    assert.notEqual(header(session, options).editingIdentity, initial.editingIdentity);
});

test('remove/readd without an intermediate binding retires only that row and its nested targets', () => {
    const { session, options } = fixture();
    const initial = cell(session, options, 'a'),
        survivor = cell(session, options, 'b');
    const root = header(session, options);
    session.change({ kind: 'remove-row', path: [prop('rows')], key: 'a' });
    session.change({ kind: 'add-row', path: [prop('rows')], row: row('a') });
    assert.equal(fieldEditsBlocked(initial), true);
    assert.notEqual(cell(session, options, 'a').editingIdentity, initial.editingIdentity);
    assert.equal(cell(session, options, 'b').editingIdentity, survivor.editingIdentity);
    assert.equal(header(session, options).editingIdentity, root.editingIdentity);
});

test('accepted document replacement retires old bindings; rejected save preserves them', () => {
    const { session, options } = fixture();
    const initial = header(session, options);
    const first = session.submit(options.plan).submission;
    session.resolve(first, { kind: 'rejected', reason: 'transport' });
    assert.equal(header(session, options).editingIdentity, initial.editingIdentity);
    const second = session.submit(options.plan).submission;
    session.resolve(second, { kind: 'accepted', document: second.document });
    assert.equal(fieldEditsBlocked(initial), true);
    assert.notEqual(header(session, options).editingIdentity, initial.editingIdentity);
});

test('deferred edits and paging capture binding/mount/surface references, including ABA options', async () => {
    const lifecycle = new EditorLifecycle(),
        implementation = {};
    let context = {
        id: 'same',
        label: 'Same',
        value: '',
        editingIdentity: createEditorBindingIdentity(),
        selector: { options: [{ value: '01', label: 'One' }], previous: false, next: true },
    };
    const update = () => lifecycle.update(context, 'same-path', implementation);
    const original = update();
    const events = [];
    const queue = (stamp) => async (kind) => {
        await Promise.resolve();
        if (lifecycle.accepts(stamp, update(), context)) events.push(kind);
    };
    const pending = queue(original);
    context = {
        ...context,
        selector: { ...context.selector, options: [{ value: 'other', label: 'Other' }] },
    };
    const changed = update();
    assert.equal(changed.binding, original.binding);
    assert.equal(changed.mount, original.mount);
    assert.notEqual(changed.surface, original.surface);
    context = {
        ...context,
        selector: { ...context.selector, options: [{ value: '01', label: 'Uno' }] },
    };
    const returned = update();
    assert.notEqual(returned.surface, original.surface);
    await pending('edit');
    await pending('page');
    assert.deepEqual(events, []);
    const live = queue(returned);
    context = { ...context, label: 'Otro', value: 'new input', feedback: ['Feedback'] };
    await live('edit');
    await live('edit');
    await live('page');
    assert.deepEqual(events, ['edit', 'edit', 'page']);
    const busySource = update();
    context = { ...context, selector: { ...context.selector, busy: true } };
    await queue(busySource)('page');
    assert.equal(events.length, 3);
    const mounted = update();
    const replaced = lifecycle.update(context, 'same-path', {});
    assert.equal(replaced.binding, mounted.binding);
    assert.notEqual(replaced.mount, mounted.mount);
    assert.equal(lifecycle.accepts(mounted, replaced, context), false);
    lifecycle.destroy();
    assert.equal(lifecycle.accepts(replaced, replaced, context), false);
});

test('manual legacy contexts remain usable; optional identity compares by reference only', () => {
    const lifecycle = new EditorLifecycle(),
        component = {};
    const legacy = { id: 'manual', label: 'Manual', value: null };
    const initial = lifecycle.update(legacy, 'path', component);
    assert.equal(lifecycle.update({ ...legacy }, 'path', component), initial);
    assert.equal(fieldEditsBlocked(legacy), false);
    const first = createEditorBindingIdentity(),
        second = createEditorBindingIdentity();
    assert.deepEqual(first, second);
    assert.notEqual(first, second);
    const captured = lifecycle.update({ ...legacy, editingIdentity: first }, 'path', component);
    const current = lifecycle.update({ ...legacy, editingIdentity: second }, 'path', component);
    assert.equal(
        lifecycle.accepts(captured, current, { ...legacy, editingIdentity: second }),
        false,
    );
});

test('retired document contexts suppress native edit and pagination entry points before refresh', async () => {
    const { session, options } = fixture();
    const context = header(session, options);
    session.change({ kind: 'field', path, input: { kind: 'raw', text: 'dirty' } });
    await session.requestDiscard('discard', async () => true);
    const events = [];
    const probe = Object.create(DocumentInput.prototype);
    Object.assign(probe, {
        context: () => ({ ...context, selector: { next: true } }),
        editChange: { emit: (value) => events.push(value) },
        pageChange: { emit: (value) => events.push(value) },
    });
    probe.type({ target: { value: 'late' } });
    probe.pageRequest('next');
    assert.deepEqual(events, []);
});
