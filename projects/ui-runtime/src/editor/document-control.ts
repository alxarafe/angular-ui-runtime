import { EditorLifecycle, editorSurfaceKey } from './editor-lifecycle.js';
import { visualScopeStyles, visualControlStyles } from '../theme/visual-styles.js';
import { AurI18n } from '../i18n/i18n.js';
/** SPDX-License-Identifier: Apache-2.0 */
import {
    Component,
    DestroyRef,
    ElementRef,
    Injector,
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
import { fieldEditsBlocked } from './input-behavior.js';
import { retainedFocusWithin } from '../structure/retained-focus.js';

/** Scalar optional controls stay unchanged; this adapter owns lossless states and outward events. */
@Component({
    selector: 'aur-document-control',
    imports: [DocumentInput],
    host: {
        role: 'group',
        '[attr.aria-describedby]': "context().describedBy?.join(' ') || null",
        '[attr.aria-invalid]': 'context().invalid || null',
    },
    template: `<ng-container #target />
        @if (!binding().component) {
            <p role="status">{{ i18n.translate({ id: 'aur.editor.losslessFallback' }) }}</p>
            <label [for]="context().id">{{
                i18n.translate({
                    id: 'aur.editor.exactLabel',
                    parameters: { label: context().label },
                })
            }}</label>
            <select
                [id]="context().id"
                [value]="binding().index < 0 ? '' : '' + binding().index"
                [disabled]="context().disabled || context().readOnly"
                [attr.aria-describedby]="context().describedBy?.join(' ') || null"
                [attr.aria-invalid]="context().invalid || null"
                (change)="choose($event)"
            >
                <option value="" disabled [selected]="binding().index < 0">
                    {{ i18n.translate({ id: 'aur.editor.selectExact' }) }}
                </option>
                @for (value of binding().request.domain.values; track $index) {
                    <option [value]="'' + $index" [selected]="binding().index === $index">
                        {{ label(value) }}
                    </option>
                }
            </select>
        }
        <aur-document-input
            [context]="context()"
            [draftLabel]="true"
            [multiline]="true"
            (editChange)="edit($event)"
        />`,
    styles: [
        ':host{display:block;min-width:0}label{display:block}select{font:inherit;max-width:100%;box-sizing:border-box}select:focus-visible{outline:var(--aur-focus-width,3px) solid var(--aur-focus-color,currentColor);outline-offset:var(--aur-focus-offset,2px)}',
        visualScopeStyles,
        visualControlStyles,
    ],
})
export class DocumentControl {
    protected readonly i18n = inject(AurI18n);
    readonly field = input.required<OptionalControlFormField>();
    readonly context = input.required<FieldRendererContext>();
    readonly editChange = output<EditingInput>();
    private readonly registry = inject(ThemeRegistry);
    private readonly resolver = inject(ThemeResolver);
    protected readonly binding = computed(() =>
        bindDocumentControl(this.field(), this.context(), this.registry, this.resolver),
    );
    private readonly target = viewChild('target', { read: ViewContainerRef });
    private readonly root = inject<ElementRef<HTMLElement>>(ElementRef);
    private readonly injector = inject(Injector);
    private rendered?: Type<FieldRenderer>;
    private generation = 0;
    private readonly owner = inject(DestroyRef);
    private readonly lifecycle = new EditorLifecycle();
    private renderedSurface?: object;
    private activeMount?: object;
    private readonly observationIdentity = computed(() =>
        this.lifecycle.update(
            this.context(),
            JSON.stringify([this.context().id, this.field().controlId]),
            this.binding().component,
            editorSurfaceKey({ ...this.context(), control: this.binding().request }),
        ),
    );

    constructor() {
        this.owner.onDestroy(() => this.lifecycle.destroy());
        effect(() => {
            const target = this.target();
            if (!target) return;
            const binding = this.binding(),
                component = binding.component;
            const identity = this.observationIdentity();
            if (component === this.rendered && identity.surface === this.renderedSurface) return;
            const root = this.root.nativeElement,
                document = root.ownerDocument;
            const active = document.activeElement;
            const focused =
                active && root.contains(active)
                    ? active
                    : active === document.body
                      ? retainedFocusWithin(root)
                      : undefined;
            const id = focused?.id;
            const generation = ++this.generation;
            const mount = Object.freeze({});
            this.activeMount = mount;
            target.clear();
            if (component) {
                // Keep an admitted scalar context until destruction, without disabling and
                // blurring the retiring control. Current binding/generation guards reject its outputs.
                const retiringContext = binding.scalarContext!;
                target.createComponent(component, {
                    bindings: [
                        inputBinding('context', () =>
                            this.observationIdentity().surface === identity.surface
                                ? this.binding().scalarContext!
                                : retiringContext,
                        ),
                        outputBinding<FieldValue>('valueChange', (value) => {
                            if (
                                this.activeMount === mount &&
                                this.lifecycle.accepts(
                                    identity,
                                    this.observationIdentity(),
                                    this.context(),
                                )
                            )
                                this.select(value, component);
                        }),
                    ],
                });
            }
            this.rendered = component;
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
                        const replacement =
                            [...root.querySelectorAll<HTMLElement>('[id]')].find(
                                (el) => el.id === id,
                            ) ?? root.querySelector<HTMLElement>('input,select,textarea,button');
                        replacement?.focus({ preventScroll: true });
                    },
                    { injector: this.injector },
                );
        });
    }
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
