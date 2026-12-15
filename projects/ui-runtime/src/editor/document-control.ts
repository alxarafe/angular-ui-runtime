import { AurEditorPresentationOutlet } from './editor-presentation-outlet.js';
import {
    DocumentPresentationIdentities,
    editorAccess,
    attachFieldRenderer,
} from './document-presentation.js';
import type {
    EditorSurface,
    EditorObservation,
    EditorPresentationContext,
} from './editor-presentation.js';
import { editorSurfaceKey } from './editor-lifecycle.js';
import { visualScopeStyles, visualControlStyles } from '../theme/visual-styles.js';
import { AurI18n } from '../i18n/i18n.js';
import { FeedbackMessagesOutlet } from '../feedback/feedback-messages-outlet.js';
import { projectOperationalFeedback } from '../feedback/feedback-messages-projection.js';
/** SPDX-License-Identifier: Apache-2.0 */
import {
    Component,
    DestroyRef,
    ViewContainerRef,
    computed,
    inject,
    input,
    output,
    viewChild,
    type Type,
} from '@angular/core';
import type {
    FieldRenderer,
    FieldRendererContext,
    FieldValue,
} from '../field-types/renderer-context.js';
import type { OptionalControlFormField } from '../form/form-definition.js';
import type { EditingInput } from '../state/document-state.js';
import { ThemeRegistry, ThemeResolver } from '../theme/theme-runtime.js';
import { DocumentInput } from './document-input.js';
import {
    bindDocumentControl,
    controlIndexInput,
    controlValueInput,
} from './document-control-binding.js';
import { editingText, fieldEditsBlocked } from './input-behavior.js';

/** Scalar optional controls stay unchanged; this adapter owns lossless states and outward events. */
@Component({
    selector: 'aur-document-control',
    imports: [DocumentInput, AurEditorPresentationOutlet, FeedbackMessagesOutlet],
    host: {
        class: 'aur-control-group aur-field-controls',
        role: 'group',
        '[attr.aria-describedby]': "context().describedBy?.join(' ') || null",
        '[attr.aria-invalid]': 'context().invalid || null',
    },
    template: `@if (!binding().component) {
            <div role="status">
                <aur-feedback-messages-outlet [context]="fallbackFeedback()" />
            </div>
        }
        <aur-editor-presentation-outlet
            [context]="presentation()"
            [fieldFrameOwned]="true"
            [frameId]="context().id"
        />
        <aur-document-input
            [context]="context()"
            [draftLabel]="true"
            [presenceOnly]="true"
            [multiline]="true"
            (editChange)="edit($event)"
        />`,
    styles: [
        ':host{display:block;min-width:0}label{display:block}select{font:inherit;max-width:100%;box-sizing:border-box}select:focus-visible{outline:var(--aur-focus-width,var(--_aur-theme-focus-width,3px)) solid var(--aur-focus-color,currentColor);outline-offset:var(--aur-focus-offset,var(--_aur-theme-focus-offset,2px))}',
        visualScopeStyles,
        visualControlStyles,
    ],
})
export class DocumentControl {
    protected readonly i18n = inject(AurI18n);
    protected readonly fallbackFeedback = computed(() =>
        projectOperationalFeedback(
            'control-fallback',
            this.i18n.translate({ id: 'aur.editor.losslessFallback' }),
        ),
    );
    readonly field = input.required<OptionalControlFormField>();
    readonly context = input.required<FieldRendererContext>();
    readonly editChange = output<EditingInput>();
    private readonly registry = inject(ThemeRegistry);
    private readonly resolver = inject(ThemeResolver);
    protected readonly binding = computed(() =>
        bindDocumentControl(this.field(), this.context(), this.registry, this.resolver),
    );
    private readonly owner = inject(DestroyRef);
    private readonly outlet = viewChild(AurEditorPresentationOutlet);
    focus(): boolean {
        return this.outlet()?.focus('value') || this.outlet()?.focus('draft') || false;
    }
    private readonly identities = new DocumentPresentationIdentities();
    protected readonly presentation = computed(() => {
        const context = this.context();
        const binding = this.binding();
        const identity = this.identities.binding(context);
        const access = editorAccess(context);
        const surfaces: EditorSurface[] = [
            binding.component
                ? {
                      kind: 'renderer',
                      role: 'value',
                      access,
                      identity: this.identities.surface(
                          'renderer',
                          binding.component,
                          JSON.stringify([
                              this.field().controlId,
                              editorSurfaceKey({ ...context, control: binding.request }),
                          ]),
                      ),
                  }
                : {
                      kind: 'selection',
                      role: 'value',
                      access: {
                          ...access,
                          label: this.i18n.translate({
                              id: 'aur.editor.exactLabel',
                              parameters: { label: context.label },
                          }),
                      },
                      identity: this.identities.surface(
                          'selection',
                          undefined,
                          JSON.stringify([
                              this.field().controlId,
                              editorSurfaceKey({ ...context, control: binding.request }),
                          ]),
                      ),
                      selected: binding.index < 0 ? '' : String(binding.index),
                      options: [
                          {
                              token: '',
                              disabled: true,
                              label: this.i18n.translate({ id: 'aur.editor.selectExact' }),
                          },
                          ...binding.request.domain.values.map((value, index) => ({
                              token: String(index),
                              disabled: false,
                              label: this.label(value),
                          })),
                      ],
                  },
        ];
        // A faithfully represented value needs no second editor in compact mode.
        // Keep the lossless recovery surface for absent, raw and unsupported values.
        if (context.clearAction === undefined || !binding.component) {
            surfaces.push({
                kind: 'text',
                role: 'draft',
                identity: this.identities.surface('draft'),
                access: {
                    ...access,
                    id: context.id + '-draft',
                    label: this.i18n.translate({
                        id: 'aur.editor.draftLabel',
                        parameters: { label: context.label },
                    }),
                },
                text: editingText(context.documentInput),
                multiline: true,
            });
        }
        this.identities.retain(surfaces);
        return {
            key: 'optional-control',
            binding: identity,
            channel: 'lossless',
            surfaces,
            observe: (observation: EditorObservation) => {
                const input =
                    observation.kind === 'selection'
                        ? controlIndexInput(this.binding(), observation.token)
                        : observation.kind === 'text'
                          ? { kind: 'raw' as const, text: observation.text }
                          : undefined;
                if (!input || this.owner.destroyed || fieldEditsBlocked(this.context()))
                    return { admitted: false, reconcile: 'surface' };
                this.edit(input);
                return { admitted: true, reconcile: 'none' };
            },
            attachRenderer: (target: ViewContainerRef) => {
                const component = this.binding().component!;
                const protocol = JSON.stringify([
                    this.field().controlId,
                    editorSurfaceKey({ ...this.context(), control: this.binding().request }),
                ]);
                return attachFieldRenderer(
                    target,
                    component,
                    () => this.binding().scalarContext!,
                    (value) => this.select(value, component),
                    () =>
                        !this.owner.destroyed &&
                        !fieldEditsBlocked(this.context()) &&
                        this.identities.binding(this.context()) === identity &&
                        this.binding().component === component &&
                        JSON.stringify([
                            this.field().controlId,
                            editorSurfaceKey({
                                ...this.context(),
                                control: this.binding().request,
                            }),
                        ]) === protocol,
                );
            },
        } satisfies EditorPresentationContext;
    });
    label(value: FieldValue): string {
        return value === null
            ? this.i18n.translate({ id: 'aur.value.null' })
            : typeof value === 'boolean'
              ? this.i18n.translate({ id: 'aur.editor.booleanValue', parameters: { value } })
              : this.i18n.translate({
                    id: 'aur.editor.textValue',
                    parameters: { value: JSON.stringify(value) },
                });
    }
    edit(input: EditingInput): void {
        if (!this.owner.destroyed && !fieldEditsBlocked(this.context()))
            this.editChange.emit(input);
    }
    select(value: FieldValue, source: Type<FieldRenderer>): void {
        const input = controlValueInput(this.binding(), source, value);
        if (input) this.edit(input);
    }
    choose(event: Event): void {
        const control = event.target as HTMLSelectElement;
        const binding = this.binding();
        const input = controlIndexInput(binding, control.value);
        if (!fieldEditsBlocked(this.context()) && input) this.edit(input);
        else control.value = binding.index < 0 ? '' : String(binding.index);
    }
}
