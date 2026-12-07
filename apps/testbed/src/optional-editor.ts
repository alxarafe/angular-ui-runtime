/** Installed-APF QA: the two scalar probes deliberately know nothing about EditingInput. */
import { Component, computed, inject, input, output, signal, viewChild } from '@angular/core';
import {
    FormComposition,
    FeedbackSummary,
    updateFormInteraction,
    ThemePanelOutlet,
    ThemeService,
    DocumentSession,
    createDocumentState,
    bindDocumentEditor,
    presentDocumentEditor,
    applyDocumentFieldIntent,
    applyDocumentCollectionIntent,
    type FieldRendererContext,
    type FieldValue,
    type ControlRequest,
    type FormDefinition,
    type DocumentBindingOptions,
    type DocumentField,
    type EditingInput,
    type FormFieldEdit,
    type DetailGridEdit,
    type ThemeDefinition,
    type FormViewState,
    type ValuePath,
    type ObjectValidationPlan,
} from '@alxarafe/ui-runtime';
import { GRID_THEMES } from './grid';
import { FORM_CONTROLS } from './form';

const domain = {
    semantic: 'qa-lossless-optional',
    values: [
        null,
        '',
        false,
        true,
        'false',
        '01',
        ' spaced ',
        'e\u0301',
        'é',
        '9223372036854775807.000000001',
    ],
};
const template = `<label [for]="context().id">{{ context().label + ' optional selection' }}</label>
    <select [id]="context().id" [disabled]="context().disabled || context().readOnly"
        [attr.aria-describedby]="context().describedBy?.join(' ') || null"
        [attr.aria-invalid]="context().invalid || null" (change)="choose($event)">
        @for (value of context().control!.domain.values; track $index) {
            <option [value]="'' + $index" [selected]="value === context().value">{{ label(value) }}</option>
        }
    </select>
    <button type="button" (click)="valueChange.emit('UNKNOWN')">Probe out-of-domain output</button>
    <button type="button" (click)="valueChange.emit(context().control!.domain.values[0]!)">Probe scalar output</button>
    <output data-testid="optional-renderer" [attr.data-envelope]="hasEnvelope()"
        [attr.data-mode]="context().control?.presentation?.['mode']">{{ representation }}</output>`;
@Component({ template, styles: ['select,button{font:inherit;max-width:100%}label{display:block}'] })
class ScalarProbe {
    readonly context = input.required<FieldRendererContext>();
    readonly valueChange = output<FieldValue>();
    readonly representation: string = 'primary';
    hasEnvelope(): boolean {
        return Object.hasOwn(this.context(), 'documentInput');
    }
    label(value: FieldValue): string {
        return `${typeof value}: ${JSON.stringify(value)}`;
    }
    choose(event: Event): void {
        const text = (event.target as HTMLSelectElement).value,
            index = Number(text);
        const values = this.context().control!.domain.values;
        if (String(index) === text && index >= 0 && index < values.length)
            this.valueChange.emit(values[index]!);
    }
}
@Component({ template, styles: ['select,button{font:inherit;max-width:100%}label{display:block}'] })
class AlternativeProbe extends ScalarProbe {
    override readonly representation = 'alternative';
}
const capability = (primary: boolean) => (request: ControlRequest) => {
    const mode = request.presentation?.['mode'];
    return (mode === undefined || mode === 'regular' || (!primary && mode === 'compact')) &&
        request.domain.values.every((v) => domain.values.includes(v))
        ? request.domain
        : undefined;
};
const primary = { component: ScalarProbe, domain, capabilities: capability(true) };
const alternative = { component: AlternativeProbe, domain, capabilities: capability(false) };
export const OPTIONAL_EDITOR_CONTROLS = [
    ...FORM_CONTROLS,
    { id: 'optional-exact', domain, alternatives: ['optional-alternative'] },
    { id: 'optional-alternative', domain },
];
export const OPTIONAL_EDITOR_THEMES: readonly ThemeDefinition[] = GRID_THEMES.map((theme) => ({
    ...theme,
    controls: {
        ...theme.controls,
        ...(theme.id === 'default' || theme.id === 'high-contrast'
            ? { 'optional-exact': primary, 'optional-alternative': alternative }
            : theme.id === 'alternative' || theme.id === 'vintage'
              ? { 'optional-alternative': alternative }
              : {}),
    },
}));
const prop = (name: string) => ({ kind: 'property' as const, name });
const field = (input: EditingInput): DocumentField => ({
    kind: 'field',
    equality: { type: 'exact' },
    input,
});
const leaf = {
    kind: 'field' as const,
    definition: {
        type: 'STRING' as const,
        required: false,
        nullable: true,
        constraints: { maximumLength: 3 },
    },
};
const baselinePlan: ObjectValidationPlan = {
    kind: 'object',
    properties: {
        main: leaf,
        fixed: leaf,
        disabled: leaf,
        rows: { kind: 'collection', row: { kind: 'object', properties: { choice: leaf } } },
    },
};

@Component({
    selector: 'qa-testbed',
    imports: [FormComposition, ThemePanelOutlet, FeedbackSummary],
    template: `<h1>Lossless optional controls</h1>
        <p id="optional-help">Exact values and drafts remain document-owned.</p>
        @for (id of themes; track id) {
            <button (click)="theme.activate(id)">{{ id }}</button>
        }
        <button (click)="tick.update(increment)">Refresh optional contexts</button>
        <button (click)="mode.set('regular')">Regular presentation</button>
        <button (click)="mode.set('compact')">Compact presentation</button>
        <button (click)="mode.set('unavailable')">Unavailable presentation</button>
        <button (click)="subset.set(!subset())">Toggle optional domain</button>
        <button (click)="alternateId.set(!alternateId())">Toggle control identity</button>
        <button (click)="replace({ kind: 'absent' })">Use absent input</button>
        <button (click)="replace({ kind: 'value', value: null })">Use null input</button>
        <button (click)="replace({ kind: 'value', value: '' })">Use empty value</button>
        <button (click)="replace({ kind: 'value', value: 'UNKNOWN' })">Use unknown value</button>
        <button (click)="replace({ kind: 'raw', text: '01' })">Use matching raw draft</button>
        <button (click)="useDraft()">Use incomplete draft</button>
        <button (click)="reorder()">Reorder optional rows</button>
        <button (click)="readOnly.set(!readOnly())">Toggle editor read-only</button>
        <button (click)="rowDisabled.set(!rowDisabled())">Toggle row disabled</button>
        <button (click)="revealRow()">Reveal optional row a</button>
        <output data-testid="optional-reveal">{{ encode(revealed()) }}</output>
        @if (interactionDemo) {
            <button (click)="submitPresentation()">Submit presentation</button>
            <button (click)="resetPresentation()">Reset presentation</button>
            <button (click)="always.set(!always())">Toggle always-visible errors</button>
            <button (click)="removeRow()">Remove presentation row a</button>
            <button (click)="recreateRow()">Recreate presentation row a</button>
            <button (click)="discardPresentation()">Discard presentation draft</button>
            <button (click)="startSave()">Start synthetic save</button>
            <button (click)="rejectSave()">Reject synthetic save</button>
            <button>Outside presentation target</button>
            <output data-testid="presentation-state">{{
                encode({ view: viewState(), touches: touches(), submission: submissionResult() })
            }}</output>
            <output data-testid="presentation-validation">{{
                encode(binding().validation)
            }}</output>
        }
        <aur-theme-panel>
            @if (interactionDemo) {
                <aur-feedback-summary [feedback]="binding().feedback" [reveal]="reveal" />
            }
            <aur-form
                [definition]="form()"
                [viewState]="interactionDemo ? viewState() : undefined"
                (viewStateChange)="viewState.set($event)"
                [contexts]="binding().contexts"
                [collectionContexts]="binding().collectionContexts"
                [readOnly]="readOnly()"
                (fieldEdit)="edit($event)"
                (collectionEdit)="cell($event)"
                (fieldTouched)="touch($event.path)"
                (collectionTouched)="touch($event.path)"
                (fieldChange)="legacy.update(increment)"
                (collectionChange)="legacy.update(increment)"
        /></aur-theme-panel>
        <aur-form
            [definition]="legacyForm"
            [contexts]="legacyContexts()"
            (fieldChange)="legacyValue.set($event.value); legacyChanges.update(increment)"
        />
        <output data-testid="optional-snapshot">{{ encode(session.state) }}</output>
        <output data-testid="optional-events">{{
            encode({ fields: fields(), cells: cells(), legacy: legacy(), last: last() })
        }}</output>
        <output data-testid="optional-legacy">{{
            encode({ value: legacyValue(), events: legacyChanges() })
        }}</output>`,
    styles: [
        ':host{display:block;min-width:0;padding:.5rem}button{font:inherit;max-width:100%;margin:.2rem}output{display:block;overflow-wrap:anywhere}',
    ],
})
export class OptionalEditorTestbed {
    readonly interactionDemo = new URLSearchParams(location.search).get('policy') === 'touched';
    readonly viewState = signal<FormViewState>({});
    readonly touches = signal<readonly ValuePath[]>([]);
    readonly always = signal(false);
    readonly submissionResult = signal('');
    readonly plan = computed<ObjectValidationPlan>(() => {
        if (!this.interactionDemo) return baselinePlan;
        const strict = {
            ...leaf,
            definition: {
                ...leaf.definition,
                required: true,
                nullable: false,
                constraints: { minimumLength: 3, maximumLength: 3 },
            },
        };
        return {
            kind: 'object',
            properties: {
                main: strict,
                disabled: strict,
                fixed: {
                    ...leaf,
                    definition: {
                        ...leaf.definition,
                        constraints: { pattern: { dialect: 'server', source: '.*' } },
                    },
                },
                rows: {
                    kind: 'collection',
                    row: { kind: 'object', properties: { choice: strict } },
                },
            },
        };
    });
    readonly theme = inject(ThemeService);
    readonly themes = [
        'default',
        'alternative',
        'cyberpunk',
        'vintage',
        'high-contrast',
        'feedback-messages-external',
    ];
    readonly tick = signal(0);
    readonly mode = signal('regular');
    readonly subset = signal(false);
    readonly alternateId = signal(false);
    readonly readOnly = signal(false);
    readonly rowDisabled = signal(false);
    readonly revealed = signal<boolean | null>(null);
    private readonly formView = viewChild(FormComposition);
    readonly fields = signal(0);
    readonly cells = signal(0);
    readonly legacy = signal(0);
    readonly last = signal<FormFieldEdit | DetailGridEdit | null>(null);
    readonly legacyValue = signal<FieldValue>('01');
    readonly legacyChanges = signal(0);
    readonly increment = (n: number) => n + 1;
    readonly encode = JSON.stringify;
    readonly request = computed<ControlRequest>(() => ({
        domain: { ...domain, values: this.subset() ? [null, false, 'false'] : domain.values },
        presentation: { mode: this.mode() },
    }));
    readonly controlId = computed(() =>
        this.alternateId() ? 'optional-alternative' : 'optional-exact',
    );
    readonly form = computed<FormDefinition>(() => ({
        id: 'optional',
        label: 'Optional document',
        fields: ['main', 'fixed', 'disabled'].map((id) => ({
            id,
            path: [prop(id)],
            kind: 'control',
            controlId: this.controlId(),
        })),
        collections: [{ id: 'rows', path: [prop('rows')] }],
    }));
    readonly session = new DocumentSession(
        createDocumentState({
            kind: 'object',
            properties: {
                main: field({ kind: 'value', value: '01' }),
                fixed: { ...field({ kind: 'value', value: '01' }), readOnly: true },
                disabled: { ...field({ kind: 'value', value: '01' }), disabled: true },
                rows: {
                    kind: 'collection',
                    ordered: true,
                    allowAdd: this.interactionDemo,
                    allowRemove: this.interactionDemo,
                    allowReorder: true,
                    rows: ['a', 'b'].map((key) => ({
                        key,
                        value: {
                            kind: 'object',
                            properties: { choice: field({ kind: 'value', value: '01' }) },
                        },
                    })),
                },
            },
        }),
    );
    readonly rawBinding = computed(() => {
        this.tick();
        const options: DocumentBindingOptions = {
            definition: this.form(),
            plan: this.plan(),
            fields: Object.fromEntries(
                ['main', 'fixed', 'disabled'].map((id) => [
                    id,
                    {
                        id: 'optional-' + id,
                        label:
                            id === 'main'
                                ? 'Optional value'
                                : id === 'fixed'
                                  ? 'Fixed optional'
                                  : 'Disabled optional',
                        control: this.request(),
                        describedBy: ['optional-help'],
                        help: 'Keep <em>exact</em> text; application help only.',
                    },
                ]),
            ),
            collections: {
                rows: {
                    label: 'Optional rows',
                    fields: {
                        choice: {
                            control: this.request(),
                            describedBy: ['optional-help'],
                            help: 'Row help <script>is plain text</script>.',
                            disabled: this.rowDisabled(),
                        },
                    },
                    columns: [
                        {
                            id: 'choice',
                            field: 'choice',
                            label: 'Row optional',
                            kind: 'control',
                            controlId: this.controlId(),
                        },
                    ],
                },
            },
        };
        return bindDocumentEditor(this.session, options);
    });
    readonly binding = computed(() =>
        this.interactionDemo
            ? presentDocumentEditor(this.rawBinding(), this.form(), {
                  localErrors: this.always() ? 'always' : 'touched-or-submitted',
                  viewState: this.viewState(),
              })
            : this.rawBinding(),
    );
    readonly legacyForm: FormDefinition = {
        id: 'legacy',
        label: 'Legacy optional',
        fields: [
            { id: 'legacy', kind: 'control', controlId: 'optional-exact', path: [prop('legacy')] },
        ],
    };
    readonly legacyContexts = computed(() => ({
        legacy: {
            id: 'legacy-optional',
            label: 'Legacy optional',
            value: this.legacyValue(),
            control: { domain, presentation: { mode: 'regular' } },
        },
    }));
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
    replace(input: EditingInput): void {
        this.session.change({ kind: 'field', path: [prop('main')], input });
        this.session.change({
            kind: 'field',
            path: [prop('rows'), { kind: 'row', key: 'a' }, prop('choice')],
            input,
        });
        this.tick.update(this.increment);
    }
    useDraft(): void {
        this.replace({ kind: 'raw', text: 'invalid\npartial-' });
    }
    reorder(): void {
        this.session.change({ kind: 'move-row', path: [prop('rows')], key: 'b', before: 'a' });
        this.tick.update(this.increment);
    }
    revealRow(): void {
        this.revealed.set(null);
        this.formView()?.revealPath(
            [prop('rows'), { kind: 'row', key: 'a' }, prop('choice')],
            (focused) => this.revealed.set(focused),
        );
    }
    readonly reveal = (path: ValuePath): Promise<boolean> =>
        new Promise((resolve) => {
            const form = this.formView();
            if (form) form.revealPath(path, resolve);
            else resolve(false);
        });
    touch(path: ValuePath): void {
        this.touches.update((paths) => [...paths, path]);
        this.viewState.update((state) => updateFormInteraction(state, { kind: 'touch', path }));
    }
    submitPresentation(): void {
        this.viewState.update((state) => updateFormInteraction(state, { kind: 'submit' }));
        this.submissionResult.set(this.session.submit(this.plan()).kind);
    }
    resetPresentation(): void {
        this.viewState.update((state) => updateFormInteraction(state, { kind: 'reset' }));
        this.touches.set([]);
    }
    removeRow(): void {
        const path: ValuePath = [prop('rows'), { kind: 'row', key: 'a' }];
        this.viewState.update((state) => updateFormInteraction(state, { kind: 'forget', path }));
        this.session.change({ kind: 'remove-row', path: [prop('rows')], key: 'a' });
        this.tick.update(this.increment);
    }
    recreateRow(): void {
        this.viewState.update((state) =>
            updateFormInteraction(state, {
                kind: 'forget',
                path: [prop('rows'), { kind: 'row', key: 'a' }],
            }),
        );
        this.session.change({
            kind: 'add-row',
            path: [prop('rows')],
            row: {
                key: 'a',
                value: {
                    kind: 'object',
                    properties: { choice: field({ kind: 'value', value: '01' }) },
                },
            },
        });
        this.tick.update(this.increment);
    }
    async discardPresentation(): Promise<void> {
        if ((await this.session.requestDiscard('QA discard', async () => true)) === 'allowed')
            this.resetPresentation();
        this.tick.update(this.increment);
    }
    startSave(): void {
        this.submissionResult.set(this.session.submit(baselinePlan).kind);
        this.tick.update(this.increment);
    }
    rejectSave(): void {
        if (this.session.save.kind === 'saving')
            this.session.resolve(this.session.save.submission, {
                kind: 'rejected',
                reason: 'validation',
                issues: [{ path: [prop('main')], code: 'qa', message: 'Server review required.' }],
            });
        this.tick.update(this.increment);
    }
}
