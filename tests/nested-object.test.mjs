import test from 'node:test';
import assert from 'node:assert/strict';
import {
    DocumentSession,
    createDocumentState,
    bindDocumentEditor,
    presentDocumentEditor,
    applyDocumentFieldIntent,
    applyDocumentCollectionIntent,
    composeForm,
    formPathKey,
    updateFormInteraction,
} from '../out-tsc/tests/projects/ui-runtime/src/public-api.js';
const p = (name) => ({ kind: 'property', name }),
    r = (key) => ({ kind: 'row', key });
const amount = [p('alpha'), p('meta'), p('deep'), p('amount')];
const note = [p('alpha'), p('meta'), p('deep'), p('note')];
const betaNote = [p('beta'), p('record'), p('note')];
const rows = [p('alpha'), p('rows')],
    betaRows = [p('beta'), p('rows')];
const rowNote = [...rows, r('a'), p('profile'), p('deep'), p('note')];
const children = [...rows, r('a'), p('profile'), p('children')];
const childValue = [...children, r('n'), p('value')];
const field = (value, numeric = false) => ({
    kind: 'field',
    equality: { type: numeric ? 'INTEGER' : 'exact' },
    input: { kind: 'value', value },
});
const object = (properties) => ({ kind: 'object', properties });
const collection = (rows) => ({
    kind: 'collection',
    ordered: true,
    allowAdd: true,
    allowRemove: true,
    allowReorder: true,
    rows,
});
const text = {
    kind: 'field',
    definition: {
        type: 'TEXT',
        required: true,
        nullable: false,
        constraints: { minimumLength: 1 },
    },
};
const integer = {
    kind: 'field',
    definition: {
        type: 'INTEGER',
        required: true,
        nullable: false,
        capacity: { bits: 64, signed: false },
    },
};
const qtyPlan = { kind: 'collection', row: { kind: 'object', properties: { qty: integer } } };
function at(session, path) {
    return path.reduce(
        (node, part) =>
            part.kind === 'property'
                ? node.properties[part.name]
                : node.rows.find((row) => row.key === part.key).value,
        session.state.current,
    );
}
function fixture() {
    const guarded = () =>
        object({
            deep: object({
                note: field('guarded'),
                rows: collection([{ key: 'g', value: object({ qty: field('4', true) }) }]),
            }),
        });
    const doc = object({
        alpha: object({
            meta: object({
                deep: object({
                    amount: field('18446744073709551615', true),
                    note: field(' Root\n e\u0301 é '),
                }),
            }),
            rows: collection(
                ['a', 'b'].map((key) => ({
                    key,
                    value: object({
                        qty: field(key === 'a' ? '1' : '2', true),
                        'profile.note': field(`literal-${key}`),
                        profile: object({
                            deep: object({ note: field(`Object note ${key}`) }),
                            children: collection([
                                {
                                    key: 'n',
                                    value: object({ value: field(key === 'a' ? '' : 'child-b') }),
                                },
                            ]),
                        }),
                    }),
                })),
            ),
        }),
        beta: object({
            record: object({ note: field('Independent beta') }),
            rows: collection([{ key: 'z', value: object({ qty: field('3', true) }) }]),
        }),
        locked: { ...guarded(), readOnly: true },
        blocked: { ...guarded(), disabled: true },
    });
    const guardedPlan = {
        kind: 'object',
        properties: { deep: { kind: 'object', properties: { note: text, rows: qtyPlan } } },
    };
    const plan = {
        kind: 'object',
        properties: {
            alpha: {
                kind: 'object',
                properties: {
                    meta: {
                        kind: 'object',
                        properties: {
                            deep: { kind: 'object', properties: { amount: integer, note: text } },
                        },
                    },
                    rows: {
                        kind: 'collection',
                        row: {
                            kind: 'object',
                            properties: {
                                qty: integer,
                                'profile.note': text,
                                profile: {
                                    kind: 'object',
                                    properties: {
                                        deep: { kind: 'object', properties: { note: text } },
                                        children: {
                                            kind: 'collection',
                                            row: { kind: 'object', properties: { value: text } },
                                        },
                                    },
                                },
                            },
                        },
                    },
                },
            },
            beta: {
                kind: 'object',
                properties: {
                    record: { kind: 'object', properties: { note: text } },
                    rows: qtyPlan,
                },
            },
            locked: guardedPlan,
            blocked: guardedPlan,
        },
    };
    const definition = {
        id: 'nested',
        label: 'Nested',
        fields: [
            ...Object.entries({
                amount,
                note,
                betaNote,
                rowNote,
                locked: [p('locked'), p('deep'), p('note')],
                blocked: [p('blocked'), p('deep'), p('note')],
            }).map(([id, path]) => ({
                id,
                path,
                artifact: id === 'amount' ? 'field.INTEGER' : 'field.TEXT',
            })),
            {
                id: 'excluded',
                path: [p('notProvided'), p('secret')],
                artifact: 'field.TEXT',
                excluded: true,
            },
        ],
        collections: [
            { id: 'alpha', path: rows },
            { id: 'beta', path: betaRows },
            { id: 'children', path: children },
            ...['locked', 'blocked'].map((id) => ({ id, path: [p(id), p('deep'), p('rows')] })),
            { id: 'excluded', path: [p('notProvided'), p('rows')], excluded: true },
        ],
    };
    return {
        session: new DocumentSession(createDocumentState(doc)),
        options: {
            definition,
            plan,
            fields: Object.fromEntries(
                definition.fields
                    .filter((field) => !field.excluded)
                    .map(({ id }) => [
                        id,
                        { id, label: id, help: `${id} help`, readOnly: false, disabled: false },
                    ]),
            ),
            collections: Object.fromEntries(
                ['alpha', 'beta', 'children', 'locked', 'blocked'].map((id) => [
                    id,
                    {
                        label: id,
                        columns:
                            id === 'children'
                                ? [
                                      {
                                          id: 'value',
                                          field: 'value',
                                          label: 'Value',
                                          artifact: 'field.TEXT',
                                      },
                                  ]
                                : [
                                      {
                                          id: 'qty',
                                          field: 'qty',
                                          label: 'Quantity',
                                          artifact: 'field.INTEGER',
                                      },
                                      ...(id === 'alpha'
                                          ? [
                                                {
                                                    id: 'literal',
                                                    field: 'profile.note',
                                                    label: 'Literal',
                                                    artifact: 'field.TEXT',
                                                },
                                            ]
                                          : []),
                                  ],
                    },
                ]),
            ),
        },
    };
}
test('full typed paths bind nested leaf objects and independent keyed collections without flattening or rendering edits', () => {
    const inputs = [
        { kind: 'absent' },
        { kind: 'value', value: null },
        { kind: 'value', value: '' },
        { kind: 'value', value: false },
        { kind: 'value', value: '  e\u0301 é  ' },
        { kind: 'raw', text: 'invalid\n1e-' },
        { kind: 'raw', text: '' },
    ];
    for (const [id, path] of Object.entries({ amount, note, betaNote, rowNote }))
        for (const input of inputs) {
            const { session, options } = fixture();
            applyDocumentFieldIntent(session, { id, path, input });
            const state = session.state;
            const bound = bindDocumentEditor(session, options);
            assert.deepEqual(at(session, path).input, input);
            assert.deepEqual(bound.contexts[id].documentInput, input);
            assert.equal(bound.contexts[id].help, `${id} help`);
            const delayed = presentDocumentEditor(bound, options.definition, {
                localErrors: 'touched-or-submitted',
            });
            assert.equal(delayed.validation, bound.validation);
            assert.equal(delayed.feedback, bound.feedback);
            assert.deepEqual(delayed.contexts[id].documentInput, input);
            assert.equal(session.state, state);
            assert.deepEqual(
                bound.collectionContexts.alpha.rows.map((row) => row.key),
                ['a', 'b'],
            );
            assert.equal(
                bound.collectionContexts.alpha.rows[0].contexts['profile.note'].value,
                'literal-a',
            );
            assert.deepEqual(bound.collectionContexts.children.path, children);
            assert.deepEqual(bound.collectionContexts.beta.path, betaRows);
            assert.equal(bound.contexts.excluded, undefined);
            assert.equal(bound.collectionContexts.excluded, undefined);
        }
    for (const [id, collectionPath, key, field] of [
        ['alpha', rows, 'a', 'qty'],
        ['alpha', rows, 'a', 'profile.note'],
        ['beta', betaRows, 'z', 'qty'],
        ['children', children, 'n', 'value'],
    ])
        for (const input of inputs) {
            const { session, options } = fixture();
            const path = [...collectionPath, r(key), p(field)];
            applyDocumentCollectionIntent(session, {
                collectionId: id,
                collectionPath,
                key,
                field,
                path,
                input,
            });
            const state = session.state;
            const bound = bindDocumentEditor(session, options);
            assert.deepEqual(at(session, path).input, input);
            assert.deepEqual(
                bound.collectionContexts[id].rows.find((row) => row.key === key).contexts[field]
                    .documentInput,
                input,
            );
            assert.equal(session.state, state);
        }
});
test('nested validation and projected feedback remain associated with exact fields, row keys and collection scopes', () => {
    const { session, options } = fixture();
    for (const [id, path] of Object.entries({ note, rowNote }))
        applyDocumentFieldIntent(session, { id, path, input: { kind: 'raw', text: '' } });
    applyDocumentCollectionIntent(session, {
        collectionId: 'beta',
        collectionPath: betaRows,
        key: 'z',
        field: 'qty',
        path: [...betaRows, r('z'), p('qty')],
        input: { kind: 'raw', text: '1e-' },
    });
    const bound = bindDocumentEditor(session, options);
    assert.equal(bound.validation.state, 'invalid');
    assert.deepEqual(
        new Set(
            bound.feedback
                .filter((item) => item.source === 'local')
                .map((item) => formPathKey(item.path)),
        ),
        new Set([note, rowNote, childValue, [...betaRows, r('z'), p('qty')]].map(formPathKey)),
    );
    assert.equal(bound.contexts.amount.invalid, false);
    assert.equal(bound.contexts.note.invalid, true);
    assert.equal(bound.contexts.rowNote.invalid, true);
    assert.equal(bound.collectionContexts.alpha.rows[0].contexts.qty.invalid, false);
    assert.equal(bound.collectionContexts.children.rows[0].contexts.value.invalid, true);
    const view = updateFormInteraction({}, { kind: 'touch', path: rowNote });
    const presented = presentDocumentEditor(bound, options.definition, {
        localErrors: 'touched-or-submitted',
        viewState: view,
    });
    assert.equal(presented.contexts.note.feedback.length, 0);
    assert(presented.contexts.rowNote.feedback.length > 0);
    assert.equal(presented.collectionContexts.children.rows[0].contexts.value.feedback.length, 0);
    assert.equal(presented.feedback, bound.feedback);
});
test('explicit groups retain authored ordering and reject duplicate/unknown/excluded placements without object widgets', () => {
    const { session, options } = fixture();
    const layout = {
        actions: [],
        tabs: [
            {
                id: 'root',
                actions: [],
                sections: [
                    {
                        id: 'section',
                        actions: [],
                        collapsible: true,
                        initiallyCollapsed: true,
                        groups: [
                            {
                                id: 'ordered',
                                fields: [betaNote, note, amount],
                                collections: [children, rows],
                            },
                            {
                                id: 'diagnostics',
                                fields: [
                                    note,
                                    [p('missing')],
                                    options.definition.fields.at(-1).path,
                                ],
                                collections: [
                                    children,
                                    [p('missing')],
                                    options.definition.collections.at(-1).path,
                                ],
                            },
                        ],
                    },
                ],
            },
        ],
    };
    const composed = composeForm(options.definition, layout);
    assert.deepEqual(
        composed.tabs[0].sections[0].groups[0].fields.map((field) => field.id),
        ['betaNote', 'note', 'amount'],
    );
    assert.deepEqual(
        composed.tabs[0].sections[0].groups[0].collections.map((item) => item.id),
        ['children', 'alpha'],
    );
    assert.deepEqual(
        new Set(composed.diagnostics.map((item) => item.code)),
        new Set([
            'duplicate-field',
            'unknown-field',
            'excluded-field',
            'duplicate-collection',
            'unknown-collection',
            'excluded-collection',
        ]),
    );
    const state = session.state;
    for (const target of [
        [p('alpha'), p('meta')],
        [p('alpha'), p('missing')],
    ]) {
        const bad = structuredClone(options);
        bad.definition.fields[0].path = target;
        assert.throws(
            () => bindDocumentEditor(session, bad),
            /Binding requires a document field|Unknown document binding path/,
        );
    }
    const badCollection = structuredClone(options);
    badCollection.definition.collections[0].path = [p('alpha'), p('meta')];
    assert.throws(
        () => bindDocumentEditor(session, badCollection),
        /Missing collection binding options/,
    );
    const badGrid = structuredClone(options);
    badGrid.collections.alpha.columns[0].field = 'profile.deep.note';
    assert.throws(() => bindDocumentEditor(session, badGrid), /Unknown document binding path/);
    badGrid.collections.alpha.columns[0].field = 'profile';
    assert.throws(() => bindDocumentEditor(session, badGrid), /Binding requires a document field/);
    assert.throws(
        () =>
            applyDocumentCollectionIntent(session, {
                collectionId: 'alpha',
                collectionPath: rows,
                key: 'a',
                field: 'profile.deep.note',
                path: rowNote,
                input: { kind: 'raw', text: 'no guessed path' },
            }),
        /Inconsistent document cell intent/,
    );
    assert.equal(session.state, state);
});
test('keyed nested properties retain drafts through reorder and stale catalogues/paths fail after removal', () => {
    const { session, options } = fixture();
    let view = updateFormInteraction({}, { kind: 'touch', path: rowNote });
    view = updateFormInteraction(view, { kind: 'touch', path: childValue });
    applyDocumentFieldIntent(session, {
        id: 'rowNote',
        path: rowNote,
        input: { kind: 'raw', text: ' row\n draft ' },
    });
    applyDocumentCollectionIntent(session, {
        collectionId: 'children',
        collectionPath: children,
        key: 'n',
        field: 'value',
        path: childValue,
        input: { kind: 'raw', text: ' child\n draft ' },
    });
    applyDocumentCollectionIntent(session, {
        kind: 'move-row',
        collectionId: 'alpha',
        collectionPath: rows,
        key: 'b',
        before: 'a',
    });
    assert.equal(
        bindDocumentEditor(session, options).contexts.rowNote.documentInput.text,
        ' row\n draft ',
    );
    assert.equal(at(session, childValue).input.text, ' child\n draft ');
    const bound = bindDocumentEditor(session, options);
    const presented = presentDocumentEditor(bound, options.definition, {
        localErrors: 'touched-or-submitted',
        viewState: view,
    });
    assert.equal(presented.contexts.rowNote.interaction.touched, true);
    assert.equal(
        presented.collectionContexts.children.rows[0].contexts.value.interaction.touched,
        true,
    );
    assert.equal(
        presented.collectionContexts.alpha.rows[0].contexts.qty.interaction.touched,
        false,
    );
    assert.equal(
        at(session, [...rows, r('b'), p('profile'), p('children'), r('n'), p('value')]).input.value,
        'child-b',
    );
    applyDocumentCollectionIntent(session, {
        kind: 'remove-row',
        collectionId: 'alpha',
        collectionPath: rows,
        key: 'a',
    });
    const state = session.state;
    view = updateFormInteraction(view, { kind: 'forget', path: [...rows, r('a')] });
    assert.deepEqual(view.touchedPaths, []);
    assert.throws(() => bindDocumentEditor(session, options), /Unknown document binding path/);
    options.definition.fields = options.definition.fields.filter((field) => field.id !== 'rowNote');
    options.definition.collections = options.definition.collections.filter(
        (item) => item.id !== 'children',
    );
    assert.deepEqual(
        bindDocumentEditor(session, options).collectionContexts.alpha.rows.map((row) => row.key),
        ['b'],
    );
    assert.throws(() =>
        applyDocumentFieldIntent(session, {
            id: 'rowNote',
            path: rowNote,
            input: { kind: 'absent' },
        }),
    );
    assert.throws(() =>
        applyDocumentCollectionIntent(session, {
            collectionId: 'children',
            collectionPath: children,
            key: 'n',
            field: 'value',
            path: childValue,
            input: { kind: 'raw', text: 'stale' },
        }),
    );
    assert.equal(session.state, state);
});
test('object ancestry remains authoritative for readonly/disabled fields and collection operations', () => {
    const { session, options } = fixture();
    const bound = bindDocumentEditor(session, options),
        state = session.state;
    for (const [id, flag] of [
        ['locked', 'readOnly'],
        ['blocked', 'disabled'],
    ]) {
        assert.equal(bound.contexts[id][flag], true);
        assert.equal(bound.collectionContexts[id][flag], true);
        assert.equal(bound.collectionContexts[id].rows[0].contexts.qty[flag], true);
        assert.throws(
            () =>
                applyDocumentFieldIntent(session, {
                    id,
                    path: [p(id), p('deep'), p('note')],
                    input: { kind: 'raw', text: 'forbidden' },
                }),
            /prohibited/,
        );
        assert.throws(
            () =>
                applyDocumentCollectionIntent(session, {
                    kind: 'move-row',
                    collectionId: id,
                    collectionPath: [p(id), p('deep'), p('rows')],
                    key: 'g',
                    before: null,
                }),
            /prohibited/,
        );
    }
    assert.equal(session.state, state);
});
test('nested dirty state, cancelled/confirmed discard, save locks and keyed rejection/acceptance use the existing session', async () => {
    const { session, options } = fixture();
    assert.equal(session.state.dirty, false);
    assert.equal(session.submit(options.plan).kind, 'blocked');
    applyDocumentCollectionIntent(session, {
        collectionId: 'children',
        collectionPath: children,
        key: 'n',
        field: 'value',
        path: childValue,
        input: { kind: 'raw', text: ' exact\n e\u0301 é ' },
    });
    applyDocumentFieldIntent(session, {
        id: 'rowNote',
        path: rowNote,
        input: { kind: 'raw', text: 'changed' },
    });
    const dirty = session.state;
    assert.equal(await session.requestDiscard('qa', async () => false), 'cancelled');
    assert.equal(session.state, dirty);
    const submission = session.submit(options.plan).submission;
    assert(submission);
    const locked = bindDocumentEditor(session, options);
    assert(Object.values(locked.contexts).every((context) => context.disabled));
    assert(locked.collectionContexts.children.rows[0].contexts.value.disabled);
    assert.throws(
        () =>
            applyDocumentFieldIntent(session, {
                id: 'note',
                path: note,
                input: { kind: 'absent' },
            }),
        /locked/,
    );
    session.resolve(submission, {
        kind: 'rejected',
        reason: 'validation',
        issues: [{ path: rowNote, code: 'qa', message: 'Nested rejection' }],
    });
    assert(
        bindDocumentEditor(session, options).contexts.rowNote.feedback.includes(
            'server: Nested rejection',
        ),
    );
    assert.equal(session.state, dirty);
    const next = session.submit(options.plan).submission;
    session.resolve(next, { kind: 'accepted', document: next.document });
    assert.equal(session.state.dirty, false);
    assert.deepEqual(at(session, childValue).input, {
        kind: 'value',
        value: ' exact\n e\u0301 é ',
    });
    applyDocumentFieldIntent(session, {
        id: 'rowNote',
        path: rowNote,
        input: { kind: 'raw', text: 'later' },
    });
    assert.equal(await session.requestDiscard('qa', async () => true), 'allowed');
    assert.deepEqual(at(session, rowNote).input, { kind: 'value', value: 'changed' });
});
