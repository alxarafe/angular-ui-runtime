/** SPDX-License-Identifier: Apache-2.0 */
// Private installed-APF consumer; no runtime source imports or neutral delegation.
import { Component, ElementRef, input, viewChild } from '@angular/core';
import type {
    ListQueryPresentation,
    ListQueryPresentationContext,
    ThemeDefinition,
} from '@alxarafe/ui-runtime';

@Component({
    selector: 'qa-external-list-query',
    standalone: true,
    template: `<section role="group" [attr.aria-label]="context().label">
        <div class="query-fields"><ng-content /></div>
        <footer>
            <button
                #apply
                type="button"
                [disabled]="!context().enabled"
                (click)="context().request()"
            >
                {{ context().applyLabel }}
            </button>
            <button type="button" (click)="capture()">Capture query callback</button>
        </footer>
    </section>`,
    styles: [
        ':host{display:block;min-width:0}.query-fields{display:grid;grid-template-columns:minmax(0,1fr);gap:.5rem}footer{display:flex;flex-wrap:wrap;gap:.5rem}button{font:inherit;max-width:100%;overflow-wrap:anywhere}',
    ],
})
class ExternalListQuery implements ListQueryPresentation {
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
    protected capture(): void {
        (globalThis as typeof globalThis & { __qaListApply?: () => boolean }).__qaListApply =
            this.context().request;
    }
}
export const LIST_QUERY_THEME: ThemeDefinition = {
    id: 'list-query-external',
    cssClass: 'theme-default',
    overrides: {},
    components: { listQuery: ExternalListQuery },
};
