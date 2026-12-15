/** SPDX-License-Identifier: Apache-2.0 */
import { AurActionFace } from '../theme/action-face.js';
import { Component, ElementRef, input, viewChild, type InputSignal } from '@angular/core';
import {
    visualScopeStyles,
    visualControlStyles,
    visualActionLayoutStyles,
} from '../theme/visual-styles.js';

export interface FormGroupPresentationContext {
    readonly id: string;
    readonly label: string;
}
/** Wrap exactly one retained, host-owned group content projection. */
export interface FormGroupPresentation {
    readonly context: InputSignal<FormGroupPresentationContext>;
}
export interface FormSectionPresentationContext {
    readonly id: string;
    readonly label: string;
    readonly headingId: string;
    readonly contentId: string;
    readonly collapsible: boolean;
    readonly collapsed: boolean;
    /** Request an explicit collapsed state. True means admitted, not necessarily echoed. */
    readonly request: (collapsed: boolean) => boolean;
}
/** Wrap exactly one retained content projection; runtime controls visibility. */
export interface FormSectionPresentation {
    readonly context: InputSignal<FormSectionPresentationContext>;
    focus(): boolean;
    activeToggle(): boolean;
}
@Component({
    selector: 'aur-form-group-presentation',
    standalone: true,
    template:
        '<fieldset class="aur-surface-inset"><legend>{{ context().label }}</legend><div class="fields"><ng-content /></div></fieldset>',
    styles: [
        ':host{display:block;min-width:0}fieldset{min-width:0;margin:var(--aur-group-gap,var(--aur-space-3,.75rem)) 0;padding:.75rem;border:var(--aur-border-width,var(--_aur-theme-border-width,1px)) solid var(--aur-border,var(--theme-border,currentColor));border-radius:var(--aur-radius,.35rem)}legend{overflow-wrap:anywhere;padding-inline:.35rem}.fields{display:flex;flex-flow:row wrap;align-items:flex-start;column-gap:var(--aur-field-gap,var(--aur-space-3,.75rem));min-width:0}',
        visualScopeStyles,
        visualControlStyles,
    ],
})
export class AurFormGroupPresentation implements FormGroupPresentation {
    readonly context = input.required<FormGroupPresentationContext>();
}
@Component({
    selector: 'aur-form-section-presentation',
    standalone: true,
    imports: [AurActionFace],
    template: `<section [attr.aria-labelledby]="context().headingId">
        <h3 class="aur-section-heading" [id]="context().headingId">
            @if (context().collapsible) {
                <button
                    type="button"
                    #toggle
                    data-aur-section-toggle
                    [attr.aria-expanded]="!context().collapsed"
                    [attr.aria-controls]="context().contentId"
                    (click)="context().request(!context().collapsed)"
                >
                    <ng-container *aurActionFace="['section', context().id, 'toggle']">
                        {{ context().label }}
                    </ng-container>
                </button>
            } @else {
                {{ context().label }}
            }
        </h3>
        <ng-content />
    </section>`,
    styles: [
        visualActionLayoutStyles,
        ':host{display:block;min-width:0}h3{overflow-wrap:anywhere;font-size:1.05em;margin:.75rem 0}button{min-height:var(--aur-control-min-height,var(--_aur-theme-control-min-height,auto));margin:.25rem;cursor:pointer}',
        visualScopeStyles,
        visualControlStyles,
    ],
})
export class AurFormSectionPresentation implements FormSectionPresentation {
    readonly context = input.required<FormSectionPresentationContext>();
    private readonly toggle = viewChild<ElementRef<HTMLButtonElement>>('toggle');
    focus(): boolean {
        const toggle = this.toggle()?.nativeElement;
        if (!toggle) return false;
        toggle.focus({ preventScroll: true });
        return toggle.ownerDocument.activeElement === toggle;
    }
    activeToggle(): boolean {
        const toggle = this.toggle()?.nativeElement;
        return !!toggle && toggle.ownerDocument.activeElement === toggle;
    }
}
