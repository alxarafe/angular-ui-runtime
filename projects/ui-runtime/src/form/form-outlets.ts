import { ScalarEditor } from '../editor/scalar-editor.js';
import { controlValueInput } from '../editor/document-control-binding.js';
import { EditorLifecycle } from '../editor/editor-lifecycle.js';
import { AurI18n } from '../i18n/i18n.js';
import { FeedbackMessagesOutlet } from '../feedback/feedback-messages-outlet.js';
import { FormTextOutlet } from './form-text-outlet.js';
import { projectFeedbackMessages } from '../feedback/feedback-messages-projection.js';
import { fieldEditMode } from '../editor/field-edit-mode.js';
import { fieldEditsBlocked } from '../editor/input-behavior.js';
import { DocumentControl } from '../editor/document-control.js';
import { DocumentInput } from '../editor/document-input.js';
import { ChoiceSelector } from '../selector/choice-selector.js';
import type { ChoicePageDirection } from '../selector/choice-options.js';
import type { EditingInput } from '../state/document-state.js';
/** SPDX-License-Identifier: Apache-2.0 */
import {
    Component,
    DestroyRef,
    ElementRef,
    EmbeddedViewRef,
    Injector,
    TemplateRef,
    Type,
    ViewContainerRef,
    afterNextRender,
    computed,
    effect,
    inject,
    input,
    inputBinding,
    output,
    outputBinding,
    viewChild,
} from '@angular/core';
import type {
    FieldValue,
    FieldRendererContext,
    FieldRenderer,
} from '../field-types/renderer-context.js';
import { ThemeRegistry, ThemeResolver, ThemeService } from '../theme/theme-runtime.js';
import { observeUserBlur, focusNavigationVersion } from '../structure/user-interaction.js';
import { formPathKey } from './value-path.js';
import { captureRetainedFocus } from '../structure/retained-focus.js';
import { injectPresentationFamilyOverrides } from '../theme/presentation-family.js';
import { RetainedPresentationFrame } from '../structure/retained-presentation-frame.js';
import { resolveFormFieldRenderer } from './form-field-renderer.js';
import type {
    FormFieldDefinition,
    FormFieldChange,
    FormFieldEdit,
    FormFieldPage,
    FormFieldTouch,
    FormPresentationContext,
} from './form-definition.js';

/** Internal live owner check for a field bound through a parent component. */
export type FieldOwnerAdmission = (
    field: FormFieldDefinition,
    context: FieldRendererContext,
) => boolean;

@Component({
    selector: 'aur-form-frame',
    template:
        '<ng-template #projected><ng-content /></ng-template><ng-container #owned /><ng-container #target />',
})
export class FormFrame {
    readonly context = input.required<FormPresentationContext>();
    readonly presentation = input<'form' | 'listGrid' | 'detailGrid'>('form');
    private readonly source = viewChild<TemplateRef<unknown>>('projected');
    private readonly owned = viewChild('owned', { read: ViewContainerRef });
    private readonly target = viewChild('target', { read: ViewContainerRef });
    private readonly resolver = inject(ThemeResolver);
    private readonly local = injectPresentationFamilyOverrides();
    private readonly injector = inject(Injector);
    private view?: EmbeddedViewRef<unknown>;
    private rendered?: Type<unknown>;
    private generation = 0;
    constructor() {
        effect(() => {
            const source = this.source(),
                owned = this.owned(),
                target = this.target();
            if (!source || !owned || !target) return;
            const type = this.presentation();
            const specialized = this.resolver.resolvePresentationSlot(
                'surface',
                type,
                this.context().id,
                this.local,
            );
            const component = specialized ?? this.resolver.resolveComponent(type);
            if (component === this.rendered) return;
            this.view ??= owned.createEmbeddedView(source);
            const roots = this.view.rootNodes as Node[];
            const document = target.element.nativeElement.ownerDocument as Document;
            const active = document.activeElement as HTMLElement | null;
            const focused = active && roots.some((root) => root.contains(active)) ? active : null;
            const generation = ++this.generation;
            const restore = captureRetainedFocus(target, roots, this.injector);
            target.clear();
            target.createComponent(component, {
                projectableNodes: [this.view.rootNodes],
                bindings: specialized ? [] : [inputBinding('context', this.context)],
            });
            this.rendered = component;
            restore();
            // A nested field renderer may also be replaced in this render. Retained-node
            // restoration handles surviving controls; map only a destroyed focused node.
            if (focused?.id)
                afterNextRender(
                    () => {
                        if (
                            generation !== this.generation ||
                            this.view?.destroyed ||
                            focused.isConnected ||
                            document.activeElement !== document.body
                        )
                            return;
                        for (const root of roots) {
                            if (root.nodeType !== 1 || !root.isConnected) continue;
                            const replacement = [
                                ...(root as HTMLElement).querySelectorAll<HTMLElement>('[id]'),
                            ].find((node) => node.id === focused.id);
                            if (replacement) {
                                replacement.focus({ preventScroll: true });
                                break;
                            }
                        }
                    },
                    { injector: this.injector },
                );
        });
    }
}
@Component({
    selector: 'aur-form-field',
    imports: [FeedbackMessagesOutlet, FormTextOutlet],
    template: `<ng-container #target /><ng-container #frameTarget />
        @if (context().help) {
            <aur-form-text-outlet
                [attr.id]="context().id + '-help'"
                [context]="{ scope: 'field-help', text: context().help! }"
            />
        }
        @if (hasFeedback() && (!context().selector || presentationOnly())) {
            <div [id]="context().id + '-feedback'" aria-live="polite">
                <aur-feedback-messages-outlet [context]="feedbackPresentation()" />
            </div>
        }`,
    host: {
        '[attr.data-aur-field]': 'field().id',
        role: 'group',
        '[attr.aria-describedby]': 'description()',
        '[attr.data-aur-interaction]':
            "context().interaction ? (context().interaction!.submitted ? 'submitted' : context().interaction!.touched ? 'touched' : 'untouched') : null",
    },
})
export class FormFieldOutlet {
    private readonly i18n = inject(AurI18n);
    protected readonly hasFeedback = computed(
        () => (this.context().feedbackMessages?.length ?? this.context().feedback?.length ?? 0) > 0,
    );
    protected readonly feedbackPresentation = computed(() =>
        projectFeedbackMessages(
            'field',
            this.context().feedbackMessages,
            this.context().feedback,
            (item) => this.i18n.feedback(item),
        ),
    );

    /** Internal list query presentation: reuse scalar theme artifacts without document editing UI. */
    readonly presentationOnly = input(false);
    protected readonly description = computed(
        () =>
            [
                ...new Set([
                    ...(this.context().describedBy ?? []),
                    ...(this.context().help ? [this.context().id + '-help'] : []),
                    ...(this.presentationOnly() && this.hasFeedback()
                        ? [this.context().id + '-feedback']
                        : []),
                ]),
            ].join(' ') || null,
    );
    readonly field = input.required<FormFieldDefinition>();
    readonly context = input.required<FieldRendererContext>();
    readonly readOnly = input(false);
    readonly ownerAdmission = input<FieldOwnerAdmission>();
    readonly fieldChange = output<FormFieldChange>();
    readonly fieldEdit = output<FormFieldEdit>();
    readonly fieldPage = output<FormFieldPage>();
    readonly fieldTouched = output<FormFieldTouch>();
    private readonly owner = inject(DestroyRef);
    private readonly theme = inject(ThemeService);
    private ownerAllowsEdit(): boolean {
        return (
            !this.field().excluded &&
            !fieldEditsBlocked(this.context()) &&
            (this.ownerAdmission()?.(this.field(), this.context()) ?? true)
        );
    }
    private readonly trackInteraction = computed(
        () =>
            !!this.context().interaction &&
            !this.context().interaction!.touched &&
            !this.context().disabled &&
            !this.context().readOnly &&
            !this.readOnly(),
    );
    private readonly registry = inject(ThemeRegistry);
    private readonly binding = computed(() => {
        const context = {
            ...this.context(),
            readOnly: this.readOnly() || this.context().readOnly,
            describedBy: [
                ...new Set([
                    ...(this.context().describedBy ?? []),
                    ...(this.context().help ? [this.context().id + '-help'] : []),
                    ...(this.hasFeedback() ? [this.context().id + '-feedback'] : []),
                ]),
            ],
        };
        const mode = fieldEditMode(this.field(), context, this.presentationOnly());
        return mode === 'control'
            ? { component: DocumentControl, context }
            : mode === 'scalar'
              ? this.presentationOnly()
                  ? resolveFormFieldRenderer(this.field(), context, this.registry, this.resolver)
                  : { component: ScalarEditor, context }
              : mode === 'selector'
                ? { component: ChoiceSelector, context }
                : { component: DocumentInput, context };
    });
    private readonly boundContext = computed(() => this.binding().context);
    private readonly lifecycle = new EditorLifecycle();
    private readonly observationIdentity = computed(() => {
        const field = this.field();
        return this.lifecycle.update(
            this.boundContext(),
            JSON.stringify([
                field.id,
                formPathKey(field.path),
                field.kind,
                field.artifact,
                field.kind === 'control' && this.binding().component !== DocumentControl
                    ? field.controlId
                    : undefined,
                this.presentationOnly(),
            ]),
            this.binding().component,
        );
    });
    private renderedMount?: object;
    private renderedSurface?: object;
    private activeMount?: object;
    private synchronousEdits = false;
    private readonly target = viewChild('target', { read: ViewContainerRef });
    private readonly frameTarget = viewChild('frameTarget', { read: ViewContainerRef });
    private readonly localFrames = injectPresentationFamilyOverrides();
    private frame?: RetainedPresentationFrame;
    private mountedNode?: HTMLElement;
    private readonly root = inject<ElementRef<HTMLElement>>(ElementRef);
    private readonly resolver = inject(ThemeResolver);
    private readonly injector = inject(Injector);
    private rendered?: Type<unknown>;
    private editor?: { focus(): boolean };
    focus(): boolean {
        if (this.editor?.focus()) return true;
        // A disabled or hidden primary chooser may have a separate focusable draft.
        for (const node of this.root.nativeElement.querySelectorAll<HTMLElement>(
            'input:not(:disabled),select:not(:disabled),textarea:not(:disabled),button:not(:disabled)',
        )) {
            if (node.tagName === 'BUTTON' && node.id !== this.context().id) continue;
            node.focus({ preventScroll: true });
            if (node.ownerDocument.activeElement === node) return true;
        }
        return false;
    }
    private generation = 0;
    constructor() {
        this.owner.onDestroy(() => this.lifecycle.destroy());
        effect((cleanup) => {
            if (!this.trackInteraction()) return;
            cleanup(
                observeUserBlur(this.root.nativeElement, () => {
                    const context = this.context(),
                        field = this.field();
                    const themeVersion = focusNavigationVersion(this.theme);
                    const document = this.root.nativeElement.ownerDocument;
                    const version = focusNavigationVersion(document);
                    return () =>
                        afterNextRender(
                            () => {
                                if (
                                    this.owner.destroyed ||
                                    this.context().editingIdentity !== context.editingIdentity ||
                                    !this.trackInteraction() ||
                                    !this.ownerAllowsEdit() ||
                                    this.root.nativeElement.contains(document.activeElement) ||
                                    this.context().interaction !== context.interaction ||
                                    this.field().id !== field.id ||
                                    formPathKey(this.field().path) !== formPathKey(field.path) ||
                                    focusNavigationVersion(this.theme) !== themeVersion ||
                                    focusNavigationVersion(document) !== version
                                )
                                    return;
                                this.fieldTouched.emit({ id: field.id, path: field.path });
                            },
                            { injector: this.injector },
                        );
                }),
            );
        });
        effect(() => {
            const target = this.target(),
                frameTarget = this.frameTarget();
            if (!target || !frameTarget) return;
            const field = this.field();
            const frame = this.resolver.resolvePresentationSlot(
                'fieldFrame',
                field.kind === 'control' ? `control.${field.controlId}` : field.artifact,
                this.context().id,
                this.localFrames,
            );
            const updateFrame = () => {
                if (frame) this.frame ??= new RetainedPresentationFrame();
                if (this.mountedNode)
                    this.frame?.update(frame, this.mountedNode, target, frameTarget, this.injector);
            };
            const component = this.binding().component;
            const identity = this.observationIdentity();
            const wrapper =
                component === DocumentInput ||
                component === DocumentControl ||
                component === ChoiceSelector ||
                component === ScalarEditor;
            if (
                component === this.rendered &&
                identity.mount === this.renderedMount &&
                (wrapper || this.synchronousEdits || identity.surface === this.renderedSurface)
            ) {
                updateFrame();
                return;
            }
            const retiringContext = this.boundContext();
            const mount = Object.freeze({});
            let synchronousEdits = false;
            const admitted = () =>
                this.activeMount === mount &&
                this.ownerAllowsEdit() &&
                this.lifecycle.accepts(
                    identity,
                    this.observationIdentity(),
                    this.boundContext(),
                    !wrapper && !synchronousEdits,
                ) &&
                !fieldEditsBlocked(this.boundContext());
            const root = this.root.nativeElement,
                document = root.ownerDocument;
            const active = document.activeElement;
            const focused = !!active && root.contains(active);
            const logicalId = active?.id;
            const logicalRole = active?.getAttribute('data-aur-editor-role');
            const generation = ++this.generation;
            this.activeMount = mount;
            this.frame?.release(target, frameTarget);
            target.clear();
            const mounted = target.createComponent(component as Type<unknown>, {
                bindings: [
                    ...(component === ScalarEditor ? [inputBinding('field', this.field)] : []),
                    inputBinding('context', () =>
                        this.observationIdentity().mount === identity.mount
                            ? this.boundContext()
                            : retiringContext,
                    ),
                    ...(component === ChoiceSelector
                        ? [
                              inputBinding('fieldFrameOwned', () => true),
                              outputBinding<EditingInput>('editChange', (input) => {
                                  if (admitted())
                                      this.fieldEdit.emit({
                                          id: this.field().id,
                                          path: this.field().path,
                                          input,
                                      });
                              }),
                              outputBinding<FieldValue>('valueChange', (value) => {
                                  if (admitted())
                                      this.fieldChange.emit({
                                          id: this.field().id,
                                          path: this.field().path,
                                          value,
                                      });
                              }),
                              outputBinding<ChoicePageDirection>('pageChange', (direction) => {
                                  if (
                                      admitted() &&
                                      !this.boundContext().selector?.busy &&
                                      this.boundContext().selector?.[direction]
                                  )
                                      this.fieldPage.emit({
                                          id: this.field().id,
                                          path: this.field().path,
                                          direction,
                                      });
                              }),
                          ]
                        : component === DocumentInput || component === DocumentControl
                          ? [
                                ...(component === DocumentControl
                                    ? [inputBinding('field', this.field)]
                                    : [
                                          inputBinding(
                                              'editorKey',
                                              () => this.field().artifact ?? 'field.STRING',
                                          ),
                                          inputBinding(
                                              'date',
                                              () => this.field().artifact === 'field.DATE',
                                          ),
                                          inputBinding(
                                              'time',
                                              () => this.field().artifact === 'field.TIME',
                                          ),
                                          inputBinding('multiline', () =>
                                              ['field.TEXT', 'field.BINARY'].includes(
                                                  this.field().artifact ?? '',
                                              ),
                                          ),
                                          inputBinding(
                                              'boolean',
                                              () => this.field().artifact === 'field.BOOLEAN',
                                          ),
                                          inputBinding(
                                              'enumeration',
                                              () => this.field().artifact === 'field.ENUM',
                                          ),
                                      ]),
                                outputBinding<EditingInput>('editChange', (input) => {
                                    if (admitted())
                                        this.fieldEdit.emit({
                                            id: this.field().id,
                                            path: this.field().path,
                                            input,
                                        });
                                }),
                            ]
                          : [
                                outputBinding<FieldValue>('valueChange', (value) => {
                                    const field = this.field();
                                    if (
                                        admitted() &&
                                        (component === ScalarEditor ||
                                            field.kind !== 'control' ||
                                            controlValueInput(
                                                {
                                                    request: this.boundContext().control!,
                                                    component: component as Type<FieldRenderer>,
                                                    scalarContext: {
                                                        ...this.boundContext(),
                                                        control: this.boundContext().control!,
                                                    },
                                                    index: -1,
                                                },
                                                component as Type<FieldRenderer>,
                                                value,
                                            ))
                                    )
                                        this.fieldChange.emit({
                                            id: field.id,
                                            path: field.path,
                                            value,
                                        });
                                }),
                            ]),
                ],
            });
            this.mountedNode = mounted.location.nativeElement as HTMLElement;
            updateFrame();
            this.editor = wrapper ? (mounted.instance as { focus(): boolean }) : undefined;
            synchronousEdits =
                !wrapper && (mounted.instance as Partial<FieldRenderer>).synchronousEdits === true;
            this.synchronousEdits = synchronousEdits;
            this.rendered = component;
            this.renderedMount = identity.mount;
            this.renderedSurface = identity.surface;
            if (focused)
                afterNextRender(
                    () => {
                        if (
                            generation !== this.generation ||
                            !root.isConnected ||
                            document.activeElement !== document.body
                        )
                            return;
                        const elements = [
                            ...root.querySelectorAll<HTMLElement>('[id],[data-aur-editor-role]'),
                        ];
                        const previousTargets = [
                            logicalId
                                ? elements.find((element) => element.id === logicalId)
                                : undefined,
                            logicalRole
                                ? elements.find(
                                      (element) => element.dataset['aurEditorRole'] === logicalRole,
                                  )
                                : undefined,
                        ];
                        for (const replacement of previousTargets) {
                            replacement?.focus({ preventScroll: true });
                            if (replacement && document.activeElement === replacement) return;
                        }
                        if (this.editor?.focus()) return;
                        root.querySelector<HTMLElement>('input,select,textarea,button')?.focus({
                            preventScroll: true,
                        });
                    },
                    { injector: this.injector },
                );
        });
    }
}
