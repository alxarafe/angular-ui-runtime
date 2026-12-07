/** SPDX-License-Identifier: Apache-2.0 */
import { Component, ElementRef, input, viewChild } from '@angular/core';
import {
    AurDetailGridPlacement,
    type DetailGridBodyContext,
    type DetailGridBodyPresentation,
    type ThemeDefinition,
} from '@alxarafe/ui-runtime';

@Component({
    standalone: true,
    imports: [AurDetailGridPlacement],
    template: `<section
        #region
        tabindex="0"
        role="region"
        [attr.aria-label]="context().label"
        [attr.aria-describedby]="context().describedBy ?? null"
        data-qa-detail-cards
    >
        <h3>{{ context().label }}</h3>
        @for (row of context().rows; track row.key) {
            <article [attr.aria-label]="row.label" [attr.data-qa-row]="row.key">
                <h4>{{ row.label }}</h4>
                @for (cell of row.cells; track cell.columnId) {
                    <div class="cell">
                        <ng-container [aurDetailGridPlacement]="cell.placement" />
                    </div>
                }
                <div><ng-container [aurDetailGridPlacement]="row.actions" /></div>
            </article>
        } @empty {
            <p>{{ context().emptyLabel }}</p>
        }
    </section>`,
    styles: [
        ':host{display:block;min-width:0;max-width:100%}section{display:grid;gap:.5rem;min-width:0;max-width:100%;padding:.25rem}article{border:2px solid currentColor;padding:.5rem;min-width:0;max-width:100%;overflow-wrap:anywhere;display:grid;gap:.5rem}.cell{min-width:0;max-width:100%;overflow-x:auto}:focus-visible{outline:3px solid currentColor}h3,h4{margin:.25rem 0}',
    ],
})
class ExternalDetailCards implements DetailGridBodyPresentation {
    readonly context = input.required<DetailGridBodyContext>();
    private readonly region = viewChild<ElementRef<HTMLElement>>('region');
    focusRegion(): boolean {
        const node = this.region()?.nativeElement;
        if (!node) return false;
        node.focus();
        return node.ownerDocument.activeElement === node;
    }
    activeRegion(): boolean {
        const node = this.region()?.nativeElement;
        return !!node && node.ownerDocument.activeElement === node;
    }
}
export const DETAIL_BODY_THEME: ThemeDefinition = {
    id: 'detail-body-external',
    cssClass: 'theme-default',
    overrides: {},
    components: { detailGridBody: ExternalDetailCards },
};
