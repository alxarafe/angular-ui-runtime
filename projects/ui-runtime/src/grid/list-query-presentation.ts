/** SPDX-License-Identifier: Apache-2.0 */
import { AurActionFace } from '../theme/action-face.js';
import {
    forwardRef,
    Component,
    ElementRef,
    inject,
    input,
    viewChild,
    type InputSignal,
} from '@angular/core';
import { AurIcon } from '../theme/aur-icon.js';
import { AurActionHint } from '../theme/action-hint.js';
import { ThemeRegistry } from '../theme/theme-runtime.js';
import {
    visualScopeStyles,
    visualControlStyles,
    visualActionLayoutStyles,
} from '../theme/visual-styles.js';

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
    host: { class: 'aur-control-group' },
    standalone: true,
    imports: [AurActionFace, forwardRef(() => AurIcon), AurActionHint],
    template: `<div class="query" role="group" [attr.aria-label]="context().label">
        <ng-content />
        <button
            class="aur-action-button"
            #apply
            type="button"
            [disabled]="!context().enabled"
            [aurActionHint]="context().applyLabel"
            (click)="context().request()"
        >
            <ng-container *aurActionFace="['query', context().id, 'apply']">
                @if (hasIcons) {
                    <aur-icon name="apply-query" />
                }
                {{ context().applyLabel }}
            </ng-container>
        </button>
    </div>`,
    styles: [
        visualActionLayoutStyles,
        ':host{display:block;min-width:0;max-width:100%}.query{display:flex;flex-wrap:wrap;gap:.75rem;align-items:flex-end;min-width:0;--_aur-list-query-field-flex:1 1 14rem}button{display:inline-flex;align-items:center;justify-content:center;gap:.4rem;flex:none;margin:0}',
        visualScopeStyles,
        visualControlStyles,
    ],
})
export class AurListQueryPresentation implements ListQueryPresentation {
    protected readonly hasIcons =
        inject(ThemeRegistry, { optional: true })?.hasDefaultIcons ?? false;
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
