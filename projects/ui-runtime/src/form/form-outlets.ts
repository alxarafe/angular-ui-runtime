import { AurI18n } from '../i18n/i18n.js';
import { documentNodeProblem } from '../state/document-state.js';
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
import type { FieldValue, FieldRendererContext } from '../field-types/renderer-context.js';
import { ThemeRegistry, ThemeResolver, ThemeService } from '../theme/theme-runtime.js';
import { observeUserBlur, focusNavigationVersion } from '../structure/user-interaction.js';
import { formPathKey } from './value-path.js';
import { captureRetainedFocus } from '../structure/retained-focus.js';
import { resolveFormFieldRenderer } from './form-field-renderer.js';
import type {
    FormFieldDefinition,
    FormFieldChange,
    FormFieldEdit,
    FormFieldPage,
    FormFieldTouch,
    FormPresentationContext,
} from './form-definition.js';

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
            const component = this.resolver.resolveComponent(this.presentation());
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
                bindings: [inputBinding('context', this.context)],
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
    template: `<ng-container #target />
        @if (context().help) {
            <p [id]="context().id + '-help'">{{ context().help }}</p>
        }
        @if (feedbackText().length && (!context().selector || presentationOnly())) {
            <div [id]="context().id + '-feedback'" aria-live="polite">
                @for (message of feedbackText(); track $index) {
                    <p>{{ message }}</p>
                }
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
    protected readonly feedbackText = computed(
        () =>
            this.context().feedbackMessages?.map((item) => this.i18n.feedback(item)) ??
            this.context().feedback ??
            [],
    );

    /** Internal list query presentation: reuse scalar theme artifacts without document editing UI. */
    readonly presentationOnly = input(false);
    protected readonly description = computed(
        () =>
            [
                ...(this.context().describedBy ?? []),
                ...(this.context().help ? [this.context().id + '-help'] : []),
                ...(this.presentationOnly() && this.feedbackText().length
                    ? [this.context().id + '-feedback']
                    : []),
            ].join(' ') || null,
    );
    readonly field = input.required<FormFieldDefinition>();
    readonly context = input.required<FieldRendererContext>();
    readonly readOnly = input(false);
    readonly fieldChange = output<FormFieldChange>();
    readonly fieldEdit = output<FormFieldEdit>();
    readonly fieldPage = output<FormFieldPage>();
    readonly fieldTouched = output<FormFieldTouch>();
    private readonly owner = inject(DestroyRef);
    private readonly theme = inject(ThemeService);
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
                ...(this.context().describedBy ?? []),
                ...(this.context().help ? [this.context().id + '-help'] : []),
                ...(this.feedbackText().length ? [this.context().id + '-feedback'] : []),
            ],
        };
        if (context.selector !== undefined && this.field().kind === 'control')
            throw new Error('Choice selectors do not support optional-control fields');
        if (
            context.documentInput !== undefined &&
            documentNodeProblem({
                kind: 'field',
                equality: { type: 'exact' },
                input: context.documentInput,
            })
        )
            throw new Error('Unsupported document editing context');
        return context.documentInput !== undefined && this.field().kind === 'control'
            ? { component: DocumentControl, context }
            : this.presentationOnly()
              ? resolveFormFieldRenderer(this.field(), context, this.registry, this.resolver)
              : context.selector !== undefined
                ? { component: ChoiceSelector, context }
                : context.documentInput === undefined
                  ? resolveFormFieldRenderer(this.field(), context, this.registry, this.resolver)
                  : { component: DocumentInput, context };
    });
    private readonly boundContext = computed(() => this.binding().context);
    private readonly target = viewChild('target', { read: ViewContainerRef });
    private readonly root = inject<ElementRef<HTMLElement>>(ElementRef);
    private readonly resolver = inject(ThemeResolver);
    private readonly injector = inject(Injector);
    private rendered?: Type<unknown>;
    private generation = 0;
    constructor() {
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
                                    !this.trackInteraction() ||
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
            const target = this.target();
            if (!target) return;
            const component = this.binding().component;
            if (component === this.rendered) return;
            const root = this.root.nativeElement,
                document = root.ownerDocument;
            const active = document.activeElement;
            const focused = !!active && root.contains(active);
            const logicalId = active?.id;
            const generation = ++this.generation;
            target.clear();
            target.createComponent(component as Type<unknown>, {
                bindings: [
                    inputBinding('context', this.boundContext),
                    ...(component === ChoiceSelector
                        ? [
                              outputBinding<EditingInput>('editChange', (input) => {
                                  if (
                                      !this.boundContext().disabled &&
                                      !this.boundContext().readOnly
                                  )
                                      this.fieldEdit.emit({
                                          id: this.field().id,
                                          path: this.field().path,
                                          input,
                                      });
                              }),
                              outputBinding<FieldValue>('valueChange', (value) => {
                                  if (
                                      !this.boundContext().disabled &&
                                      !this.boundContext().readOnly
                                  )
                                      this.fieldChange.emit({
                                          id: this.field().id,
                                          path: this.field().path,
                                          value,
                                      });
                              }),
                              outputBinding<ChoicePageDirection>('pageChange', (direction) => {
                                  if (
                                      !this.boundContext().disabled &&
                                      !this.boundContext().readOnly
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
                                    if (
                                        !this.boundContext().disabled &&
                                        !this.boundContext().readOnly
                                    )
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
                                        !this.boundContext().disabled &&
                                        !this.boundContext().readOnly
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
            this.rendered = component;
            if (focused)
                afterNextRender(
                    () => {
                        if (
                            generation !== this.generation ||
                            !root.isConnected ||
                            document.activeElement !== document.body
                        )
                            return;
                        const elements = [...root.querySelectorAll<HTMLElement>('[id]')];
                        const replacement =
                            elements.find((element) => element.id === logicalId) ??
                            root.querySelector<HTMLElement>('input,select,textarea,button');
                        replacement?.focus({ preventScroll: true });
                    },
                    { injector: this.injector },
                );
        });
    }
}
