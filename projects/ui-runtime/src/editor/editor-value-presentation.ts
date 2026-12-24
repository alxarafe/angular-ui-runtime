/** SPDX-License-Identifier: Apache-2.0 */
import { AurActionFace } from '../theme/action-face.js';
import {
    Component,
    Directive,
    ElementRef,
    Input,
    inject,
    input,
    viewChildren,
} from '@angular/core';
import { AurI18n } from '../i18n/i18n.js';
import { moneyEditingText } from './money-editor.js';
import { numericEditingText } from './numeric-entry.js';
import { visualScopeStyles, visualControlStyles } from '../theme/visual-styles.js';
import { AurEditorRendererOutlet } from './editor-renderer-outlet.js';
import type {
    EditorPresentation,
    EditorPresentationContext,
    EditorRole,
    EditorSurfaceIdentity,
    EditorSurface,
} from './editor-presentation.js';

/** Native value writes reset selection; a separator-only projection must not. */
@Directive({ selector: 'input[aurExactEditingSurface]', standalone: true })
class AurExactEditingSurface {
    private readonly element = inject<ElementRef<HTMLInputElement>>(ElementRef).nativeElement;
    private previous?: { text: string; separator: string; display: string };

    @Input({ required: true })
    set aurExactEditingSurface(surface: Extract<EditorSurface, { kind: 'text' }>) {
        const node = this.element;
        const separator =
            surface.money?.decimalSeparator ?? surface.numeric?.decimalSeparator ?? '.';
        const display = numericEditingText(surface.text, separator);
        const previous = this.previous;
        this.previous = { text: surface.text, separator, display };
        // Match native property-binding behavior for unchanged projections and user input echoes.
        if (previous?.display === display || node.value === display) return;
        const retain =
            previous !== undefined &&
            previous.text === surface.text &&
            previous.separator !== separator &&
            previous.display === node.value &&
            node.ownerDocument.activeElement === node;
        const start = node.selectionStart;
        const end = node.selectionEnd;
        const direction = node.selectionDirection;
        const offset = (index: number) =>
            numericEditingText(
                numericEditingText(node.value.slice(0, index), previous?.separator),
                separator,
            ).length;
        const selection =
            retain && start !== null && end !== null
                ? { start: offset(start), end: offset(end), direction }
                : undefined;
        node.value = display;
        if (selection)
            node.setSelectionRange(
                selection.start,
                selection.end,
                selection.direction ?? undefined,
            );
    }
}

/** Reusable display only: the functional host owns every projection and observation decision. */
@Component({
    selector: 'aur-editor-value-presentation',
    host: { class: 'aur-control-group aur-field-controls' },
    imports: [AurActionFace, AurEditorRendererOutlet, AurExactEditingSurface],
    template: `@for (surface of context().surfaces; track surface.identity) {
            @if (surface.kind === 'renderer') {
                <aur-editor-renderer-outlet [context]="context()" [surface]="surface" />
            } @else {
                <label
                    [for]="surface.access.id"
                    [class.compact-label]="
                        surface.access.compactLabel && context().surfaces.length === 1
                    "
                    >{{ surface.access.label }}</label
                >
                @switch (surface.kind) {
                    @case ('text') {
                        @if (surface.multiline) {
                            <textarea
                                #text
                                [id]="surface.access.id"
                                [value]="surface.text"
                                [disabled]="surface.access.disabled"
                                [readOnly]="surface.access.readOnly"
                                [attr.data-aur-editor-role]="surface.role"
                                [attr.aria-describedby]="
                                    surface.access.describedBy.join(' ') || null
                                "
                                [attr.aria-invalid]="surface.access.invalid || null"
                                [attr.data-aur-dirty]="surface.access.dirty ? true : null"
                                (input)="
                                    context().observe({
                                        kind: 'text',
                                        surface: surface.identity,
                                        text: text.value,
                                    })
                                "
                            ></textarea>
                        } @else if (surface.money; as money) {
                            <div class="money-editor" dir="ltr">
                                @if (money.position === 'before') {
                                    <span aria-hidden="true">{{ money.label }}</span>
                                }
                                <input
                                    #text
                                    type="text"
                                    inputmode="decimal"
                                    [id]="surface.access.id"
                                    [aurExactEditingSurface]="surface"
                                    [disabled]="surface.access.disabled"
                                    [readOnly]="surface.access.readOnly"
                                    [attr.aria-label]="
                                        surface.access.label + ' (' + money.currency + ')'
                                    "
                                    [attr.data-aur-editor-role]="surface.role"
                                    [attr.aria-describedby]="
                                        surface.access.describedBy.join(' ') || null
                                    "
                                    [attr.aria-invalid]="surface.access.invalid || null"
                                    [attr.data-aur-dirty]="surface.access.dirty ? true : null"
                                    (input)="
                                        context().observe({
                                            kind: 'text',
                                            surface: surface.identity,
                                            text: moneyText(text.value, money.decimalSeparator),
                                        })
                                    "
                                />
                                @if (money.position === 'after') {
                                    <span aria-hidden="true">{{ money.label }}</span>
                                }
                            </div>
                        } @else if (surface.numeric?.unit === 'percent') {
                            <div class="numeric-percent" dir="ltr">
                                <input
                                    #text
                                    type="text"
                                    [id]="surface.access.id"
                                    [aurExactEditingSurface]="surface"
                                    [attr.inputmode]="
                                        surface.numeric.kind === 'integer' ? 'numeric' : 'decimal'
                                    "
                                    class="numeric-editor"
                                    [disabled]="surface.access.disabled"
                                    [readOnly]="surface.access.readOnly"
                                    [attr.aria-label]="surface.access.label + ' (%)'"
                                    [attr.data-aur-editor-role]="surface.role"
                                    [attr.aria-describedby]="
                                        surface.access.describedBy.join(' ') || null
                                    "
                                    [attr.aria-invalid]="surface.access.invalid || null"
                                    [attr.data-aur-dirty]="surface.access.dirty ? true : null"
                                    (input)="
                                        context().observe({
                                            kind: 'text',
                                            surface: surface.identity,
                                            text: numericText(
                                                text.value,
                                                surface.numeric.decimalSeparator
                                            ),
                                        })
                                    "
                                />
                                <span aria-hidden="true">%</span>
                            </div>
                        } @else {
                            <input
                                #text
                                type="text"
                                [id]="surface.access.id"
                                [aurExactEditingSurface]="surface"
                                [attr.inputmode]="
                                    surface.numeric
                                        ? surface.numeric.kind === 'integer'
                                            ? 'numeric'
                                            : 'decimal'
                                        : null
                                "
                                [class.numeric-editor]="!!surface.numeric"
                                [disabled]="surface.access.disabled"
                                [readOnly]="surface.access.readOnly"
                                [attr.data-aur-editor-role]="surface.role"
                                [attr.aria-describedby]="
                                    surface.access.describedBy.join(' ') || null
                                "
                                [attr.aria-invalid]="surface.access.invalid || null"
                                [attr.data-aur-dirty]="surface.access.dirty ? true : null"
                                (input)="
                                    context().observe({
                                        kind: 'text',
                                        surface: surface.identity,
                                        text: numericText(
                                            text.value,
                                            surface.numeric?.decimalSeparator
                                        ),
                                    })
                                "
                            />
                        }
                    }
                    @case ('boolean') {
                        <input
                            #check
                            type="checkbox"
                            [id]="surface.access.id"
                            [checked]="surface.checked"
                            [disabled]="surface.access.disabled || surface.access.readOnly"
                            [attr.data-aur-editor-role]="surface.role"
                            [attr.aria-describedby]="surface.access.describedBy.join(' ') || null"
                            [attr.aria-invalid]="surface.access.invalid || null"
                            [attr.data-aur-dirty]="surface.access.dirty ? true : null"
                            (change)="
                                context().observe({
                                    kind: 'boolean',
                                    surface: surface.identity,
                                    checked: check.checked,
                                })
                            "
                        />
                    }
                    @case ('selection') {
                        <select
                            #select
                            [id]="surface.access.id"
                            [value]="surface.selected"
                            [disabled]="surface.access.disabled || surface.access.readOnly"
                            [attr.data-aur-editor-role]="surface.role"
                            [attr.aria-describedby]="surface.access.describedBy.join(' ') || null"
                            [attr.aria-invalid]="surface.access.invalid || null"
                            [attr.data-aur-dirty]="surface.access.dirty ? true : null"
                            (change)="
                                context().observe({
                                    kind: 'selection',
                                    surface: surface.identity,
                                    token: select.value,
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
                    @case ('native') {
                        <input
                            #native
                            [type]="surface.type"
                            [id]="surface.access.id"
                            [value]="surface.text"
                            [min]="surface.min"
                            [max]="surface.max"
                            [attr.step]="surface.step ?? null"
                            [disabled]="surface.access.disabled"
                            [readOnly]="surface.access.readOnly"
                            [attr.data-aur-editor-role]="surface.role"
                            [attr.aria-describedby]="surface.access.describedBy.join(' ') || null"
                            [attr.aria-invalid]="surface.access.invalid || null"
                            [attr.data-aur-dirty]="surface.access.dirty ? true : null"
                            (input)="
                                context().observe({
                                    kind: 'native-input',
                                    surface: surface.identity,
                                    text: native.value,
                                })
                            "
                        />
                    }
                }
            }
        }
        @if (context().paging; as page) {
            @if (page.previous || page.next || page.busy || page.error || page.label) {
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
                    @if (page.previous || page.next || page.busy || page.error) {
                        <button
                            class="aur-action-button"
                            type="button"
                            data-aur-editor-role="previous"
                            [disabled]="page.busy || !page.previous || blocked()"
                            (click)="context().observe({ kind: 'page', direction: 'previous' })"
                        >
                            <ng-container
                                *aurActionFace="[
                                    'choice-page',
                                    context().surfaces.length === 1
                                        ? context().surfaces[0]?.access.id
                                        : undefined,
                                    'previous',
                                ]"
                            >
                                {{ i18n.translate({ id: 'aur.editor.previousChoices' }) }}
                            </ng-container>
                        </button>
                        <button
                            class="aur-action-button"
                            type="button"
                            data-aur-editor-role="next"
                            [disabled]="page.busy || !page.next || blocked()"
                            (click)="context().observe({ kind: 'page', direction: 'next' })"
                        >
                            <ng-container
                                *aurActionFace="[
                                    'choice-page',
                                    context().surfaces.length === 1
                                        ? context().surfaces[0]?.access.id
                                        : undefined,
                                    'next',
                                ]"
                            >
                                {{ i18n.translate({ id: 'aur.editor.nextChoices' }) }}
                            </ng-container>
                        </button>
                    }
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
        }`,
    styles: [
        ':host{display:contents}label{display:block;margin-block:.35rem .2rem}input,textarea,select,button{font:inherit;max-width:100%;box-sizing:border-box}input[type=text],textarea,select{width:var(--_aur-form-editor-width,min(100%,22rem));max-width:var(--aur-field-max-width,100%)}textarea{min-height:3rem;resize:vertical}button{min-height:var(--aur-control-min-height,var(--_aur-theme-control-min-height,auto));margin:.2rem;padding:var(--aur-control-padding,.35rem)}span{margin:.3rem}input:focus-visible,textarea:focus-visible,select:focus-visible,button:focus-visible{outline:var(--aur-focus-width,var(--_aur-theme-focus-width,3px)) solid var(--aur-focus-color,currentColor);outline-offset:var(--aur-focus-offset,var(--_aur-theme-focus-offset,2px))}',
        `
            label.compact-label {
                position: absolute;
                width: 1px;
                height: 1px;
                padding: 0;
                margin: -1px;
                overflow: hidden;
                clip-path: inset(50%);
                white-space: nowrap;
            }
        `,
        visualScopeStyles,
        visualControlStyles,
        'input.numeric-editor{text-align:right;font-variant-numeric:tabular-nums}',
        '.numeric-percent{display:flex;align-items:center;gap:.35rem;width:var(--_aur-form-editor-width,min(100%,22rem));max-width:var(--aur-field-max-width,100%);min-width:0}.numeric-percent input[type=text]{flex:1;min-width:0;width:0}.numeric-percent span{flex:none;margin:0;color:var(--aur-text,currentColor)}',
        '.money-editor{display:flex;align-items:center;gap:.35rem;width:var(--_aur-form-editor-width,min(100%,22rem));max-width:var(--aur-field-max-width,100%);min-width:0}.money-editor input[type=text]{flex:1;min-width:0;width:0;text-align:right;font-variant-numeric:tabular-nums}.money-editor span{flex:none;margin:0;color:var(--aur-text,currentColor)}',
    ],
})
export class AurEditorValuePresentation implements EditorPresentation {
    readonly context = input.required<EditorPresentationContext>();
    protected readonly i18n = inject(AurI18n);
    private readonly root = inject<ElementRef<HTMLElement>>(ElementRef);
    private readonly renderers = viewChildren(AurEditorRendererOutlet);
    protected readonly moneyText = moneyEditingText;
    protected readonly numericText = numericEditingText;
    protected blocked(): boolean {
        return this.context().surfaces.some((s) => s.access.disabled || s.access.readOnly);
    }
    focus(role: EditorRole): boolean {
        const surface = this.context().surfaces.find((item) => item.role === role);
        if (surface?.kind === 'renderer')
            return (
                this.renderers()
                    .find((outlet) => outlet.surface().identity === surface.identity)
                    ?.focus() === true
            );
        const node = [
            ...this.root.nativeElement.querySelectorAll<HTMLElement>('[data-aur-editor-role]'),
        ].find(
            (item) =>
                (surface
                    ? item.id === surface.access.id
                    : item.dataset['aurEditorRole'] === role) &&
                !(item as HTMLInputElement).disabled,
        );
        if (!node) return false;
        node.focus({ preventScroll: true });
        return node.ownerDocument.activeElement === node;
    }
    activeRole(): EditorRole | undefined {
        const renderer = this.renderers().find((outlet) => outlet.active());
        if (renderer) return renderer.surface().role;
        const node = this.root.nativeElement.ownerDocument.activeElement as HTMLElement | null;
        return node && this.root.nativeElement.contains(node)
            ? (node.dataset['aurEditorRole'] as EditorRole | undefined)
            : undefined;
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
        const node = [
            ...this.root.nativeElement.querySelectorAll<
                HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
            >('[id]'),
        ].find((item) => item.id === surface.access.id);
        if (!node) return;
        if (surface.kind === 'boolean') (node as HTMLInputElement).checked = surface.checked;
        else {
            const value =
                surface.kind === 'selection'
                    ? surface.selected
                    : surface.kind === 'text' && surface.money
                      ? moneyEditingText(surface.text, surface.money.decimalSeparator)
                      : surface.kind === 'text'
                        ? numericEditingText(surface.text, surface.numeric?.decimalSeparator)
                        : surface.text;
            if (node.value !== value) node.value = value;
        }
    }
}
