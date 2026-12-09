/** SPDX-License-Identifier: Apache-2.0 */
import { Component, ElementRef, inject, input, type InputSignal } from '@angular/core';
import { visualScopeStyles, visualControlStyles } from '../theme/visual-styles.js';

export type DetailActionId = 'add' | 'remove' | 'move-up' | 'move-down';
export interface DetailAction {
    readonly id: DetailActionId;
    /** Localized visible caption and accessible name are distinct. */
    readonly caption: string;
    readonly label: string;
    readonly enabled: boolean;
}
/** An effective, localized action group. No row values, mutation or reorder policy. */
export interface DetailActionsPresentationContext {
    readonly id: string;
    readonly label: string;
    readonly actions: readonly DetailAction[];
    /** True means admitted and forwarded, not that the consumer accepted the change. */
    readonly request: (id: DetailActionId) => boolean;
}
/** Both independent ports use the same non-projecting action and logical-focus contract. */
export interface DetailActionsPresentation {
    readonly context: InputSignal<DetailActionsPresentationContext>;
    focus(id: DetailActionId): boolean;
    activeAction(): DetailActionId | undefined;
}

@Component({
    selector: 'aur-detail-actions-presentation',
    standalone: true,
    template: `<div role="group" [attr.aria-label]="context().label">
        @for (action of context().actions; track action.id) {
            <button
                type="button"
                [attr.data-aur-detail-action]="action.id"
                [attr.aria-label]="action.label"
                [disabled]="!action.enabled"
                (click)="context().request(action.id)"
            >
                {{ action.caption }}
            </button>
        }
    </div>`,
    styles: [
        ':host{display:block;min-width:0}button{min-height:var(--aur-control-min-height,auto);font:inherit;padding:var(--aur-control-padding,.5rem);margin:.25rem;max-width:100%;white-space:normal;overflow-wrap:break-word}',
        visualScopeStyles,
        visualControlStyles,
    ],
})
export class AurDetailActionsPresentation implements DetailActionsPresentation {
    readonly context = input.required<DetailActionsPresentationContext>();
    private readonly root = inject<ElementRef<HTMLElement>>(ElementRef);
    focus(id: DetailActionId): boolean {
        const node = [
            ...this.root.nativeElement.querySelectorAll<HTMLButtonElement>(
                'button[data-aur-detail-action]',
            ),
        ].find((button) => button.dataset['aurDetailAction'] === id && !button.disabled);
        if (!node) return false;
        node.focus({ preventScroll: true });
        return node.ownerDocument.activeElement === node;
    }
    activeAction(): DetailActionId | undefined {
        const root = this.root.nativeElement;
        const node = root.ownerDocument.activeElement as HTMLElement | null;
        return node && root.contains(node)
            ? (node.dataset['aurDetailAction'] as DetailActionId | undefined)
            : undefined;
    }
}
