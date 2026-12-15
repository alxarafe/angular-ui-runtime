import assert from 'node:assert/strict';
import test from 'node:test';
import {
    AUR_EN_CATALOG,
    AUR_ES_CATALOG,
    DocumentSession,
    bindDocumentEditor,
    createDocumentState,
    presentDocumentEditor,
    validateDocument,
} from '../out-tsc/tests/projects/ui-runtime/src/public-api.js';

const prop = (name) => ({ kind: 'property', name });
const row = (key) => ({ kind: 'row', key });
const titlePath = [prop('title')];
const linesPath = [prop('lines')];
const value = (text) => ({
    kind: 'field',
    equality: { type: 'exact' },
    input: { kind: 'value', value: text },
});
const object = (properties) => ({ kind: 'object', properties });
const field = (constraints) => ({
    kind: 'field',
    definition: {
        type: 'STRING',
        required: true,
        nullable: false,
        ...(constraints ? { constraints } : {}),
    },
});
const plan = object({
    title: field(),
    lines: { kind: 'collection', row: object({ text: field() }) },
});
const options = {
    plan,
    definition: {
        id: 'document',
        label: 'Document',
        fields: [{ id: 'title', path: titlePath, artifact: 'field.STRING' }],
        collections: [{ id: 'lines', path: linesPath }],
    },
    fields: { title: { id: 'title', label: 'Title' } },
    collections: {
        lines: {
            label: 'Lines',
            columns: [{ id: 'text', field: 'text', label: 'Text', artifact: 'field.STRING' }],
        },
    },
};
const model = () =>
    object({
        title: value('Draft'),
        lines: {
            kind: 'collection',
            ordered: true,
            allowAdd: true,
            allowRemove: true,
            allowReorder: true,
            rows: ['a', 'b'].map((key) => ({ key, value: object({ text: value('Line ' + key) }) })),
        },
    });
const issue = (path, code = 'rule') => ({
    source: 'application',
    code: 'application:' + code,
    path,
    message: 'Rule failed',
});
const editTitle = (session, text) =>
    session.change({ kind: 'field', path: titlePath, input: { kind: 'value', value: text } });

test('application issues at field, row, collection and root block submit and use existing feedback', () => {
    const paths = [titlePath, [...linesPath, row('a')], linesPath, []];
    const session = new DocumentSession(createDocumentState(model()), () =>
        paths.map((path, i) => issue(path, String(i))),
    );
    const before = session.state;
    const snapshot = bindDocumentEditor(session, options);
    assert.equal(snapshot.validation.state, 'invalid');
    assert.deepEqual(
        snapshot.feedback.map((item) => item.path),
        paths,
    );
    assert(snapshot.feedback.every((item) => item.source === 'application'));
    assert.equal(snapshot.contexts.title.invalid, true);
    assert.equal(snapshot.contexts.title.feedbackMessages[0].source, 'application');
    assert.equal(
        snapshot.collectionContexts.lines.rows[0].feedbackMessages[0].source,
        'application',
    );
    assert.equal(snapshot.collectionContexts.lines.rows[1].feedbackMessages, undefined);
    assert.equal(snapshot.collectionContexts.lines.feedbackMessages.length, 2);
    const projected = presentDocumentEditor(snapshot, options.definition, {
        localErrors: 'touched-or-submitted',
    });
    assert(projected.contexts.title.feedbackMessages.length);
    const result = session.submit(plan);
    assert.equal(result.kind, 'blocked');
    assert.equal(result.validation.state, 'invalid');
    assert.deepEqual(result.validation.issues, snapshot.validation.issues);
    assert.equal(session.state, before);
    assert.equal(session.locked, false);
});

test('the same configured evaluator is called again on the current draft before submit', () => {
    let calls = 0;
    const session = new DocumentSession(createDocumentState(model()), (document, local) => {
        calls++;
        assert(Object.isFrozen(document));
        assert(Object.isFrozen(local));
        return document.properties.title.input.value === 'Allowed' ? [] : [issue(titlePath)];
    });
    assert.equal(bindDocumentEditor(session, options).validation.state, 'invalid');
    editTitle(session, 'Allowed');
    const ready = session.submit(plan);
    assert.equal(ready.kind, 'ready');
    assert.equal(ready.submission.document.properties.title.input.value, 'Allowed');
    assert.equal(calls, 2);
    assert.equal(session.locked, true);
});

test('application issues use stable live row keys and are reevaluated after removal', () => {
    const session = new DocumentSession(createDocumentState(model()), (document) =>
        document.properties.lines.rows
            .filter((item) => item.key === 'a')
            .map((item) => issue([...linesPath, row(item.key)])),
    );
    const first = session.validate(plan);
    session.change({ kind: 'move-row', path: linesPath, key: 'a', before: null });
    assert.deepEqual(session.validate(plan).issues, first.issues);
    session.change({ kind: 'remove-row', path: linesPath, key: 'a' });
    assert.equal(session.submit(plan).kind, 'ready');
});

test('application errors preserve local invalid and pending evidence; malformed plans take precedence', () => {
    const pending = object({
        ...plan.properties,
        title: field({ pattern: { dialect: 'server', source: 'remote' } }),
    });
    let calls = 0;
    const session = new DocumentSession(createDocumentState(model()), () => {
        calls++;
        return [issue([])];
    });
    const result = session.submit(pending);
    assert.equal(result.kind, 'blocked');
    assert.equal(result.validation.state, 'invalid');
    assert.equal(result.validation.checks.length, 1);
    const localInvalid = object({ ...plan.properties, title: field({ minimumLength: 100 }) });
    const invalid = session.validate(localInvalid);
    assert.deepEqual(
        invalid.issues.map((item) => item.source),
        ['local', 'application'],
    );
    const malformed = object({ ...plan.properties, title: field({ minimumLength: -1 }) });
    assert.equal(session.validate(malformed).state, 'definition-error');
    assert.equal(calls, 2);
});

test('malformed evaluation and stale paths fail closed without leaking exception text or locking the draft', () => {
    for (const evaluate of [
        () => {
            throw new Error('private value');
        },
        () => undefined,
        () => null,
        () => Promise.resolve([]),
        async () => {
            throw new Error('private async value');
        },
        () => new Array(1),
        () => [issue([...linesPath, row('missing')])],
        () => [issue([prop('missing')])],
        () => [{ ...issue([]), source: 'local' }],
        () => [{ ...issue([]), code: 'required' }],
        () => [{ ...issue([]), message: ' ' }],
        () => [{ ...issue([]), path: [{ kind: 'row', key: 'a', index: 0 }] }],
        () => [{ ...issue([]), messageDescriptor: { id: 'invalid descriptor' } }],
    ]) {
        const session = new DocumentSession(createDocumentState(model()), evaluate);
        const before = session.state;
        const result = session.submit(plan);
        assert.equal(result.kind, 'blocked');
        assert.equal(result.validation.state, 'invalid');
        assert.deepEqual(
            result.validation.issues.map((item) => item.code),
            ['application:evaluation-failed'],
        );
        assert.deepEqual(result.validation.issues[0].path, []);
        assert(!result.validation.issues[0].message.includes('private value'));
        assert.equal(session.state, before);
        assert.equal(session.locked, false);
    }
    assert.throws(() => new DocumentSession(createDocumentState(model()), null));
});

test('issue evidence is detached, immutable and retains semantic descriptors', () => {
    const path = [prop('title')];
    const supplied = {
        ...issue(path),
        messageDescriptor: { id: 'app.rule', parameters: { name: 'Title' } },
    };
    const session = new DocumentSession(createDocumentState(model()), () => [supplied]);
    const validation = session.validate(plan);
    const result = validation.issues[0];
    path[0].name = 'changed';
    supplied.message = 'changed';
    supplied.messageDescriptor.parameters.name = 'changed';
    assert.equal(result.path[0].name, 'title');
    assert.equal(result.message, 'Rule failed');
    assert.equal(result.messageDescriptor.parameters.name, 'Title');
    for (const item of [
        validation,
        validation.issues,
        result,
        result.path,
        result.path[0],
        result.messageDescriptor,
        result.messageDescriptor.parameters,
    ])
        assert(Object.isFrozen(item));
});

test('reentrant edits and submits cannot change the evaluated snapshot', () => {
    for (const operation of ['edit', 'submit', 'validate']) {
        let session;
        session = new DocumentSession(createDocumentState(model()), () => {
            if (operation === 'edit') editTitle(session, 'bypass');
            if (operation === 'submit') session.submit(plan);
            if (operation === 'validate') session.validate(plan);
            return [];
        });
        const before = session.state;
        assert.equal(session.submit(plan).kind, 'blocked');
        assert.equal(session.state, before);
        assert.equal(session.locked, false);
    }
});

test('reentrant save outcomes and discard cannot change the evaluated editing lifetime', async () => {
    let mode = 'ready';
    let active;
    let discard;
    const session = new DocumentSession(createDocumentState(model()), () => {
        if (mode === 'resolve') session.resolve(active, { kind: 'accepted', document: model() });
        if (mode === 'recover') session.recover(active, model());
        if (mode === 'discard') discard = session.requestDiscard('leave', async () => true);
        return [];
    });
    editTitle(session, 'Edited');
    mode = 'discard';
    assert.equal(session.validate(plan).state, 'valid');
    assert.equal(await discard, 'blocked');
    assert.equal(session.state.current.properties.title.input.value, 'Edited');
    mode = 'ready';
    active = session.submit(plan).submission;
    const before = session.state;
    mode = 'resolve';
    assert.equal(session.validate(plan).state, 'invalid');
    assert.equal(session.save.kind, 'saving');
    assert.equal(session.state, before);
    session.resolve(active, { kind: 'committed' });
    mode = 'recover';
    assert.equal(session.validate(plan).state, 'invalid');
    assert.equal(session.save.kind, 'reconciling');
    assert.equal(session.state, before);
    mode = 'ready';
    assert.equal(session.recover(active, model()), true);
    assert.equal(session.locked, false);
});

test('submit never trusts an overridden public validation method', () => {
    const session = new DocumentSession(createDocumentState(model()), () => [issue([])]);
    session.validate = () => validateDocument({ document: session.state.current, plan });
    assert.equal(session.validate(plan).state, 'valid');
    assert.equal(session.submit(plan).kind, 'blocked');
});

test('local-only sessions retain the old behavior and official application feedback is localized', () => {
    const session = new DocumentSession(createDocumentState(model()));
    assert.deepEqual(
        session.validate(plan),
        validateDocument({ document: session.state.current, plan }),
    );
    assert.equal(session.submit(plan).kind, 'ready');
    assert.equal(AUR_EN_CATALOG.messages['feedback.source.application'], 'application');
    assert.equal(AUR_ES_CATALOG.messages['feedback.source.application'], 'aplicación');
    assert.equal(typeof AUR_ES_CATALOG.messages['feedback.applicationValidationFailed'], 'string');
});
