/** Installed-APF nested-object QA using explicit leaf/collection catalogues, never recursion. */
import { Component, computed, inject, signal, viewChild } from '@angular/core';
import {
    DocumentSession,
    createDocumentState,
    bindDocumentEditor,
    presentDocumentEditor,
    applyDocumentFieldIntent,
    applyDocumentCollectionIntent,
    updateFormInteraction,
    FormComposition,
    FeedbackSummary,
    ThemePanelOutlet,
    ThemeService,
    formPathKey,
    type DocumentObject,
    type DocumentCollection,
    type DocumentField,
    type FieldValue,
    type ValuePath,
    type FormDefinition,
    type FormLayout,
    type DocumentBindingOptions,
    type FormFieldEdit,
    type DetailGridEdit,
    type DetailGridChange,
    type FormViewState,
} from '@alxarafe/ui-runtime';
const p = (name: string) => ({ kind: 'property' as const, name });
const r = (key: string) => ({ kind: 'row' as const, key });
const amount: ValuePath = [p('alpha'), p('meta'), p('deep'), p('amount')];
const note: ValuePath = [p('alpha'), p('meta'), p('deep'), p('note')];
const betaNote: ValuePath = [p('beta'), p('record'), p('note')];
const alphaRows: ValuePath = [p('alpha'), p('rows')];
const betaRows: ValuePath = [p('beta'), p('rows')];
const rowNote: ValuePath = [...alphaRows, r('a'), p('profile'), p('deep'), p('note')];
const children: ValuePath = [...alphaRows, r('a'), p('profile'), p('children')];
const childValue: ValuePath = [...children, r('n'), p('value')];
const excluded: ValuePath = [p('excluded'), p('note')];
const field = (value: FieldValue, numeric = false): DocumentField => ({
    kind: 'field',
    equality: { type: numeric ? 'INTEGER' : 'exact' },
    input: { kind: 'value', value },
});
const object = (properties: DocumentObject['properties']): DocumentObject => ({
    kind: 'object',
    properties,
});
const collection = (rows: DocumentCollection['rows']): DocumentCollection => ({
    kind: 'collection',
    ordered: true,
    allowAdd: false,
    allowRemove: true,
    allowReorder: true,
    rows,
});
const text = {
    kind: 'field' as const,
    definition: {
        type: 'TEXT' as const,
        required: true,
        nullable: false,
        constraints: { minimumLength: 1 },
    },
};
const integer = {
    kind: 'field' as const,
    definition: {
        type: 'INTEGER' as const,
        required: true,
        nullable: false,
        capacity: { bits: 64 as const, signed: false },
    },
};
const qtyPlan = {
    kind: 'collection' as const,
    row: { kind: 'object' as const, properties: { qty: integer } },
};
const guarded = () =>
    object({
        deep: object({
            note: field('guarded'),
            rows: collection([{ key: 'g', value: object({ qty: field('4', true) }) }]),
        }),
    });
const document = object({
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
                        children: collection(
                            key === 'a' ? [{ key: 'n', value: object({ value: field('') }) }] : [],
                        ),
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
    kind: 'object' as const,
    properties: { deep: { kind: 'object' as const, properties: { note: text, rows: qtyPlan } } },
};
const plan: DocumentBindingOptions['plan'] = {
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
            properties: { record: { kind: 'object', properties: { note: text } }, rows: qtyPlan },
        },
        locked: guardedPlan,
        blocked: guardedPlan,
    },
};
const descriptors = [
    { id: 'amount', path: amount, label: 'Deep exact amount', artifact: 'field.INTEGER' as const },
    { id: 'note', path: note, label: 'Root nested note', artifact: 'field.TEXT' as const },
    {
        id: 'betaNote',
        path: betaNote,
        label: 'Independent nested note',
        artifact: 'field.TEXT' as const,
    },
    { id: 'rowNote', path: rowNote, label: 'Keyed object note', artifact: 'field.TEXT' as const },
    ...['locked', 'blocked'].map((id) => ({
        id,
        path: [p(id), p('deep'), p('note')],
        label: id === 'locked' ? 'Readonly nested note' : 'Disabled nested note',
        artifact: 'field.TEXT' as const,
    })),
];
@Component({
    selector: 'qa-testbed',
    host: { '[class]': 'theme.current().cssClass' },
    imports: [FormComposition, FeedbackSummary, ThemePanelOutlet],
    template: `<h1>Nested object editor probes</h1>
        @for (id of themes; track id) {
            <button (click)="theme.activate(id)">{{ id }}</button>
        }
        <button (click)="delay.set(!delay())">Toggle nested error delay</button>
        <button (click)="reveal(note)">Reveal root note</button>
        <button (click)="reveal(rowNote)">Reveal keyed object note</button>
        <button (click)="reveal(betaNote)">Reveal independent note</button>
        <button (click)="reveal(childValue)">Reveal child value</button>
        <button (click)="reveal(excluded)">Reveal excluded nested field</button>
        <button (click)="reveal(excludedRows)">Reveal excluded nested collection</button>
        <button (click)="reveal(unknown)">Reveal unknown nested field</button>
        <button (click)="reveal(blocked)">Reveal disabled nested field</button>
        <button (click)="reorder()">Reorder parent rows</button>
        <button (click)="remove()">Remove parent row a</button>
        <button (click)="save()">Submit nested document</button>
        <button (click)="reject()">Reject nested save</button>
        <button (click)="accept()">Accept nested save</button>
        <button (click)="discard(false)">Cancel nested discard</button>
        <button (click)="discard(true)">Confirm nested discard</button>
        <button>Outside nested target</button>
        <aur-theme-panel>
            <aur-feedback-summary
                [feedback]="binding().feedback"
                [labelPath]="label"
                [reveal]="reveal"
            />
            <aur-form
                [definition]="definition()"
                [layout]="layout()"
                [contexts]="binding().contexts"
                [collectionContexts]="binding().collectionContexts"
                [viewState]="view()"
                (viewStateChange)="view.set($event)"
                (fieldEdit)="edit($event)"
                (collectionEdit)="cell($event)"
                (fieldChange)="legacy.update(increment)"
                (collectionChange)="structural($event)"
                (fieldTouched)="touch($event.path)"
                (collectionTouched)="touch($event.path)"
            />
        </aur-theme-panel>
        <output data-testid="nested-state">{{ encode(session.state) }}</output>
        <output data-testid="nested-validation">{{ encode(binding().validation) }}</output>
        <output data-testid="nested-view">{{ encode(view()) }}</output>
        <output data-testid="nested-save">{{ status() }}</output>
        <output data-testid="nested-reveal">{{ encode(navigation()) }}</output>
        <output data-testid="nested-events">{{
            encode({ fields: fields(), cells: cells(), legacy: legacy(), last: last() })
        }}</output>`,
    styles: [
        ':host{display:block;min-width:0;padding:.5rem}button{font:inherit;max-width:100%;margin:.2rem}output{display:block;overflow-wrap:anywhere}',
    ],
})
export class NestedEditorTestbed {
    readonly theme = inject(ThemeService);
    readonly themes = ['default', 'alternative', 'cyberpunk', 'vintage', 'high-contrast'];
    readonly session = new DocumentSession(createDocumentState(document));
    readonly tick = signal(0);
    readonly view = signal<FormViewState>({});
    readonly delay = signal(false);
    readonly fields = signal(0);
    readonly cells = signal(0);
    readonly legacy = signal(0);
    readonly last = signal<FormFieldEdit | DetailGridEdit | null>(null);
    readonly status = signal('idle');
    readonly navigation = signal({ sequence: 0, focused: false });
    readonly increment = (value: number) => value + 1;
    readonly encode = JSON.stringify;
    readonly note = note;
    readonly rowNote = rowNote;
    readonly betaNote = betaNote;
    readonly childValue = childValue;
    readonly excluded = excluded;
    readonly excludedRows: ValuePath = [p('excluded'), p('rows')];
    readonly unknown: ValuePath = [p('alpha'), p('meta'), p('missing')];
    readonly blocked: ValuePath = [p('blocked'), p('deep'), p('note')];
    private readonly form = viewChild(FormComposition);
    private readonly hasA = computed(() => {
        this.tick();
        return this.parentRows().rows.some((row) => row.key === 'a');
    });
    private parentRows(): DocumentCollection {
        return (this.session.state.current.properties['alpha'] as DocumentObject).properties[
            'rows'
        ] as DocumentCollection;
    }
    readonly definition = computed<FormDefinition>(() => ({
        id: 'nested',
        label: 'Explicit nested form',
        fields: [
            ...descriptors.filter((field) => field.id !== 'rowNote' || this.hasA()),
            { id: 'excluded', path: excluded, artifact: 'field.TEXT', excluded: true },
        ],
        collections: [
            { id: 'alphaRows', path: alphaRows },
            { id: 'betaRows', path: betaRows },
            ...(this.hasA() ? [{ id: 'children', path: children }] : []),
            ...['locked', 'blocked'].map((id) => ({
                id: `${id}Rows`,
                path: [p(id), p('deep'), p('rows')],
            })),
            { id: 'excludedRows', path: this.excludedRows, excluded: true },
        ],
    }));
    readonly layout = computed<FormLayout>(() => ({
        actions: [],
        tabs: [
            {
                id: 'root',
                label: 'Root objects',
                actions: [],
                sections: [
                    {
                        id: 'root',
                        label: 'Root properties',
                        collapsible: false,
                        initiallyCollapsed: false,
                        actions: [],
                        groups: [
                            {
                                id: 'ordered',
                                label: 'Ordered leaf fields',
                                fields: [betaNote, note, amount],
                            },
                        ],
                    },
                ],
            },
            {
                id: 'keyed',
                label: 'Keyed objects',
                actions: [],
                sections: [
                    {
                        id: 'keyed',
                        label: 'Keyed properties',
                        collapsible: true,
                        initiallyCollapsed: true,
                        actions: [],
                        groups: [{ id: 'keyed', fields: this.hasA() ? [rowNote] : [] }],
                    },
                ],
            },
            {
                id: 'collections',
                label: 'Nested collections',
                actions: [],
                sections: [
                    {
                        id: 'collections',
                        label: 'Nested grids',
                        collapsible: true,
                        initiallyCollapsed: true,
                        actions: [],
                        groups: [
                            {
                                id: 'grids',
                                fields: [],
                                collections: [
                                    alphaRows,
                                    ...(this.hasA() ? [children] : []),
                                    betaRows,
                                ],
                            },
                        ],
                    },
                ],
            },
            {
                id: 'restrictions',
                label: 'Restrictions',
                actions: [],
                sections: [
                    {
                        id: 'restrictions',
                        collapsible: false,
                        initiallyCollapsed: false,
                        actions: [],
                        groups: [
                            {
                                id: 'guarded',
                                fields: descriptors
                                    .filter(
                                        (field) => field.id === 'locked' || field.id === 'blocked',
                                    )
                                    .map((field) => field.path),
                                collections: ['locked', 'blocked'].map((id) => [
                                    p(id),
                                    p('deep'),
                                    p('rows'),
                                ]),
                            },
                        ],
                    },
                ],
            },
        ],
    }));
    readonly raw = computed(() => {
        this.tick();
        return bindDocumentEditor(this.session, {
            definition: this.definition(),
            plan,
            fields: Object.fromEntries(
                descriptors.map((field) => [
                    field.id,
                    { id: `nested-${field.id}`, label: field.label, help: `${field.label} help` },
                ]),
            ),
            collections: Object.fromEntries(
                ['alphaRows', 'betaRows', 'children', 'lockedRows', 'blockedRows'].map(
                    (id): [string, DocumentBindingOptions['collections'][string]] => [
                        id,
                        {
                            label: {
                                alphaRows: 'Alpha rows',
                                betaRows: 'Beta rows',
                                children: 'Child rows',
                                lockedRows: 'Readonly rows',
                                blockedRows: 'Disabled rows',
                            }[id]!,
                            columns:
                                id === 'children'
                                    ? [
                                          {
                                              id: 'value',
                                              field: 'value',
                                              label: 'Child value',
                                              artifact: 'field.TEXT',
                                          },
                                      ]
                                    : [
                                          {
                                              id: 'qty',
                                              field: 'qty',
                                              label: `${id} quantity`,
                                              artifact: 'field.INTEGER',
                                          },
                                          ...(id === 'alphaRows'
                                              ? [
                                                    {
                                                        id: 'literal',
                                                        field: 'profile.note',
                                                        label: 'Literal dotted property',
                                                        artifact: 'field.TEXT' as const,
                                                    },
                                                ]
                                              : []),
                                      ],
                            fields:
                                id === 'children' ? { value: { help: 'Child value help' } } : {},
                        },
                    ],
                ),
            ),
        });
    });
    readonly binding = computed(() =>
        presentDocumentEditor(this.raw(), this.definition(), {
            localErrors: this.delay() ? 'touched-or-submitted' : 'always',
            viewState: this.view(),
        }),
    );
    readonly label = (path: ValuePath): string =>
        !path.length
            ? 'Document'
            : (descriptors.find((field) => formPathKey(field.path) === formPathKey(path))?.label ??
              (formPathKey(path) === formPathKey(childValue) ? 'Child value' : 'Nested feedback'));
    readonly reveal = (path: ValuePath): Promise<boolean> =>
        new Promise((resolve) => {
            const completed = (focused: boolean) => {
                this.navigation.update((state) => ({ sequence: state.sequence + 1, focused }));
                resolve(focused);
            };
            if (this.form()) this.form()!.revealPath(path, completed);
            else completed(false);
        });
    touch(path: ValuePath): void {
        this.view.update((state) => updateFormInteraction(state, { kind: 'touch', path }));
    }
    edit(intent: FormFieldEdit): void {
        this.fields.update(this.increment);
        this.last.set(intent);
        applyDocumentFieldIntent(this.session, intent);
        this.tick.update(this.increment);
    }
    cell(intent: DetailGridEdit): void {
        this.cells.update(this.increment);
        this.last.set(intent);
        applyDocumentCollectionIntent(this.session, intent);
        this.tick.update(this.increment);
    }
    structural(intent: DetailGridChange): void {
        if (intent.kind === 'cell') {
            this.legacy.update(this.increment);
            return;
        }
        if (intent.kind === 'remove-row')
            this.view.update((state) =>
                updateFormInteraction(state, {
                    kind: 'forget',
                    path: [...intent.collectionPath, r(intent.key)],
                }),
            );
        applyDocumentCollectionIntent(this.session, intent);
        this.tick.update(this.increment);
    }
    reorder(): void {
        this.structural({
            kind: 'move-row',
            collectionId: 'alphaRows',
            collectionPath: alphaRows,
            key: 'b',
            before: 'a',
        });
    }
    remove(): void {
        this.structural({
            kind: 'remove-row',
            collectionId: 'alphaRows',
            collectionPath: alphaRows,
            key: 'a',
        });
    }
    save(): void {
        this.view.update((state) => updateFormInteraction(state, { kind: 'submit' }));
        this.status.set(this.session.submit(plan).kind);
        this.tick.update(this.increment);
    }
    reject(): void {
        if (this.session.save.kind === 'saving')
            this.session.resolve(this.session.save.submission, {
                kind: 'rejected',
                reason: 'validation',
                issues: [{ path: rowNote, code: 'qa', message: 'Nested keyed rejection' }],
            });
        this.status.set(this.session.save.kind);
        this.tick.update(this.increment);
    }
    accept(): void {
        if (this.session.save.kind === 'saving')
            this.session.resolve(this.session.save.submission, {
                kind: 'accepted',
                document: this.session.save.submission.document,
            });
        this.status.set(this.session.save.kind);
        this.tick.update(this.increment);
    }
    async discard(confirmed: boolean): Promise<void> {
        const result = await this.session.requestDiscard('Nested QA', async () => confirmed);
        this.status.set(result);
        if (result === 'allowed')
            this.view.update((state) => updateFormInteraction(state, { kind: 'reset' }));
        this.tick.update(this.increment);
    }
}
