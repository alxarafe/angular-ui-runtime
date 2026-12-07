/** SPDX-License-Identifier: Apache-2.0 */
// Private installed-APF consumer. Own markup, no neutral-component or DOM dependency.
import { Component, ElementRef, inject, input } from '@angular/core';
import type {
    DetailActionId,
    DetailActionsPresentation,
    DetailActionsPresentationContext,
    ThemeDefinition,
} from '@alxarafe/ui-runtime';

@Component({
    selector: 'qa-detail-action-list',
    standalone: true,
    template: `<section [attr.aria-label]="context().label">
        <ul>
            @for (action of context().actions; track action.id) {
                <li>
                    <button
                        type="button"
                        [attr.data-qa-action]="action.id"
                        [attr.aria-label]="action.label"
                        [disabled]="!action.enabled"
                        (click)="context().request(action.id)"
                    >
                        {{ action.caption }}
                    </button>
                </li>
            }
        </ul>
        <button type="button" (click)="capture()">Capture action callback</button>
    </section>`,
    styles: [
        ':host{display:block;min-width:0}section{border-inline-start:2px solid currentColor;padding-inline-start:.5rem}ul{list-style:none;padding:0;margin:0}li{margin-block:.25rem}button{font:inherit;max-width:100%;overflow-wrap:anywhere}:focus-visible{outline:3px solid currentColor}',
    ],
})
class ExternalDetailActions implements DetailActionsPresentation {
    readonly context = input.required<DetailActionsPresentationContext>();
    private readonly root = inject<ElementRef<HTMLElement>>(ElementRef);
    focus(id: DetailActionId): boolean {
        const node = [
            ...this.root.nativeElement.querySelectorAll<HTMLButtonElement>('[data-qa-action]'),
        ].find((button) => button.dataset['qaAction'] === id && !button.disabled);
        if (!node) return false;
        node.focus({ preventScroll: true });
        return node.ownerDocument.activeElement === node;
    }
    activeAction(): DetailActionId | undefined {
        const root = this.root.nativeElement,
            node = root.ownerDocument.activeElement as HTMLElement | null;
        return node && root.contains(node)
            ? (node.dataset['qaAction'] as DetailActionId | undefined)
            : undefined;
    }
    protected capture(): void {
        (
            globalThis as typeof globalThis & {
                __qaDetailAction?: (id: DetailActionId) => boolean;
            }
        ).__qaDetailAction = this.context().request;
    }
}
export const DETAIL_ACTION_THEMES: readonly ThemeDefinition[] = [
    {
        id: 'detail-row-external',
        cssClass: 'theme-default',
        overrides: {},
        components: { detailRowActions: ExternalDetailActions },
    },
    {
        id: 'detail-collection-external',
        cssClass: 'theme-default',
        overrides: {},
        components: { detailCollectionActions: ExternalDetailActions },
    },
];
