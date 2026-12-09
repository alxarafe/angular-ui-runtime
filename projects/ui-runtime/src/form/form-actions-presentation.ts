/** SPDX-License-Identifier: Apache-2.0 */
import { Component, ElementRef, inject, input, type InputSignal } from '@angular/core';
import type { ContextAction } from './form-definition.js';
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
    template: `<div role="group" [attr.aria-label]="context().label">
        @for (action of context().actions; track action.id) {
            <button
                type="button"
                [attr.data-aur-form-action]="action.id"
                [disabled]="!action.enabled"
                (click)="context().request(action.id)"
            >
                {{ action.label }}
            </button>
        }
    </div>`,
    styles: [
        ':host{display:block;min-width:0}[role=group]{display:flex;flex-wrap:wrap;gap:var(--aur-action-gap,.5rem);margin-block:.5rem}button{min-height:var(--aur-control-min-height,auto);max-width:100%;white-space:normal;overflow-wrap:anywhere;padding:var(--aur-control-padding,.5rem);margin:0;font:inherit;cursor:pointer}',
        visualScopeStyles,
        visualControlStyles,
    ],
})
export class AurFormActionsPresentation implements FormActionsPresentation {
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
