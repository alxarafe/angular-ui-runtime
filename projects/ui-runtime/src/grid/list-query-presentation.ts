/** SPDX-License-Identifier: Apache-2.0 */
import { Component, ElementRef, input, viewChild, type InputSignal } from '@angular/core';
import { visualScopeStyles, visualControlStyles } from '../theme/visual-styles.js';

/** Effective chrome only: controls, query values and interpretation stay with their owners. */
export interface ListQueryPresentationContext {
    readonly id: string;
    readonly label: string;
    readonly applyLabel: string;
    readonly enabled: boolean;
    /** Admission to the existing queryApply channel, not execution of a query. */
    readonly request: () => boolean;
}

/** One retained projection of query controls, with a presentation-owned Apply action. */
export interface ListQueryPresentation {
    readonly context: InputSignal<ListQueryPresentationContext>;
    focusApply(): boolean;
    activeApply(): boolean;
}

@Component({
    selector: 'aur-list-query-presentation',
    standalone: true,
    template: `<div class="query" role="group" [attr.aria-label]="context().label">
        <ng-content />
        <button #apply type="button" [disabled]="!context().enabled" (click)="context().request()">
            {{ context().applyLabel }}
        </button>
    </div>`,
    styles: [
        ':host{display:block;min-width:0;max-width:100%}.query{display:flex;flex-wrap:wrap;gap:.75rem;min-width:0;--_aur-list-query-field-flex:1 1 14rem}button{min-height:var(--aur-control-min-height,auto);font:inherit;padding:var(--aur-control-padding,.5rem);margin:.25rem;max-width:100%;white-space:normal;overflow-wrap:anywhere}',
        visualScopeStyles,
        visualControlStyles,
    ],
})
export class AurListQueryPresentation implements ListQueryPresentation {
    readonly context = input.required<ListQueryPresentationContext>();
    private readonly apply = viewChild<ElementRef<HTMLButtonElement>>('apply');
    focusApply(): boolean {
        const node = this.apply()?.nativeElement;
        if (!node || node.disabled) return false;
        node.focus({ preventScroll: true });
        return node.ownerDocument.activeElement === node;
    }
    activeApply(): boolean {
        const node = this.apply()?.nativeElement;
        return !!node && node.ownerDocument.activeElement === node;
    }
}
