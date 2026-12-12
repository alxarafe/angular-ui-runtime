/** SPDX-License-Identifier: Apache-2.0 */
import { forwardRef, Component, ElementRef, inject, input, type InputSignal } from '@angular/core';
import type { ContextAction } from './form-definition.js';
import { AurIcon } from '../theme/aur-icon.js';
import { AurActionHint } from '../theme/action-hint.js';
import { ThemeRegistry } from '../theme/theme-runtime.js';
import { visualScopeStyles, visualControlStyles } from '../theme/visual-styles.js';

/** Effective, ordered action group. Capture request at the originating interaction. */
export interface FormActionsPresentationContext {
    readonly id: string;
    readonly label: string;
    readonly actions: readonly ContextAction[];
    /** True means admitted and forwarded, never executed or saved by AUR. */
    readonly request: (id: string) => boolean;
}
export interface FormActionsPresentation {
    readonly context: InputSignal<FormActionsPresentationContext>;
    focus(id: string): boolean;
    activeAction(): string | undefined;
}

@Component({
    selector: 'aur-form-actions-presentation',
    standalone: true,
    imports: [forwardRef(() => AurIcon), AurActionHint],
    template: `<div role="group" [attr.aria-label]="context().label">
        @for (action of context().actions; track action.id) {
            <button
                type="button"
                [attr.data-aur-form-action]="action.id"
                [aurActionHint]="action.label"
                [disabled]="!action.enabled"
                (click)="context().request(action.id)"
            >
                @if (hasIcons && action.icon; as icon) {
                    <aur-icon [name]="icon" />
                }
                {{ action.label }}
            </button>
        }
    </div>`,
    styles: [
        ':host{display:block;min-width:0}[role=group]{display:flex;flex-wrap:wrap;gap:var(--aur-action-gap,.5rem);margin-block:.5rem}button{display:inline-flex;align-items:center;gap:.4rem;min-height:var(--aur-control-min-height,var(--_aur-theme-control-min-height,2.25rem));max-width:100%;white-space:normal;overflow-wrap:anywhere;padding:var(--aur-control-padding,.5rem);margin:0;font:inherit;cursor:pointer}',
        visualScopeStyles,
        visualControlStyles,
    ],
})
export class AurFormActionsPresentation implements FormActionsPresentation {
    protected readonly hasIcons =
        inject(ThemeRegistry, { optional: true })?.hasDefaultIcons ?? false;
    readonly context = input.required<FormActionsPresentationContext>();
    private readonly root = inject<ElementRef<HTMLElement>>(ElementRef);
    focus(id: string): boolean {
        const node = [
            ...this.root.nativeElement.querySelectorAll<HTMLButtonElement>(
                'button[data-aur-form-action]',
            ),
        ].find((button) => button.dataset['aurFormAction'] === id && !button.disabled);
        if (!node) return false;
        node.focus({ preventScroll: true });
        return node.ownerDocument.activeElement === node;
    }
    activeAction(): string | undefined {
        const node = this.root.nativeElement.ownerDocument.activeElement as HTMLElement | null;
        return node && this.root.nativeElement.contains(node)
            ? node.dataset['aurFormAction']
            : undefined;
    }
}
