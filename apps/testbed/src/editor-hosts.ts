/** Installed-APF QA for runtime-owned document projections and theme replacement. */
import {
    Component,
    DestroyRef,
    ElementRef,
    computed,
    effect,
    inject,
    input,
    output,
    signal,
    untracked,
    viewChild,
    ViewContainerRef,
    type ComponentRef,
} from '@angular/core';
import {
    AurEditorValuePresentation,
    AurFormActionsPresentation,
    AurDetailActionsPresentation,
    DocumentSession,
    createDocumentState,
    bindDocumentEditor,
    applyDocumentFieldIntent,
    applyDocumentCollectionIntent,
    type FormActionsPresentation,
    type FormActionsPresentationContext,
    type DetailActionsPresentation,
    type DetailActionsPresentationContext,
    type DetailActionId,
    type DocumentBindingOptions,
    type DocumentField,
    type DocumentObject,
    type DocumentRow,
    type FormLayout,
    type ValuePath,
    AurI18n,
    FormComposition,
    SemanticField,
    ThemeService,
    createEditorBindingIdentity,
    type EditorPresentation,
    type EditorPresentationContext,
    type EditorRole,
    type EditorSurfaceIdentity,
    type PresenceAction,
    type PresencePresentation,
    type PresencePresentationContext,
    type EditingInput,
    type FormDefinition,
    type FormFieldDefinition,
    type FormFieldEdit,
    type FieldRendererContext,
    type FieldValue,
    type FormFieldChange,
    type FieldArtifact,
    EDITOR_KEYS,
} from '@alxarafe/ui-runtime';
import { DEFAULT_THEME } from '@alxarafe/ui-theme-default';
import { ALTERNATIVE_THEME } from '@alxarafe/ui-theme-alternative';
import { CYBERPUNK_THEME } from '@alxarafe/ui-theme-cyberpunk';
import { VINTAGE_THEME } from '@alxarafe/ui-theme-vintage';
import { HIGH_CONTRAST_THEME } from '@alxarafe/ui-theme-high-contrast';

const modes = [
    'boolean',
    'string',
    'text',
    'integer',
    'decimal',
    'uuid',
    'date',
    'time',
    'datetime',
    'enum',
    'binary',
    'selector',
    'optional',
] as const;
type HostMode = (typeof modes)[number];
const requestedMode = new URLSearchParams(location.search).get('field');
const initialMode: HostMode = modes.find((mode) => mode === requestedMode) ?? 'integer';
const scalarMode = new URLSearchParams(location.search).has('scalar');
let capturedPage: (() => unknown) | undefined;
let delegated: { emit(): void; alive(): boolean } | undefined;
@Component({
    template: `<label [for]="context().id">{{ context().label }}</label>
        <select
            [id]="context().id"
            [value]="context().value ?? ''"
            [disabled]="context().disabled || context().readOnly"
            (change)="choose($event)"
        >
            <option value="" disabled>Choose</option>
            @for (choice of context().choices ?? []; track choice) {
                <option [value]="choice">{{ choice }}</option>
            }
        </select>
        <button (click)="capture()">Capture delegated output</button>`,
})
class HostScalarRenderer {
    readonly synchronousEdits = true;
    readonly context = input.required<FieldRendererContext>();
    readonly valueChange = output<FieldValue>();
    private destroyed = false;
    constructor() {
        inject(DestroyRef).onDestroy(() => {
            this.destroyed = true;
        });
    }
    choose(event: Event): void {
        this.valueChange.emit((event.target as HTMLSelectElement).value);
    }
    capture(): void {
        delegated = { emit: () => this.valueChange.emit('02'), alive: () => !this.destroyed };
    }
}
let replay: (() => unknown) | undefined;
let capturedDraftAlive: (() => boolean) | undefined;
@Component({
    imports: [AurEditorValuePresentation],
    template: `<section
        data-testid="host-external"
        [attr.data-editor-key]="context().key"
        [attr.data-channel]="context().channel"
    >
        <aur-editor-value-presentation [context]="context()" />
        <button (click)="capture()">Capture host draft</button>
    </section>`,
})
class HostPresentation implements EditorPresentation {
    private readonly owner = inject(DestroyRef);
    readonly context = input.required<EditorPresentationContext>();
    private readonly display = viewChild.required(AurEditorValuePresentation);
    focus(role: EditorRole): boolean {
        return this.display().focus(role);
    }
    activeRole(): EditorRole | undefined {
        return this.display().activeRole();
    }
    reconcile(surface: EditorSurfaceIdentity): void {
        this.display().reconcile(surface);
    }
    capture(): void {
        const context = this.context(),
            surface = context.surfaces.find((s) => s.kind === 'text')!;
        capturedDraftAlive = () => !this.owner.destroyed;
        capturedPage = () => context.observe({ kind: 'page', direction: 'next' });
        replay = () =>
            context.observe({
                kind: 'text',
                surface: surface.identity,
                text: 'captured exact draft',
            });
    }
}
// A consumer-defined presentation, not a wrapper around the runtime's neutral UI.
let capturedPresence: { request(): boolean; alive(): boolean } | undefined;
@Component({
    standalone: true,
    template: `<section data-testid="host-presence">
        <p data-testid="host-presence-state" [attr.data-state]="context().state">
            {{ context().stateLabel }}
        </p>
        <div>
            @for (action of context().actions; track action.id) {
                <button
                    type="button"
                    [attr.data-host-action]="action.id"
                    [attr.aria-label]="action.accessibleLabel"
                    [attr.aria-describedby]="context().access.describedBy.join(' ') || null"
                    [disabled]="
                        action.disabled || context().access.disabled || context().access.readOnly
                    "
                    (click)="context().request(action.id)"
                >
                    {{ action.label }}
                </button>
            }
        </div>
        <button type="button" (click)="capture()">Capture host presence</button>
    </section>`,
})
class HostPresence implements PresencePresentation {
    readonly context = input.required<PresencePresentationContext>();
    private readonly root = inject<ElementRef<HTMLElement>>(ElementRef);
    private readonly owner = inject(DestroyRef);
    focus(action: PresenceAction): boolean {
        const node = [
            ...this.root.nativeElement.querySelectorAll<HTMLButtonElement>(
                'button[data-host-action]',
            ),
        ].find((button) => button.dataset['hostAction'] === action && !button.disabled);
        if (!node) return false;
        node.focus({ preventScroll: true });
        return node.ownerDocument.activeElement === node;
    }
    activeAction(): PresenceAction | undefined {
        const root = this.root.nativeElement;
        const node = root.ownerDocument.activeElement;
        return node && root.contains(node)
            ? this.context().actions.find(
                  (action) => action.id === node.getAttribute('data-host-action'),
              )?.id
            : undefined;
    }
    reconcile(): void {
        // Controlled native buttons have no mutable selection to restore.
    }
    capture(): void {
        const context = this.context();
        capturedPresence = {
            request: () => context.request('set-null'),
            alive: () => !this.owner.destroyed,
        };
    }
}
// Capture public action requests at their origin, with an independent liveness probe.
// This is QA-only presentation code; the application never calls an internal gate.
const documentRequests = new Map<string, { alive: () => boolean; request: () => boolean }>();
@Component({
    imports: [AurFormActionsPresentation],
    styles: [
        ':host{display:block;min-width:0;max-width:100%}',
        'button{max-width:100%;overflow-wrap:anywhere}',
    ],
    template: `<aur-form-actions-presentation [context]="context()" />
        @for (action of context().actions; track action.id) {
            <button type="button" (click)="capture(action.id, action.label)">
                Capture {{ action.label }}
            </button>
        }`,
})
class DocumentActionProbe implements FormActionsPresentation {
    readonly context = input.required<FormActionsPresentationContext>();
    private readonly display = viewChild.required(AurFormActionsPresentation);
    private readonly owner = inject(DestroyRef);
    focus(id: string): boolean {
        return this.display().focus(id);
    }
    activeAction(): string | undefined {
        return this.display().activeAction();
    }
    capture(id: string, label: string): void {
        const context = this.context();
        documentRequests.set(label, {
            alive: () => !this.owner.destroyed,
            request: () => context.request(id),
        });
    }
}
@Component({
    imports: [AurDetailActionsPresentation],
    styles: [
        ':host{display:block;min-width:0;max-width:100%}',
        'button{max-width:100%;overflow-wrap:anywhere}',
    ],
    template: `<aur-detail-actions-presentation [context]="context()" />
        @for (action of context().actions; track action.id) {
            <button type="button" (click)="capture(action.id, action.label)">
                Capture {{ action.label }}
            </button>
        }`,
})
class DocumentStructureProbe implements DetailActionsPresentation {
    readonly context = input.required<DetailActionsPresentationContext>();
    private readonly display = viewChild.required(AurDetailActionsPresentation);
    private readonly owner = inject(DestroyRef);
    focus(id: DetailActionId): boolean {
        return this.display().focus(id);
    }
    activeAction(): DetailActionId | undefined {
        return this.display().activeAction();
    }
    capture(id: DetailActionId, label: string): void {
        const context = this.context();
        documentRequests.set(label, {
            alive: () => !this.owner.destroyed,
            request: () => context.request(id),
        });
    }
}
const documentOwnerTheme = {
    id: 'document-owner',
    cssClass: 'theme-default',
    editors: Object.fromEntries(EDITOR_KEYS.map((key) => [key, HostPresentation])),
    components: {
        formActions: DocumentActionProbe,
        detailRowActions: DocumentStructureProbe,
        detailCollectionActions: DocumentStructureProbe,
    },
};
const ownerPath = (name: string): ValuePath => [{ kind: 'property', name }];
const ownerText = (value: string): DocumentField => ({
    kind: 'field',
    equality: { type: 'exact' },
    input: { kind: 'value', value },
});
const ownerRow = (key: string, value: string): DocumentRow => ({
    key,
    value: { kind: 'object', properties: { code: ownerText(value) } },
});
const ownerDocument = (title: string, code: string): DocumentObject => ({
    kind: 'object',
    properties: {
        title: ownerText(title),
        lines: {
            kind: 'collection',
            ordered: true,
            allowAdd: true,
            allowRemove: true,
            allowReorder: true,
            rows: [ownerRow('a', 'A'), ownerRow('b', code)],
        },
    },
});
const ownerAction = (id: string, label: string) => ({ id, label, enabled: true });
const ownerDefinition: FormDefinition = {
    id: 'document-owner-form',
    label: 'Document owner form',
    fields: [{ id: 'title', path: ownerPath('title'), artifact: 'field.STRING' }],
    collections: [{ id: 'lines', path: ownerPath('lines') }],
    actions: [
        ownerAction('root', 'Root action'),
        ownerAction('tab', 'Tab action'),
        ownerAction('section', 'Section action'),
    ],
};
const ownerLayout: FormLayout = {
    actions: [{ id: 'root' }],
    tabs: [
        {
            id: 'main',
            label: 'Main',
            actions: [{ id: 'tab' }],
            sections: [
                {
                    id: 'main-section',
                    label: 'Main section',
                    collapsible: false,
                    initiallyCollapsed: false,
                    actions: [{ id: 'section' }],
                    groups: [
                        {
                            id: 'main-group',
                            fields: [ownerPath('title')],
                            collections: [ownerPath('lines')],
                        },
                    ],
                },
            ],
        },
    ],
};
const ownerFieldPlan = {
    kind: 'field' as const,
    definition: {
        type: 'STRING' as const,
        required: true,
        nullable: false,
    },
};
const ownerOptions: DocumentBindingOptions = {
    definition: ownerDefinition,
    plan: {
        kind: 'object',
        properties: {
            title: ownerFieldPlan,
            lines: {
                kind: 'collection',
                row: { kind: 'object', properties: { code: ownerFieldPlan } },
            },
        },
    },
    fields: { title: { id: 'document-owner-title', label: 'Owner title' } },
    collections: {
        lines: {
            label: 'Owner lines',
            columns: [{ id: 'code', field: 'code', label: 'Code', artifact: 'field.STRING' }],
            actions: [ownerAction('collection', 'Collection action')],
            rowActions: (row) => [ownerAction('row', 'Business row ' + row.key)],
        },
    },
};

@Component({
    selector: 'qa-document-owner-probe',
    styles: [
        ':host{display:block;min-width:0;max-width:100%}',
        'output{display:block;min-width:0;max-width:100%;overflow-wrap:anywhere;white-space:pre-wrap}',
        'button{max-width:100%;overflow-wrap:anywhere}',
    ],
    template: `<button type="button" (click)="acceptAndReplay()">Accept save and replay</button>
        <button type="button" (click)="replaceAndReplay()">Replace session and replay</button>
        <button type="button" (click)="removeAndReplay(false)">Remove row and replay</button>
        <button type="button" (click)="removeAndReplay(true)">Replace row and replay</button>
        <button type="button" (click)="replayCaptured()">Replay captured document intents</button>
        <section aria-label="Document owner fields"><ng-container #documentTarget /></section>
        <output data-testid="document-owner-snapshot">{{ encode(snapshot()) }}</output>
        <output data-testid="document-owner-events">{{ encode(events()) }}</output>
        <output data-testid="document-owner-requests">{{ encode(requests()) }}</output>
        <output data-testid="document-owner-cell-alive">{{ cellAlive() }}</output>
        <output data-testid="document-owner-transition">{{ transition() }}</output>`,
})
class DocumentOwnerProbe {
    private readonly target = viewChild('documentTarget', { read: ViewContainerRef });
    private ref?: ComponentRef<FormComposition>;
    private session = new DocumentSession(createDocumentState(ownerDocument('Original', 'B')));
    readonly snapshot = signal(this.session.state.current);
    readonly events = signal<readonly (readonly unknown[])[]>([]);
    readonly requests = signal<readonly (readonly [string, boolean, boolean])[]>([]);
    readonly cellAlive = signal(false);
    readonly transition = signal('initial');
    readonly encode = JSON.stringify;
    constructor() {
        inject(ThemeService).activate('document-owner');
        documentRequests.clear();
        replay = undefined;
        capturedDraftAlive = undefined;
        effect(() => {
            const target = this.target();
            if (!target) return;
            untracked(() => {
                const ref = target.createComponent(FormComposition);
                this.ref = ref;
                ref.setInput('definition', ownerDefinition);
                ref.setInput('layout', ownerLayout);
                ref.instance.actionSelected.subscribe((id) => this.record(['form', id]));
                ref.instance.collectionActionSelected.subscribe((intent) =>
                    this.record([
                        'business',
                        intent.collectionId,
                        intent.rowKey ?? null,
                        intent.actionId,
                    ]),
                );
                ref.instance.fieldEdit.subscribe((intent) => {
                    this.record(['field', intent]);
                    applyDocumentFieldIntent(this.session, intent);
                    this.bind();
                });
                ref.instance.collectionEdit.subscribe((intent) => {
                    this.record(['cell', intent]);
                    applyDocumentCollectionIntent(this.session, intent);
                    this.bind();
                });
                ref.instance.collectionChange.subscribe((intent) => {
                    this.record(['structure', intent]);
                    applyDocumentCollectionIntent(this.session, intent, ownerRow('c', 'C'));
                    this.bind();
                });
                ref.instance.collectionPage.subscribe((intent) => this.record(['page', intent]));
                ref.instance.collectionTouched.subscribe((intent) =>
                    this.record(['touch', intent]),
                );
                this.bind();
            });
        });
    }
    private record(event: readonly unknown[]): void {
        this.events.update((events) => [...events, event]);
    }
    private bind(): void {
        const binding = bindDocumentEditor(this.session, ownerOptions);
        this.ref?.setInput('contexts', binding.contexts);
        this.ref?.setInput('collectionContexts', binding.collectionContexts);
        this.ref?.setInput('editingIdentity', binding.editingIdentity);
        this.snapshot.set(this.session.state.current);
    }
    replayCaptured(): void {
        this.requests.set(
            [...documentRequests].map(
                ([label, captured]) => [label, captured.alive(), captured.request()] as const,
            ),
        );
        this.cellAlive.set(capturedDraftAlive?.() ?? false);
        replay?.();
        this.snapshot.set(this.session.state.current);
    }
    acceptAndReplay(): void {
        const result = this.session.submit(ownerOptions.plan);
        if (
            result.kind !== 'ready' ||
            !this.session.resolve(result.submission, {
                kind: 'accepted',
                document: result.submission.document,
            })
        )
            throw new Error('QA authoritative acceptance failed');
        // The session has retired its identities; the parent has not been rebound yet.
        this.replayCaptured();
        this.bind();
        this.transition.set('accepted');
    }
    replaceAndReplay(): void {
        this.session = new DocumentSession(
            createDocumentState(ownerDocument('Replacement', 'New B')),
        );
        this.bind();
        this.replayCaptured();
        this.transition.set('replaced');
    }
    removeAndReplay(reuseKey: boolean): void {
        this.session.change({ kind: 'remove-row', path: ownerPath('lines'), key: 'b' });
        if (reuseKey)
            this.session.change({
                kind: 'add-row',
                path: ownerPath('lines'),
                row: ownerRow('b', 'New B'),
            });
        // Set the current parent projection while the previous child is still mounted.
        this.bind();
        this.replayCaptured();
        this.transition.set(reuseKey ? 'row-replaced' : 'row-removed');
    }
}

export const EDITOR_HOST_THEMES = [
    {
        ...DEFAULT_THEME,
        overrides: { ...DEFAULT_THEME.overrides, 'field.ENUM': HostScalarRenderer },
    },
    ALTERNATIVE_THEME,
    CYBERPUNK_THEME,
    VINTAGE_THEME,
    HIGH_CONTRAST_THEME,
    ...(new URLSearchParams(location.search).has('document-owner-probe')
        ? [documentOwnerTheme]
        : []),
    {
        id: 'host-external',
        cssClass: 'theme-default',
        editors: Object.fromEntries(EDITOR_KEYS.map((key) => [key, HostPresentation])),
    },
    {
        id: 'host-presence',
        cssClass: 'theme-default',
        components: { presence: HostPresence },
    },
];
// Exercise the parent input boundary directly using Angular's public ComponentRef API.
// A captured renderer is deliberately replayed in the same turn as a parent input
// change, before Angular delivers the new inputs to its existing child view.
@Component({
    selector: 'qa-owner-admission-probe',
    template: `<button type="button" (click)="replayCaptured()">Replay current field</button>
        <button type="button" (click)="replaceContext(false)">Replace context and replay</button>
        <button type="button" (click)="replaceContext(true)">Replace record and replay</button>
        <button type="button" (click)="lockAndReplay()">Lock parent and replay</button>
        <button type="button" (click)="unlock()">Unlock parent</button>
        <button type="button">Focus outside</button>
        <section aria-label="Owner probe field"><ng-container #probeTarget /></section>
        <output data-testid="probe-value">{{ encode(value()) }}</output>
        <output data-testid="probe-counts">{{ encode([changes(), edits(), pages()]) }}</output>
        <output data-testid="probe-touched">{{ touches() }}</output>
        <output data-testid="probe-replays">{{ replays() }}</output>
        <output data-testid="probe-alive">{{ aliveAtReplay() }}</output>`,
})
class OwnerAdmissionProbe {
    private readonly theme = inject(ThemeService);
    private readonly target = viewChild('probeTarget', { read: ViewContainerRef });
    private readonly manual = new URLSearchParams(location.search).has('manual');
    private readonly trackTouch = new URLSearchParams(location.search).has('touch');
    private ref?: ComponentRef<SemanticField> | ComponentRef<FormComposition>;
    private identity = createEditorBindingIdentity();
    private readonly field: FormFieldDefinition = {
        id: 'probe',
        path: [{ kind: 'property', name: 'probe' }],
        artifact: 'field.ENUM',
    };
    private readonly definition: FormDefinition = {
        id: 'probe-form',
        label: 'Owner probe form',
        fields: [this.field],
    };
    readonly value = signal<EditingInput>(
        scalarMode ? { kind: 'value', value: '01' } : { kind: 'raw', text: 'initial draft' },
    );
    readonly changes = signal(0);
    readonly edits = signal(0);
    readonly pages = signal(0);
    readonly touches = signal(0);
    readonly replays = signal(0);
    readonly aliveAtReplay = signal(false);
    readonly encode = JSON.stringify;
    private readonly increment = (value: number) => value + 1;
    constructor() {
        if (!scalarMode) this.theme.activate('host-external');
        effect(() => {
            const target = this.target();
            if (!target) return;
            untracked(() => {
                const ref = this.manual
                    ? target.createComponent(SemanticField)
                    : target.createComponent(FormComposition);
                this.ref = ref;
                if (this.manual) ref.setInput('field', this.field);
                else ref.setInput('definition', this.definition);
                ref.instance.fieldChange.subscribe((event) => {
                    this.changes.update(this.increment);
                    this.value.set({ kind: 'value', value: event.value });
                    this.bindContext();
                });
                ref.instance.fieldEdit.subscribe((event) => {
                    this.edits.update(this.increment);
                    this.value.set(event.input);
                    this.bindContext();
                });
                ref.instance.fieldPage.subscribe(() => this.pages.update(this.increment));
                ref.instance.fieldTouched.subscribe(() => this.touches.update(this.increment));
                this.bindContext();
            });
        });
    }
    private bindContext(): void {
        const value = this.value();
        const context: FieldRendererContext = {
            id: 'owner-probe-value',
            label: 'Probe value',
            value: scalarMode && value.kind === 'value' ? value.value : null,
            editingIdentity: this.identity,
            choices: ['01', '02'],
            ...(scalarMode
                ? {}
                : {
                      documentInput: value,
                      selector: {
                          options: [
                              { value: '01', label: 'First option' },
                              { value: '02', label: 'Second option' },
                          ],
                          previous: false,
                          next: true,
                      },
                  }),
            ...(this.trackTouch ? { interaction: { touched: false, submitted: false } } : {}),
        };
        if (this.manual) this.ref?.setInput('context', context);
        else {
            this.ref?.setInput('contexts', { probe: context });
            this.ref?.setInput('editingIdentity', this.identity);
        }
    }
    replayCaptured(): void {
        this.replays.update(this.increment);
        this.aliveAtReplay.set(
            scalarMode ? (delegated?.alive() ?? false) : (capturedDraftAlive?.() ?? false),
        );
        if (scalarMode) delegated?.emit();
        else {
            capturedPage?.();
            replay?.();
        }
    }
    replaceContext(record: boolean): void {
        if (record) this.identity = createEditorBindingIdentity();
        this.value.set(
            scalarMode
                ? { kind: 'value', value: '01' }
                : { kind: 'raw', text: 'replacement draft' },
        );
        this.bindContext();
        this.replayCaptured();
    }
    lockAndReplay(): void {
        this.ref?.setInput('readOnly', true);
        this.replayCaptured();
    }
    unlock(): void {
        this.ref?.setInput('readOnly', false);
    }
}
@Component({
    selector: 'qa-testbed',
    imports: [FormComposition, OwnerAdmissionProbe, DocumentOwnerProbe],
    template: `@if (documentOwnerProbe) {
            <qa-document-owner-probe />
        } @else if (ownerProbe) {
            <qa-owner-admission-probe />
        } @else {
            <button (click)="theme.activate('host-external')">Replace host presentation</button>
            <button (click)="theme.activate('default')">Restore host Default</button>
            <button (click)="theme.activate('alternative')">Use host Alternative</button>
            <button (click)="theme.activate('cyberpunk')">Use host Cyberpunk</button>
            <button (click)="theme.activate('vintage')">Use host Vintage</button>
            <button (click)="theme.activate('high-contrast')">Use host High Contrast</button>
            <button (click)="theme.activate('host-presence')">Replace host presence</button>
            <button (click)="replayPresence()">Replay host presence</button>
            <button (click)="replaceAndReplayPresence()">Replace presence and replay</button>
            <button (click)="i18n.setLanguage('es')">Host Spanish</button>
            <output data-testid="presence-admitted">{{ presenceAdmitted() }}</output>
            <output data-testid="presence-alive-at-replay">{{ presenceAliveAtReplay() }}</output>
            <button (click)="readonly.update(toggle)">Host readonly</button>
            <button (click)="identity.set(createIdentity())">Replace host owner</button>
            <button (click)="replay()">Replay host draft</button>
            <button (click)="form.revealPath(path)">Reveal host field</button>
            <button (click)="mode.set('enum')">Use ENUM host</button>
            <button (click)="mode.set('optional')">Use optional host</button>
            <button (click)="retarget.update(toggle)">Replace host path</button>
            <button (click)="replaceAndReplay()">Replace presentation and replay delegate</button>
            <output data-testid="delegate-alive-at-replay">{{ aliveAtReplay() }}</output>
            <button (click)="optionsChanged.update(toggle)">Change host options</button>
            <button (click)="replayPage()">Replay host page</button>
            <output data-testid="host-pages">{{ pages() }}</output>
            <aur-form
                #form
                [definition]="definition()"
                [contexts]="contexts()"
                (fieldEdit)="edit($event)"
                (fieldChange)="change($event)"
                (fieldPage)="pages.update(increment)"
            />
            <output data-testid="host-input">{{ encode(value()) }}</output>
            <output data-testid="host-events">{{ events() }}</output>
            <output data-testid="host-scalar">{{ scalar() }}</output>
        }`,
})
export class EditorHostsTestbed {
    readonly documentOwnerProbe = new URLSearchParams(location.search).has('document-owner-probe');
    readonly ownerProbe = new URLSearchParams(location.search).has('owner-probe');
    readonly theme = inject(ThemeService);
    readonly i18n = inject(AurI18n);
    readonly presenceAdmitted = signal<boolean | null>(null);
    readonly presenceAliveAtReplay = signal(false);
    readonly createIdentity = createEditorBindingIdentity;
    readonly identity = signal(createEditorBindingIdentity());
    readonly path = [{ kind: 'property' as const, name: 'exact' }];
    readonly mode = signal<HostMode>(initialMode);
    readonly optionsChanged = signal(false);
    readonly pages = signal(0);
    readonly retarget = signal(false);
    readonly aliveAtReplay = signal(false);
    readonly definition = computed<FormDefinition>(() => ({
        id: 'host-form',
        label: 'Host form',
        fields: [
            {
                id: 'exact',
                path: this.retarget() ? [{ kind: 'property', name: 'replacement' }] : this.path,
                ...(this.mode() === 'optional'
                    ? { kind: 'control', controlId: 'form-flag' }
                    : {
                          artifact:
                              this.mode() === 'selector'
                                  ? 'field.ENUM'
                                  : (`field.${this.mode().toUpperCase()}` as FieldArtifact),
                      }),
            },
        ],
    }));
    readonly value = signal<EditingInput>(
        initialMode === 'boolean' || (initialMode === 'optional' && scalarMode)
            ? { kind: 'value', value: false }
            : { kind: 'raw', text: ' +001.230000000000000000e- ' },
    );
    readonly readonly = signal(false);
    readonly events = signal(0);
    readonly scalar = signal(0);
    readonly toggle = (v: boolean) => !v;
    readonly increment = (v: number) => v + 1;
    readonly encode = JSON.stringify;
    readonly scalarProjection = computed(() => {
        const input = this.value();
        return input.kind === 'raw' ? input.text : input.kind === 'value' ? input.value : null;
    });
    readonly contexts = computed(() => ({
        exact: {
            id: this.mode() === 'enum' && this.retarget() ? 'host-exact-replaced' : 'host-exact',
            label: 'Host exact',
            value: scalarMode ? this.scalarProjection() : null,
            ...(scalarMode ? {} : { documentInput: this.value() }),
            editingIdentity: this.identity(),
            readOnly: this.readonly(),
            help: 'Host help',
            feedback: ['Host feedback'],
            invalid: true,
            ...(['enum', 'selector'].includes(this.mode()) ? { choices: ['01', '02'] } : {}),
            ...(this.mode() === 'selector'
                ? {
                      selector: {
                          options: [
                              { value: this.optionsChanged() ? '02' : '01', label: 'Host option' },
                          ],
                          previous: false,
                          next: true,
                      },
                  }
                : {}),
            ...(this.mode() === 'time'
                ? {
                      timeDefinition: {
                          type: 'TIME' as const,
                          required: false,
                          nullable: true,
                          format: 'local-time' as const,
                          fractionalDigits: 0,
                      },
                  }
                : {}),
        },
    }));
    edit(event: FormFieldEdit): void {
        this.events.update(this.increment);
        this.value.set(event.input);
    }
    change(event: FormFieldChange): void {
        this.scalar.update(this.increment);
        this.value.set({ kind: 'value', value: event.value });
    }
    replayPage(): void {
        capturedPage?.();
    }
    replaceAndReplay(): void {
        this.theme.activate('host-external');
        this.aliveAtReplay.set(delegated?.alive() ?? false);
        delegated?.emit();
    }
    replayPresence(): void {
        this.presenceAliveAtReplay.set(capturedPresence?.alive() ?? false);
        this.presenceAdmitted.set(capturedPresence?.request() ?? false);
    }
    replaceAndReplayPresence(): void {
        this.theme.activate('default');
        this.replayPresence();
    }
    replay(): void {
        replay?.();
    }
}
