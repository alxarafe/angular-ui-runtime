import { EditorLifecycle } from './editor-lifecycle.js';
import { visualScopeStyles, visualControlStyles } from '../theme/visual-styles.js';
import { AurI18n } from '../i18n/i18n.js';
/** SPDX-License-Identifier: Apache-2.0 */
import {
    Component,
    DestroyRef,
    ElementRef,
    Injector,
    afterNextRender,
    ViewContainerRef,
    computed,
    effect,
    inject,
    input,
    inputBinding,
    output,
    outputBinding,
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
    template: `<ng-container #selection />
        @if (!enumeration() || draft()) {
            <label [for]="textId()">{{
                enumeration() || draftLabel()
                    ? i18n.translate({
                          id: 'aur.editor.draftLabel',
                          parameters: { label: context().label },
                      })
                    : context().label
            }}</label>
            @if (checkbox()) {
                <input
                    type="checkbox"
                    [id]="textId()"
                    [checked]="checked()"
                    [disabled]="context().disabled || context().readOnly"
                    [attr.aria-describedby]="context().describedBy?.join(' ') || null"
                    [attr.aria-invalid]="context().invalid || null"
                    (change)="toggle($event)"
                />
            } @else if (multiline()) {
                <textarea
                    [id]="textId()"
                    [value]="text()"
                    [disabled]="context().disabled"
                    [readOnly]="!!context().readOnly || !!context().selector?.busy"
                    [attr.aria-describedby]="context().describedBy?.join(' ') || null"
                    [attr.aria-invalid]="context().invalid || null"
                    (input)="type($event)"
                ></textarea>
            } @else {
                <input
                    type="text"
                    [id]="textId()"
                    [value]="text()"
                    [disabled]="context().disabled"
                    [readOnly]="!!context().readOnly || !!context().selector?.busy"
                    [attr.aria-describedby]="context().describedBy?.join(' ') || null"
                    [attr.aria-invalid]="context().invalid || null"
                    (input)="type($event)"
                />
            }
        }
        @if (date()) {
            <label [for]="context().id + '-date'">{{
                i18n.translate({
                    id: 'aur.editor.dateSelection',
                    parameters: { label: context().label },
                })
            }}</label>
            <input
                type="date"
                [id]="context().id + '-date'"
                [value]="dateText()"
                [min]="dateBounds().min"
                [max]="dateBounds().max"
                [disabled]="context().disabled"
                [readOnly]="!!context().readOnly || !!context().selector?.busy"
                [attr.aria-describedby]="context().describedBy?.join(' ') || null"
                [attr.aria-invalid]="context().invalid || null"
                (input)="selectDate($event)"
            />
        }
        @if (time() && timeBounds(); as bounds) {
            <label [for]="context().id + '-time'">{{
                i18n.translate({
                    id: 'aur.editor.timeSelection',
                    parameters: { label: context().label },
                })
            }}</label>
            <input
                type="time"
                [id]="context().id + '-time'"
                [value]="timeText()"
                [min]="bounds.min"
                [max]="bounds.max"
                step="1"
                [disabled]="context().disabled"
                [readOnly]="!!context().readOnly || !!context().selector?.busy"
                [attr.aria-describedby]="context().describedBy?.join(' ') || null"
                [attr.aria-invalid]="context().invalid || null"
                (input)="selectTime($event)"
            />
        }
        <span>{{ status() }}</span>
        @if (context().selector; as page) {
            <div
                role="group"
                [attr.aria-label]="
                    i18n.translate({
                        id: 'aur.editor.choicePages',
                        parameters: { label: context().label },
                    })
                "
                [attr.aria-busy]="page.busy || null"
            >
                <button
                    type="button"
                    [disabled]="blocked() || !page.previous"
                    (click)="pageRequest('previous')"
                >
                    {{ i18n.translate({ id: 'aur.editor.previousChoices' }) }}
                </button>
                <button
                    type="button"
                    [disabled]="blocked() || !page.next"
                    (click)="pageRequest('next')"
                >
                    {{ i18n.translate({ id: 'aur.editor.nextChoices' }) }}
                </button>
                @if (page.pageLabel) {
                    <span>{{ page.pageLabel }}</span>
                }
                @if (page.busy) {
                    <span role="status">{{
                        i18n.translate({ id: 'aur.editor.loadingChoices' })
                    }}</span>
                }
                @if (page.error) {
                    <p role="alert" [id]="context().id + '-choices-error'">{{ page.error }}</p>
                }
            </div>
        }
        @if (!legacy()) {
            <button
                type="button"
                [disabled]="blocked()"
                (click)="emit({ kind: 'absent' })"
                [attr.aria-label]="
                    i18n.translate({
                        id: 'aur.editor.unsetLabel',
                        parameters: { label: context().label },
                    })
                "
            >
                {{ i18n.translate({ id: 'aur.editor.unset' }) }}
            </button>
        }
        <button
            type="button"
            [disabled]="blocked()"
            (click)="emit({ kind: 'value', value: null })"
            [attr.aria-label]="
                i18n.translate({
                    id: 'aur.editor.setNullLabel',
                    parameters: { label: context().label },
                })
            "
        >
            {{ i18n.translate({ id: 'aur.editor.setNull' }) }}
        </button>
        <button
            type="button"
            [disabled]="blocked()"
            (click)="emit({ kind: 'value', value: '' })"
            [attr.aria-label]="
                i18n.translate({
                    id: 'aur.editor.emptyTextLabel',
                    parameters: { label: context().label },
                })
            "
        >
            {{ i18n.translate({ id: 'aur.editor.emptyText' }) }}
        </button>`,
    styles: [
        ':host{display:block;min-width:0}label{display:block}input,textarea,button{font:inherit;max-width:100%;box-sizing:border-box}button{min-height:var(--aur-control-min-height,auto);margin:.2rem;padding:var(--aur-control-padding,.35rem)}span{margin:.3rem}input:focus-visible,textarea:focus-visible,button:focus-visible{outline:var(--aur-focus-width,3px) solid var(--aur-focus-color,currentColor);outline-offset:var(--aur-focus-offset,2px)}',
        visualScopeStyles,
        visualControlStyles,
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
    readonly editChange = output<EditingInput>();
    readonly pageChange = output<ChoicePageDirection>();
    private readonly selection = viewChild('selection', { read: ViewContainerRef });
    private readonly resolver = inject(ThemeResolver);
    private rendered?: unknown;
    private renderedSurface?: object;
    private activeMount?: object;
    private renderedMount?: object;
    private synchronousEdits = false;
    private readonly root = inject<ElementRef<HTMLElement>>(ElementRef);
    private readonly injector = inject(Injector);
    private readonly owner = inject(DestroyRef);
    private readonly lifecycle = new EditorLifecycle();
    private readonly observationIdentity = computed(() =>
        this.lifecycle.update(
            this.context(),
            this.context().id,
            this.enumeration() ? this.resolver.resolve('field.ENUM') : DocumentInput,
        ),
    );
    /** Scalar projection for the themed chooser only; never a second draft. */
    private readonly selectionContext = computed(() => selectionContext(this.context()));
    constructor() {
        this.owner.onDestroy(() => this.lifecycle.destroy());
        effect(() => {
            const target = this.selection();
            if (!target) return;
            if (!this.enumeration()) {
                target.clear();
                this.rendered = undefined;
                return;
            }
            const component = this.resolver.resolve('field.ENUM');
            const identity = this.observationIdentity();
            if (
                component === this.rendered &&
                identity.mount === this.renderedMount &&
                (this.synchronousEdits || identity.surface === this.renderedSurface)
            )
                return;
            const retiringContext = this.selectionContext();
            const root = this.root.nativeElement;
            const document = root.ownerDocument;
            const active = document.activeElement;
            const focusedId = active && root.contains(active) ? active.id : undefined;
            const mount = Object.freeze({});
            this.activeMount = mount;
            target.clear();
            let synchronousEdits = false;
            const mounted = target.createComponent(component, {
                bindings: [
                    inputBinding('context', () =>
                        this.observationIdentity().mount === identity.mount &&
                        (synchronousEdits ||
                            this.observationIdentity().surface === identity.surface)
                            ? this.selectionContext()
                            : retiringContext,
                    ),
                    outputBinding<FieldValue>('valueChange', (value) => {
                        if (
                            this.activeMount === mount &&
                            this.lifecycle.accepts(
                                identity,
                                this.observationIdentity(),
                                this.context(),
                                !synchronousEdits,
                            ) &&
                            (value === null ||
                                (typeof value === 'string' && knownChoice(this.context(), value)))
                        )
                            this.emit({ kind: 'value', value });
                    }),
                ],
            });
            synchronousEdits = mounted.instance.synchronousEdits === true;
            this.synchronousEdits = synchronousEdits;
            this.renderedMount = identity.mount;
            this.rendered = component;
            this.renderedSurface = identity.surface;
            if (focusedId)
                afterNextRender(
                    () => {
                        if (
                            this.owner.destroyed ||
                            !root.isConnected ||
                            !this.lifecycle.accepts(
                                identity,
                                this.observationIdentity(),
                                this.context(),
                            ) ||
                            document.activeElement !== document.body
                        )
                            return;
                        [...root.querySelectorAll<HTMLElement>('[id]')]
                            .find((node) => node.id === focusedId)
                            ?.focus({ preventScroll: true });
                    },
                    { injector: this.injector },
                );
        });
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
    status(): string {
        const input = this.context().documentInput;
        return input?.kind === 'absent'
            ? this.i18n.translate({ id: 'aur.value.absent' })
            : input?.kind === 'raw'
              ? this.i18n.translate({ id: 'aur.value.draft' })
              : input?.kind === 'value' && input.value === null
                ? this.i18n.translate({ id: 'aur.value.null' })
                : this.enumeration() && this.draft()
                  ? this.i18n.translate({ id: 'aur.value.unknown' })
                  : this.i18n.translate({ id: 'aur.value.present' });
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
