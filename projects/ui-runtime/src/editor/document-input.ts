import { editorHostPageEpochs } from './editor-host-epochs.js';
import { EditorLifecycle, editorSurfaceKey } from './editor-lifecycle.js';
import { AurEditorPresentationOutlet } from './editor-presentation-outlet.js';
import { AurPresencePresentationOutlet } from './presence-presentation-outlet.js';
import { presenceHostChannels } from './presence-presentation-gate.js';
import type {
    PresenceAction,
    PresenceActionPresentation,
    PresencePresentationContext,
    PresenceState,
} from './presence-presentation.js';
import {
    DocumentPresentationIdentities,
    editorAccess,
    attachFieldRenderer,
} from './document-presentation.js';
import type {
    EditorKey,
    EditorSurface,
    EditorObservation,
    EditorObservationResult,
    EditorPresentationContext,
} from './editor-presentation.js';
import { moneyDecimalSeparator, moneyEditorAdornment } from './money-editor.js';
import { numericDecimalSeparator } from './numeric-entry.js';
import { visualScopeStyles } from '../theme/visual-styles.js';
import { AurI18n } from '../i18n/i18n.js';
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
} from '@angular/core';
import type { FieldRendererContext, FieldValue } from '../field-types/renderer-context.js';
import { ThemeResolver } from '../theme/theme-runtime.js';
import type { EditingInput } from '../state/document-state.js';
import { dateInputBounds } from '../validation/temporal-values.js';
import {
    checkboxInput,
    dateSelection,
    editingText,
    enumerationDraft,
    inputEditsBlocked,
    knownChoice,
    nativeInputText,
    selectionContext,
} from './input-behavior.js';
import type { ChoicePageDirection } from '../selector/choice-options.js';
import { selectedTime, timeInputBounds } from './native-time.js';

/** Lossless opt-in bridge; legacy renderers and valueChange remain unchanged. */
@Component({
    selector: 'aur-document-input',
    imports: [AurEditorPresentationOutlet, AurPresencePresentationOutlet],
    host: {
        class: 'aur-control-group aur-field-controls',
        '[class.compact-clear]': 'compactClearLayout()',
        '[class.stacked-boolean-presence]':
            'presentation().surfaces.length === 1 && presentation().surfaces[0].kind === "boolean" && presence().actions.length > 0 && !presenceOnly() && !compactClearLayout()',
        '[class.compact-label]': 'context().compactLabel && presentation().surfaces.length === 1',
    },
    template: `@if (!presenceOnly()) {
            <aur-editor-presentation-outlet
                [context]="presentation()"
                [fieldFrameOwned]="true"
                [frameId]="context().id"
            />
        }
        @if (presence().actions.length) {
            <aur-presence-presentation-outlet [context]="presence()" />
        }`,
    styles: [
        `
            :host {
                display: block;
                min-width: 0;
            }
            :host(.stacked-boolean-presence) > aur-presence-presentation-outlet {
                display: block;
                margin-block-start: max(4px, var(--aur-space-1, 0.25rem));
            }
            :host(.compact-clear) {
                display: grid;
                grid-template-columns: minmax(0, 1fr) auto;
                gap: 0.25rem;
                align-items: start;
            }
            :host(.compact-clear) > aur-editor-presentation-outlet,
            :host(.compact-clear) > aur-presence-presentation-outlet {
                display: block;
                min-width: 0;
            }
            :host(.compact-clear) > aur-presence-presentation-outlet {
                font-size: var(--aur-label-size, var(--_aur-theme-label-size, inherit));
                margin-block-start: calc(1lh + 0.55rem);
            }
            :host(.compact-clear.compact-label) > aur-presence-presentation-outlet {
                margin-block-start: 0;
            }
        `,
        visualScopeStyles,
    ],
})
export class DocumentInput {
    protected readonly i18n = inject(AurI18n);
    readonly context = input.required<FieldRendererContext>();
    readonly date = input(false);
    readonly dateBounds = computed(() => dateInputBounds(this.context().dateConstraints));
    readonly time = input(false);
    readonly timeBounds = computed(() => timeInputBounds(this.context().timeDefinition));
    readonly multiline = input(false);
    readonly boolean = input(false);
    readonly enumeration = input(false);
    readonly draftLabel = input(false);
    readonly legacy = input(false);
    readonly presenceOnly = input(false);
    private readonly outlet = viewChild(AurEditorPresentationOutlet);
    focus(): boolean {
        return (
            this.outlet()?.focus('value') ||
            this.outlet()?.focus('draft') ||
            this.outlet()?.focus('assistant') ||
            false
        );
    }
    readonly editChange = output<EditingInput>();
    readonly pageChange = output<ChoicePageDirection>();
    private readonly resolver = inject(ThemeResolver);
    private readonly owner = inject(DestroyRef);
    private readonly pageLifecycle = new EditorLifecycle();
    private synchronousRenderer = false;
    private readonly identities = new DocumentPresentationIdentities();
    readonly editorKey = input<EditorKey>('field.STRING');
    protected readonly compactClearLayout = computed(
        () =>
            !this.presenceOnly() &&
            this.context().clearAction !== undefined &&
            this.presence().actions.length > 0,
    );
    protected readonly presence = computed(() => {
        const context = this.context();
        const state = this.presenceState();
        const legacy = this.legacy();
        const disabled = this.blocked();
        const action = (
            id: PresenceAction,
            message: 'unset' | 'setNull' | 'emptyText',
        ): PresenceActionPresentation => ({
            id,
            label: this.i18n.translate({ id: `aur.editor.${message}` }),
            accessibleLabel: this.i18n.translate({
                id: `aur.editor.${message}Label`,
                parameters: { label: context.label },
            }),
            disabled,
        });
        const clear = context.clearAction;
        let entries: readonly PresenceActionPresentation[] = [];
        if (clear === undefined) {
            entries = [
                ...(legacy ? [] : [action('unset', 'unset')]),
                action('set-null', 'setNull'),
                action('empty-text', 'emptyText'),
            ];
        } else if (clear !== 'none' && !(legacy && clear === 'unset')) {
            const clearLabel = this.i18n.translate({
                id: 'aur.editor.clearLabel',
                parameters: { label: context.label },
            });
            entries = [{ id: clear, label: clearLabel, accessibleLabel: clearLabel, disabled }];
        }
        const projection = {
            binding: this.identities.binding(context),
            access: editorAccess(context),
            state,
            stateLabel: this.i18n.translate({ id: `aur.value.${state}` }),
            actions: entries,
            ...(clear !== undefined ? { compact: true } : {}),
            request: (id: PresenceAction) => this.requestPresence(id),
        } satisfies PresencePresentationContext;
        presenceHostChannels.set(projection, legacy ? 'scalar' : 'lossless');
        return projection;
    });
    protected readonly presentation = computed(() => {
        const context = this.context();
        const binding = this.identities.binding(context);
        const access = editorAccess(context);
        const surfaces: EditorSurface[] = [];
        if (this.enumeration()) {
            const component = this.resolver.resolve('field.ENUM');
            surfaces.push({
                kind: 'renderer',
                role: 'value',
                identity: this.identities.surface(
                    'renderer',
                    component,
                    editorSurfaceKey(context),
                    this.synchronousRenderer,
                ),
                access,
            });
        }
        const nativeDateOnly =
            !this.legacy() &&
            this.date() &&
            context.clearAction !== undefined &&
            this.dateText() === this.text();
        if ((!this.enumeration() || this.draft()) && !nativeDateOnly) {
            const textAccess = {
                ...access,
                id: this.textId(),
                label:
                    this.enumeration() || this.draftLabel()
                        ? this.i18n.translate({
                              id: 'aur.editor.draftLabel',
                              parameters: { label: context.label },
                          })
                        : context.label,
            };
            surfaces.push(
                this.checkbox()
                    ? {
                          kind: 'boolean',
                          role: 'value',
                          identity: this.identities.surface('boolean'),
                          access: textAccess,
                          checked: this.checked(),
                      }
                    : {
                          kind: 'text',
                          role: this.enumeration() || this.draftLabel() ? 'draft' : 'value',
                          identity: this.identities.surface('text'),
                          access: textAccess,
                          text: this.text(),
                          multiline: this.multiline(),
                          ...(this.editorKey() === 'field.DECIMAL' &&
                          !this.legacy() &&
                          !this.multiline() &&
                          context.moneyProfile
                              ? {
                                    money: {
                                        ...moneyEditorAdornment(
                                            context.moneyProfile,
                                            this.i18n.locale(),
                                        ),
                                        decimalSeparator: moneyDecimalSeparator(
                                            context.moneyProfile.format.currency,
                                            this.i18n.locale(),
                                        ),
                                    },
                                }
                              : !this.legacy() &&
                                  !this.multiline() &&
                                  (this.editorKey() === 'field.INTEGER' ||
                                      this.editorKey() === 'field.DECIMAL')
                                ? {
                                      numeric: {
                                          ...(context.numericUnit === 'percent'
                                              ? { unit: 'percent' as const }
                                              : {}),
                                          kind:
                                              this.editorKey() === 'field.INTEGER'
                                                  ? 'integer'
                                                  : 'decimal',
                                          decimalSeparator:
                                              this.editorKey() === 'field.INTEGER'
                                                  ? '.'
                                                  : numericDecimalSeparator(this.i18n.locale()),
                                      },
                                  }
                                : {}),
                      },
            );
        }
        if (this.date())
            surfaces.push({
                kind: 'native',
                role: 'assistant',
                type: 'date',
                identity: this.identities.surface('date'),
                access: {
                    ...access,
                    id: context.id + '-date',
                    label: nativeDateOnly
                        ? context.label
                        : this.i18n.translate({
                              id: 'aur.editor.dateSelection',
                              parameters: { label: context.label },
                          }),
                },
                text: this.dateText(),
                ...this.dateBounds(),
            });
        const bounds = this.timeBounds();
        if (this.time() && bounds)
            surfaces.push({
                kind: 'native',
                role: 'assistant',
                type: 'time',
                identity: this.identities.surface('time'),
                access: {
                    ...access,
                    id: context.id + '-time',
                    label: this.i18n.translate({
                        id: 'aur.editor.timeSelection',
                        parameters: { label: context.label },
                    }),
                },
                text: this.timeText(),
                ...bounds,
                step: '1',
            });
        this.identities.retain(surfaces);
        const projection = {
            key: this.enumeration()
                ? this.editorKey() === 'choice-selector'
                    ? 'choice-selector'
                    : 'field.ENUM'
                : this.editorKey(),
            binding,
            channel: this.legacy() ? 'scalar' : 'lossless',
            surfaces,
            ...(context.selector
                ? {
                      paging: {
                          ...context.selector,
                          busy: !!context.selector.busy,
                          label: context.selector.pageLabel,
                      },
                  }
                : {}),
            observe: (observation: EditorObservation) => this.observe(observation),
            attachRenderer: (target: ViewContainerRef) => {
                const component = this.resolver.resolve('field.ENUM');
                const identity = this.identities.binding(this.context());
                const protocol = editorSurfaceKey(this.context());
                return attachFieldRenderer(
                    target,
                    component,
                    () => selectionContext(this.context()),
                    (value) => {
                        if (
                            value === null ||
                            (typeof value === 'string' && knownChoice(this.context(), value))
                        )
                            this.emit({ kind: 'value', value });
                    },
                    (synchronous) =>
                        !this.blocked() &&
                        this.identities.binding(this.context()) === identity &&
                        this.resolver.resolve('field.ENUM') === component &&
                        (synchronous || editorSurfaceKey(this.context()) === protocol),
                    (synchronous) => {
                        this.synchronousRenderer = synchronous;
                    },
                );
            },
        } satisfies EditorPresentationContext;
        editorHostPageEpochs.set(
            projection,
            this.pageLifecycle.update(context, context.id, DocumentInput).surface,
        );
        return projection;
    });
    private observe(observation: EditorObservation): EditorObservationResult {
        if (this.blocked()) return { admitted: false, reconcile: 'surface' };
        if (observation.kind === 'page') {
            if (!this.context().selector?.[observation.direction])
                return { admitted: false, reconcile: 'none' };
            this.pageRequest(observation.direction);
        } else if (observation.kind === 'text') this.emit({ kind: 'raw', text: observation.text });
        else if (observation.kind === 'boolean')
            this.emit({ kind: 'value', value: observation.checked });
        else if (observation.kind === 'native-input') {
            const surface = this.presentation().surfaces.find(
                (s) => s.identity === observation.surface,
            );
            const input =
                surface?.kind === 'native' && surface.type === 'date'
                    ? dateSelection(observation.text)
                    : this.timeBounds() && selectedTime(observation.text) !== undefined
                      ? { kind: 'raw' as const, text: selectedTime(observation.text)! }
                      : undefined;
            if (!input) return { admitted: false, reconcile: 'surface' };
            this.emit(input);
        } else return { admitted: false, reconcile: 'surface' };
        return { admitted: true, reconcile: 'none' };
    }
    draft(): boolean {
        return enumerationDraft(this.context());
    }
    textId(): string {
        return this.context().id + (this.enumeration() || this.draftLabel() ? '-draft' : '');
    }
    checked(): boolean {
        const input = this.context().documentInput;
        return input?.kind === 'value' && input.value === true;
    }
    private presenceState(): PresenceState {
        const input = this.context().documentInput;
        return input?.kind === 'absent'
            ? 'absent'
            : input?.kind === 'raw'
              ? 'draft'
              : input?.kind === 'value' && input.value === null
                ? 'null'
                : this.enumeration() && this.draft()
                  ? 'unknown'
                  : 'present';
    }
    private requestPresence(action: PresenceAction): boolean {
        if (this.blocked()) return false;
        const clear = this.context().clearAction;
        if (clear !== undefined && clear !== action) return false;
        switch (action) {
            case 'unset':
                if (this.legacy()) return false;
                this.emit({ kind: 'absent' });
                break;
            case 'set-null':
                this.emit({ kind: 'value', value: null });
                break;
            case 'empty-text':
                this.emit({ kind: 'value', value: '' });
                break;
            default:
                return false;
        }
        return true;
    }
    checkbox(): boolean {
        return checkboxInput(this.boolean(), this.context().documentInput);
    }
    blocked(): boolean {
        return !!this.owner?.destroyed || inputEditsBlocked(this.context());
    }
    pageRequest(direction: ChoicePageDirection): void {
        if (!this.blocked() && this.context().selector?.[direction])
            this.pageChange.emit(direction);
    }
    text(): string {
        return editingText(this.context().documentInput);
    }
    emit(input: EditingInput): void {
        if (!this.blocked()) this.editChange.emit(input);
    }
    type(event: Event): void {
        this.emit({
            kind: 'raw',
            text: (event.target as HTMLInputElement | HTMLTextAreaElement).value,
        });
    }
    dateText(): string {
        return nativeInputText(this.context().documentInput, 'DATE');
    }
    selectDate(event: Event): void {
        const control = event.target as HTMLInputElement;
        const text = control.value;
        const input = dateSelection(text);

        if (input === undefined) {
            // Ignored native edits still change the DOM; restore it from the document.
            control.value = this.dateText();
            return;
        }

        this.emit(input);
    }
    toggle(event: Event): void {
        this.emit({ kind: 'value', value: (event.target as HTMLInputElement).checked });
    }
    timeText(): string {
        return nativeInputText(this.context().documentInput, 'TIME');
    }
    selectTime(event: Event): void {
        const control = event.target as HTMLInputElement;
        const text = selectedTime(control.value);
        if (this.blocked() || !this.timeBounds() || text === undefined) {
            control.value = this.timeText();
            return;
        }
        this.emit({ kind: 'raw', text });
    }
}
