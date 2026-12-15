/** SPDX-License-Identifier: Apache-2.0; adapted from AUR neutral overflow presentation. */
import { Component, ElementRef, input, viewChild } from '@angular/core';
import { AurActionFace } from '@alxarafe/ui-runtime';
import type {
    MenuOverflowFocusTarget,
    MenuOverflowPresentation,
    MenuOverflowPresentationContext,
} from '@alxarafe/ui-runtime';
import { classicMenuStyles } from './menu-styles.js';

/** Classic beveled frame; the shell owns the projected menu nodes and their state. */
@Component({
    selector: 'aur-vintage-menu-overflow',
    imports: [AurActionFace],
    template: `<button
            type="button"
            #toggle
            [attr.aria-expanded]="context().open"
            (click)="context().request(!context().open)"
        >
            <ng-container
                *aurActionFace="['menu-overflow', undefined, 'toggle']; navigation: true"
                >{{ context().label }}</ng-container
            >
        </button>
        <section [attr.aria-label]="context().label" [hidden]="!context().open">
            <button type="button" #close (click)="context().request(false)">
                <ng-container
                    *aurActionFace="['menu-overflow', undefined, 'close']; navigation: true"
                    >{{ context().closeLabel }}</ng-container
                >
            </button>
            <ng-content />
        </section>`,
    styles: [
        classicMenuStyles,
        `
            section {
                box-sizing: border-box;
                min-width: 0;
                max-width: 100%;
                padding: var(--aur-space-2, 0.5rem);
                border: var(--aur-border-width, 1px) solid
                    var(--aur-border, var(--theme-border, #484848));
                border-radius: var(--aur-radius, 0);
                background: var(--aur-surface, var(--theme-code, #c0c0c0));
                box-shadow:
                    inset 1px 1px #fff,
                    inset -1px -1px #808080;
            }
            [hidden] {
                display: none !important;
            }
            @media (forced-colors: active) {
                section {
                    box-shadow: none;
                }
            }
        `,
    ],
})
export class VintageMenuOverflowPresentation implements MenuOverflowPresentation {
    readonly context = input.required<MenuOverflowPresentationContext>();
    private readonly toggle = viewChild<ElementRef<HTMLButtonElement>>('toggle');
    private readonly close = viewChild<ElementRef<HTMLButtonElement>>('close');
    focus(target: MenuOverflowFocusTarget): boolean {
        if (target === 'close' && !this.context().open) return false;
        const node = (target === 'toggle' ? this.toggle() : this.close())?.nativeElement;
        if (!node) return false;
        node.focus({ preventScroll: true });
        return node.ownerDocument.activeElement === node;
    }
    activeTarget(): MenuOverflowFocusTarget | undefined {
        for (const target of ['toggle', 'close'] as const) {
            const node = (target === 'toggle' ? this.toggle() : this.close())?.nativeElement;
            if (node && node.ownerDocument.activeElement === node) return target;
        }
        return undefined;
    }
}
