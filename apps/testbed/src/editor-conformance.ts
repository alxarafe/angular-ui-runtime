/** SPDX-License-Identifier: Apache-2.0 */
// Independent installed-APF consumer. Only host-selected renderer attachments are reused.
import {
    Component,
    ElementRef,
    computed,
    inject,
    input,
    output,
    signal,
    viewChildren,
} from '@angular/core';
import {
    AurEditorRendererOutlet,
    AurI18n,
    FormComposition,
    ThemeService,
    ThemeResolver,
    EDITOR_KEYS,
    createEditorBindingIdentity,
    type ChoicePageDirection,
    type EditorKey,
    type EditorObservation,
    type EditorPresentation,
    type EditorPresentationContext,
    type EditorRole,
    type EditorSurfaceIdentity,
    type EditingInput,
    type FieldArtifact,
    type FieldRenderer,
    type FieldRendererContext,
    type FieldValue,
    type FormDefinition,
    type FormFieldChange,
    type FormFieldContexts,
    type FormFieldEdit,
    type OptionalControlDefinition,
    type ThemeDefinition,
} from '@alxarafe/ui-runtime';
import { CONFORMANCE_ARTIFACTS, ARTIFACT_CONFORMANCE_THEME } from './artifact-conformance';

let replay: (() => boolean) | undefined;

@Component({
    selector: 'qa-conformance-editor',
    imports: [AurEditorRendererOutlet],
    template: `<section
        [attr.data-editor-key]="context().key"
        [attr.data-channel]="context().channel"
    >
        @for (surface of context().surfaces; track surface.identity) {
            <div class="surface">
                @if (surface.kind === 'renderer') {
                    <aur-editor-renderer-outlet [context]="context()" [surface]="surface" />
                } @else {
                    <label [for]="surface.access.id">{{ surface.access.label }}</label>
                    @switch (surface.kind) {
                        @case ('text') {
                            @if (surface.multiline) {
                                <textarea
                                    #control
                                    [id]="surface.access.id"
                                    [value]="surface.text"
                                    [disabled]="surface.access.disabled"
                                    [readOnly]="surface.access.readOnly"
                                    [attr.aria-describedby]="
                                        surface.access.describedBy.join(' ') || null
                                    "
                                    [attr.aria-invalid]="surface.access.invalid || null"
                                    (input)="
                                        request({
                                            kind: 'text',
                                            surface: surface.identity,
                                            text: control.value,
                                        })
                                    "
                                ></textarea>
                            } @else {
                                <input
                                    #control
                                    type="text"
                                    [id]="surface.access.id"
                                    [value]="surface.text"
                                    [disabled]="surface.access.disabled"
                                    [readOnly]="surface.access.readOnly"
                                    [attr.aria-describedby]="
                                        surface.access.describedBy.join(' ') || null
                                    "
                                    [attr.aria-invalid]="surface.access.invalid || null"
                                    (input)="
                                        request({
                                            kind: 'text',
                                            surface: surface.identity,
                                            text: control.value,
                                        })
                                    "
                                />
                            }
                        }
                        @case ('boolean') {
                            <input
                                #control
                                type="checkbox"
                                [id]="surface.access.id"
                                [checked]="surface.checked"
                                [disabled]="surface.access.disabled || surface.access.readOnly"
                                [attr.aria-describedby]="
                                    surface.access.describedBy.join(' ') || null
                                "
                                [attr.aria-invalid]="surface.access.invalid || null"
                                (change)="
                                    request({
                                        kind: 'boolean',
                                        surface: surface.identity,
                                        checked: control.checked,
                                    })
                                "
                            />
                        }
                        @case ('native') {
                            <input
                                #control
                                [type]="surface.type"
                                [id]="surface.access.id"
                                [value]="surface.text"
                                [min]="surface.min"
                                [max]="surface.max"
                                [attr.step]="surface.step ?? null"
                                [disabled]="surface.access.disabled"
                                [readOnly]="surface.access.readOnly"
                                [attr.aria-describedby]="
                                    surface.access.describedBy.join(' ') || null
                                "
                                [attr.aria-invalid]="surface.access.invalid || null"
                                (input)="
                                    request({
                                        kind: 'native-input',
                                        surface: surface.identity,
                                        text: control.value,
                                    })
                                "
                            />
                        }
                        @case ('selection') {
                            <select
                                #control
                                [id]="surface.access.id"
                                [value]="surface.selected"
                                [disabled]="surface.access.disabled || surface.access.readOnly"
                                [attr.aria-describedby]="
                                    surface.access.describedBy.join(' ') || null
                                "
                                [attr.aria-invalid]="surface.access.invalid || null"
                                (change)="
                                    request({
                                        kind: 'selection',
                                        surface: surface.identity,
                                        token: control.value,
                                    })
                                "
                            >
                                @for (option of surface.options; track option.token) {
                                    <option
                                        [value]="option.token"
                                        [disabled]="option.disabled"
                                        [selected]="option.token === surface.selected"
                                    >
                                        {{ option.label }}
                                    </option>
                                }
                            </select>
                        }
                    }
                }
            </div>
        }
        @if (context().paging; as page) {
            <div
                role="group"
                [attr.aria-busy]="page.busy || null"
                [attr.aria-label]="
                    i18n.translate({
                        id: 'aur.editor.choicePages',
                        parameters: { label: context().surfaces[0]?.access?.label ?? '' },
                    })
                "
            >
                <button
                    type="button"
                    data-page-role="previous"
                    [disabled]="page.busy || !page.previous || blocked()"
                    (click)="request({ kind: 'page', direction: 'previous' })"
                >
                    {{ i18n.translate({ id: 'aur.editor.previousChoices' }) }}
                </button>
                <button
                    type="button"
                    data-page-role="next"
                    [disabled]="page.busy || !page.next || blocked()"
                    (click)="request({ kind: 'page', direction: 'next' })"
                >
                    {{ i18n.translate({ id: 'aur.editor.nextChoices' }) }}
                </button>
                @if (page.label) {
                    <span>{{ page.label }}</span>
                }
                @if (page.busy) {
                    <span role="status">{{
                        i18n.translate({ id: 'aur.editor.loadingChoices' })
                    }}</span>
                }
                @if (page.error) {
                    <p role="alert" [id]="context().surfaces[0]?.access?.id + '-choices-error'">
                        {{ page.error }}
                    </p>
                }
            </div>
        }
    </section>`,
    styles: [
        ':host{display:block;min-width:0}section{display:grid;gap:.25rem;border-inline-start:3px solid currentColor;padding-inline-start:.5rem}.surface{min-width:0}label{display:block}input,select,textarea,button{box-sizing:border-box;font:inherit;max-width:100%;min-height:2.5rem}textarea,input[type=text]{width:100%}:focus-visible{outline:3px solid currentColor}',
        ':host-context(.qa-whole-conformance) section{gap:var(--aur-field-gap);border-color:var(--aur-accent);padding-inline-start:var(--aur-space-1)}:host-context(.qa-whole-conformance) label{font-size:var(--aur-label-size);font-weight:var(--aur-label-weight)}:host-context(.qa-whole-conformance) :is(input,textarea,select,button){min-height:var(--aur-control-min-height);padding:var(--aur-control-padding);background:var(--aur-control-surface);color:var(--aur-control-text);border:var(--aur-border-width) solid var(--aur-control-border);border-radius:var(--aur-radius);accent-color:var(--aur-control-accent)}:host-context(.qa-whole-conformance) :is(input,textarea)[readonly]{background:var(--aur-read-only-surface)}:host-context(.qa-whole-conformance) :disabled{opacity:var(--aur-disabled-opacity);color:var(--aur-disabled-text)}:host-context(.qa-whole-conformance) :focus-visible{outline:var(--aur-focus-width) solid var(--aur-focus-color);outline-offset:var(--aur-focus-offset)}',
    ],
})
export class ConformanceEditor implements EditorPresentation {
    readonly context = input.required<EditorPresentationContext>();
    protected readonly i18n = inject(AurI18n);
    private readonly root = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    private readonly renderers = viewChildren(AurEditorRendererOutlet);
    protected blocked(): boolean {
        return this.context().surfaces.some(
            (surface) => surface.access.disabled || surface.access.readOnly,
        );
    }
    protected request(observation: EditorObservation): void {
        const origin = this.context();
        replay = () => origin.observe(observation).admitted;
        origin.observe(observation);
    }
    private control(
        id: string,
    ): HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement | undefined {
        return Array.from(
            this.root.querySelectorAll<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>(
                'input,textarea,select',
            ),
        ).find((node) => node.id === id);
    }
    private pageButton(role: EditorRole): HTMLButtonElement | undefined {
        return Array.from(
            this.root.querySelectorAll<HTMLButtonElement>('button[data-page-role]'),
        ).find((node) => node.dataset['pageRole'] === role);
    }
    focus(role: EditorRole): boolean {
        const surface = this.context().surfaces.find((item) => item.role === role);
        if (surface?.kind === 'renderer')
            return (
                this.renderers()
                    .find((outlet) => outlet.surface().identity === surface.identity)
                    ?.focus() === true
            );
        const node = surface ? this.control(surface.access.id) : this.pageButton(role);
        if (!node || node.disabled) return false;
        node.focus({ preventScroll: true });
        return node.ownerDocument.activeElement === node;
    }
    activeRole(): EditorRole | undefined {
        const renderer = this.renderers().find((outlet) => outlet.active());
        if (renderer) return renderer.surface().role;
        const active = this.root.ownerDocument.activeElement;
        if (!active || !this.root.contains(active)) return undefined;
        return (
            this.context().surfaces.find((surface) => this.control(surface.access.id) === active)
                ?.role ??
            (['previous', 'next'] as const).find((role) => this.pageButton(role) === active)
        );
    }
    reconcile(identity: EditorSurfaceIdentity): void {
        const surface = this.context().surfaces.find((item) => item.identity === identity);
        if (!surface) return;
        if (surface.kind === 'renderer') {
            this.renderers()
                .find((outlet) => outlet.surface().identity === identity)
                ?.reconcile();
            return;
        }
        const node = this.control(surface.access.id);
        if (!node) return;
        if (surface.kind === 'boolean') (node as HTMLInputElement).checked = surface.checked;
        else {
            const value = surface.kind === 'selection' ? surface.selected : surface.text;
            if (node.value !== value) node.value = value;
        }
    }
}

// The scalar ENUM artifact from B has a static choice catalogue. This renderer also
// represents the paged projection, including current off-page values and busy state.
@Component({
    selector: 'qa-conformance-choice',
    template: `<label [for]="context().id">{{ context().label }}</label>
        <select
            #control
            [id]="context().id"
            [disabled]="blocked()"
            [attr.aria-describedby]="context().describedBy?.join(' ') || null"
            [attr.aria-invalid]="context().invalid || null"
            (change)="choose(control.selectedIndex)"
        >
            <option [selected]="context().value === null" [disabled]="!!context().documentInput">
                No value
            </option>
            @for (option of options(); track option.value) {
                <option [selected]="context().value === option.value" [disabled]="option.disabled">
                    {{ option.label }}
                </option>
            }
        </select>`,
    styles: [
        ':host-context(.qa-whole-conformance) select{box-sizing:border-box;max-width:100%;font:inherit;min-height:var(--aur-control-min-height);padding:var(--aur-control-padding);background:var(--aur-control-surface);color:var(--aur-control-text);border:var(--aur-border-width) solid var(--aur-control-border);border-radius:var(--aur-radius)}:host-context(.qa-whole-conformance) label{display:block;font-size:var(--aur-label-size);font-weight:var(--aur-label-weight)}:host-context(.qa-whole-conformance) select:disabled{opacity:var(--aur-disabled-opacity);color:var(--aur-disabled-text)}:host-context(.qa-whole-conformance) :focus-visible{outline:var(--aur-focus-width) solid var(--aur-focus-color);outline-offset:var(--aur-focus-offset)}',
    ],
})
class ConformanceChoice implements FieldRenderer {
    readonly context = input.required<FieldRendererContext>();
    readonly valueChange = output<FieldValue>();
    readonly synchronousEdits = true as const;
    readonly blocked = computed(
        () =>
            !!(this.context().disabled || this.context().readOnly || this.context().selector?.busy),
    );
    readonly options = computed(() => {
        const context = this.context(),
            page = context.selector;
        if (!page)
            return (context.choices ?? []).map((value) => ({
                value,
                label: value || 'Empty text',
                disabled: false,
            }));
        const options = page.options.map((option) => ({ ...option, disabled: false }));
        if (page.current && !options.some((option) => option.value === page.current!.value))
            options.unshift({ ...page.current, disabled: true });
        return options;
    });
    choose(index: number): void {
        if (this.blocked()) return;
        if (index === 0 && !this.context().documentInput) this.valueChange.emit(null);
        const option = this.options()[index - 1];
        if (option && !option.disabled) this.valueChange.emit(option.value);
    }
}

const domain = { semantic: 'qa-conformance-flag', values: [false, true] };
export const EDITOR_CONFORMANCE_CONTROLS: readonly OptionalControlDefinition[] = [
    { id: 'conformance-flag', domain },
];
export const EDITOR_CONFORMANCE_THEME: ThemeDefinition = {
    ...ARTIFACT_CONFORMANCE_THEME,
    id: 'editor-conformance-external',
    overrides: { ...CONFORMANCE_ARTIFACTS, 'field.ENUM': ConformanceChoice },
    controls: { 'conformance-flag': { component: CONFORMANCE_ARTIFACTS['field.BOOLEAN'], domain } },
    editors: Object.fromEntries(EDITOR_KEYS.map((key) => [key, ConformanceEditor])),
};
// Same artifacts/controls with the editor presentation omitted for isolated replacement.
export const EDITOR_ARTIFACT_THEME: ThemeDefinition = {
    ...EDITOR_CONFORMANCE_THEME,
    id: 'editor-conformance-artifacts',
    editors: {},
};

const ids = EDITOR_KEYS;
const initialValue = (key: EditorKey): FieldValue => {
    switch (key) {
        case 'field.BOOLEAN':
        case 'optional-control':
            return false;
        case 'field.ENUM':
        case 'choice-selector':
            return '01';
        case 'field.INTEGER':
            return '18446744073709551615';
        case 'field.DECIMAL':
            return '12345678901234567890.0000000001';
        case 'field.DATE':
            return '2026-12-08';
        case 'field.TIME':
            return '12:34:56';
        case 'field.DATETIME':
            return '2026-12-08T12:34:56.1234567+01:00';
        case 'field.UUID':
            return '550e8400-e29b-41d4-a716-446655440000';
        case 'field.BINARY':
            return 'AAEC/w==';
        default:
            return 'Initial text';
    }
};
const fieldId = (key: EditorKey) => 'external-' + key.replace('.', '-');
@Component({
    selector: 'qa-testbed',
    imports: [FormComposition],
    template: `<h1>External controlled editor QA</h1>
        <div class="toolbar">
            <button type="button" (click)="theme.activate('editor-conformance-artifacts')">
                Fallback editor
            </button>
            <button type="button" (click)="theme.activate('editor-conformance-external')">
                External editor
            </button>
            <button type="button" (click)="readonly.update(toggle)">Toggle read only</button>
            <button type="button" (click)="disabled.update(toggle)">Toggle disabled</button>
            <button type="button" (click)="identity.set(newIdentity())">Replace binding</button>
            <button type="button" (click)="replayLast()">Replay observation</button>
            <button type="button" (click)="busy.update(toggle)">Toggle page busy</button>
            <button type="button" (click)="holdPage.set(true)">Hold page</button>
            <button type="button" (click)="optionalRaw()">Optional raw</button>
            <button type="button" (click)="i18n.setLanguage('es')">Spanish</button>
        </div>
        <aur-form
            [definition]="definition"
            [contexts]="contexts()"
            (fieldChange)="scalar($event)"
            (fieldEdit)="edit($event)"
            (fieldPage)="page($event.direction)"
        />
        <pre data-testid="editor-conformance-resolution">{{ encode(resolution()) }}</pre>
        <pre data-testid="editor-conformance-inputs">{{ encode(values()) }}</pre>
        <pre data-testid="editor-conformance-events">{{ encode(events()) }}</pre>
        <pre data-testid="editor-conformance-pages">{{ encode(pages()) }}</pre>
        <output data-testid="editor-conformance-replay">{{ replayed() }}</output>`,
    styles: [
        ':host{display:block;min-width:0;padding:.5rem}.toolbar{display:flex;flex-wrap:wrap;gap:.5rem}pre{white-space:pre-wrap;overflow-wrap:anywhere}',
    ],
})
export class EditorConformanceTestbed {
    readonly theme = inject(ThemeService);
    readonly i18n = inject(AurI18n);
    private readonly resolver = inject(ThemeResolver);
    readonly lossless = !new URLSearchParams(location.search).has('scalar');
    readonly encode = JSON.stringify;
    readonly toggle = (value: boolean) => !value;
    readonly newIdentity = createEditorBindingIdentity;
    readonly identity = signal(createEditorBindingIdentity());
    readonly readonly = signal(false);
    readonly disabled = signal(false);
    readonly busy = signal(false);
    readonly replayed = signal<boolean | null>(null);
    readonly values = signal<Record<string, EditingInput>>(
        Object.fromEntries(
            ids.map((key) => [key, { kind: 'value' as const, value: initialValue(key) }]),
        ),
    );
    readonly events = signal<
        readonly { channel: 'scalar' | 'lossless'; event: FormFieldChange | FormFieldEdit }[]
    >([]);
    readonly pages = signal<readonly ChoicePageDirection[]>([]);
    readonly secondPage = signal(false);
    readonly holdPage = signal(false);
    readonly resolution = computed(() =>
        ids.map((key) => ({
            key,
            source: this.resolver.resolveEditor(key).source,
            external: this.resolver.resolveEditor(key).component === ConformanceEditor,
        })),
    );
    readonly definition: FormDefinition = {
        id: 'external-editors',
        label: 'Controlled editor form',
        fields: ids.map((key) => ({
            id: key,
            path: [{ kind: 'property', name: key }],
            ...(key === 'optional-control'
                ? { kind: 'control' as const, controlId: 'conformance-flag' }
                : { artifact: (key === 'choice-selector' ? 'field.ENUM' : key) as FieldArtifact }),
        })),
    };
    readonly contexts = computed<FormFieldContexts>(() =>
        Object.fromEntries(
            ids.map((key) => {
                const value = this.values()[key]!;
                const scalar =
                    value.kind === 'value' ? value.value : value.kind === 'raw' ? value.text : null;
                const context: FieldRendererContext = {
                    id: fieldId(key),
                    label: key,
                    value: scalar,
                    ...(this.lossless ? { documentInput: value } : {}),
                    editingIdentity: this.identity(),
                    disabled: this.disabled(),
                    readOnly: this.readonly(),
                    ...(key === 'field.INTEGER'
                        ? {
                              help: 'Exact integer help',
                              feedback: ['Exact integer feedback'],
                              invalid: true,
                          }
                        : {}),
                    ...(key === 'field.ENUM' ? { choices: ['01', '02', ''] } : {}),
                    ...(key === 'choice-selector'
                        ? {
                              selector: {
                                  options: [
                                      {
                                          value: this.secondPage() ? '02' : '01',
                                          label: this.secondPage()
                                              ? 'Second choice'
                                              : 'First choice',
                                      },
                                  ],
                                  previous: this.secondPage(),
                                  next: !this.secondPage(),
                                  busy: this.busy(),
                                  ...(scalar === '01' || scalar === '02'
                                      ? {
                                            current: {
                                                value: scalar,
                                                label:
                                                    scalar === '01'
                                                        ? 'First choice'
                                                        : 'Second choice',
                                            },
                                        }
                                      : {}),
                              },
                          }
                        : {}),
                    ...(key === 'field.TIME'
                        ? {
                              timeDefinition: {
                                  type: 'TIME',
                                  required: false,
                                  nullable: true,
                                  format: 'local-time',
                                  fractionalDigits: 0,
                              },
                          }
                        : {}),
                };
                return [key, context];
            }),
        ),
    );
    constructor() {
        if (new URLSearchParams(location.search).get('scenario') !== 'whole-theme-conformance')
            this.theme.activate(EDITOR_CONFORMANCE_THEME.id);
    }
    scalar(event: FormFieldChange): void {
        this.events.update((events) => [...events, { channel: 'scalar', event }]);
        this.values.update((values) => ({
            ...values,
            [event.id]: { kind: 'value', value: event.value },
        }));
    }
    edit(event: FormFieldEdit): void {
        this.events.update((events) => [...events, { channel: 'lossless', event }]);
        this.values.update((values) => ({ ...values, [event.id]: event.input }));
    }
    page(direction: ChoicePageDirection): void {
        this.pages.update((pages) => [...pages, direction]);
        if (!this.holdPage()) this.secondPage.set(direction === 'next');
    }
    optionalRaw(): void {
        this.values.update((values) => ({
            ...values,
            'optional-control': { kind: 'raw', text: 'not a boolean' },
        }));
    }
    replayLast(): void {
        this.replayed.set(replay?.() ?? false);
    }
}
