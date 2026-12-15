/** SPDX-License-Identifier: Apache-2.0 */
import { AurActionFace } from '../theme/action-face.js';
import { Component, ElementRef, input, viewChild, type InputSignal } from '@angular/core';
import type { ChoicePageDirection } from '../selector/choice-options.js';
import {
    visualScopeStyles,
    visualControlStyles,
    visualActionLayoutStyles,
} from '../theme/visual-styles.js';

/** Effective, localized pagination chrome. The grid alone computes page offsets. */
export interface ListPaginationPresentationContext {
    readonly id: string;
    readonly label: string;
    readonly summary: string;
    readonly previousLabel: string;
    readonly nextLabel: string;
    readonly previousEnabled: boolean;
    readonly nextEnabled: boolean;
    /** Request a direction from the current page; never fetch or change local data. */
    readonly request: (direction: ChoicePageDirection) => boolean;
}

/** Non-projecting presentation with logical focus on the two navigation actions. */
export interface ListPaginationPresentation {
    readonly context: InputSignal<ListPaginationPresentationContext>;
    focus(direction: ChoicePageDirection): boolean;
    activeDirection(): ChoicePageDirection | undefined;
}

@Component({
    selector: 'aur-list-pagination-presentation',
    host: { class: 'aur-control-group' },
    standalone: true,
    imports: [AurActionFace],
    template: `<nav [attr.aria-label]="context().label">
        <button
            class="aur-action-button"
            #previous
            type="button"
            [disabled]="!context().previousEnabled"
            (click)="context().request('previous')"
        >
            <ng-container *aurActionFace="['pagination', context().id, 'previous']">
                {{ context().previousLabel }}
            </ng-container>
        </button>
        <span>{{ context().summary }}</span>
        <button
            class="aur-action-button"
            #next
            type="button"
            [disabled]="!context().nextEnabled"
            (click)="context().request('next')"
        >
            <ng-container *aurActionFace="['pagination', context().id, 'next']">
                {{ context().nextLabel }}
            </ng-container>
        </button>
    </nav>`,
    styles: [
        visualActionLayoutStyles,
        ':host{display:block;min-width:0;max-width:100%}nav{display:flex;flex-wrap:wrap;align-items:center}button{min-height:var(--aur-control-min-height,var(--_aur-theme-control-min-height,auto));margin:.25rem}span{min-width:0;overflow-wrap:anywhere}',
        visualScopeStyles,
        visualControlStyles,
    ],
})
export class AurListPaginationPresentation implements ListPaginationPresentation {
    readonly context = input.required<ListPaginationPresentationContext>();
    private readonly previous = viewChild<ElementRef<HTMLButtonElement>>('previous');
    private readonly next = viewChild<ElementRef<HTMLButtonElement>>('next');
    focus(direction: ChoicePageDirection): boolean {
        const node = (direction === 'previous' ? this.previous() : this.next())?.nativeElement;
        if (!node || node.disabled) return false;
        node.focus({ preventScroll: true });
        return node.ownerDocument.activeElement === node;
    }
    activeDirection(): ChoicePageDirection | undefined {
        const previous = this.previous()?.nativeElement;
        const next = this.next()?.nativeElement;
        if (previous && previous.ownerDocument.activeElement === previous) return 'previous';
        if (next && next.ownerDocument.activeElement === next) return 'next';
        return undefined;
    }
}
