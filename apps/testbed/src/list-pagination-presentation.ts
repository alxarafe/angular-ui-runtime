/** SPDX-License-Identifier: Apache-2.0 */
// Private installed-APF consumer; an independent non-projecting implementation.
import { Component, ElementRef, input, viewChild } from '@angular/core';
import type {
    ChoicePageDirection,
    ListPaginationPresentation,
    ListPaginationPresentationContext,
    ThemeDefinition,
} from '@alxarafe/ui-runtime';

@Component({
    selector: 'qa-external-list-pagination',
    standalone: true,
    template: `<nav [attr.aria-label]="context().label">
        <p>{{ context().summary }}</p>
        <div>
            <button
                #next
                type="button"
                [disabled]="!context().nextEnabled"
                (click)="context().request('next')"
            >
                {{ context().nextLabel }}
            </button>
            <button
                #previous
                type="button"
                [disabled]="!context().previousEnabled"
                (click)="context().request('previous')"
            >
                {{ context().previousLabel }}
            </button>
            <button type="button" (click)="capture()">Capture pagination callback</button>
        </div>
    </nav>`,
    styles: [
        ':host{display:block;min-width:0}nav{border:1px solid currentColor;padding:.5rem}nav div{display:flex;flex-wrap:wrap;gap:.5rem}button{font:inherit;max-width:100%;overflow-wrap:anywhere}p{overflow-wrap:anywhere}',
    ],
})
class ExternalListPagination implements ListPaginationPresentation {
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
    protected capture(): void {
        (
            globalThis as typeof globalThis & {
                __qaListPage?: (direction: ChoicePageDirection) => boolean;
            }
        ).__qaListPage = this.context().request;
    }
}
export const LIST_PAGINATION_THEME: ThemeDefinition = {
    id: 'list-pagination-external',
    cssClass: 'theme-default',
    overrides: {},
    components: { listPagination: ExternalListPagination },
};
