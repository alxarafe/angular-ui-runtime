/** SPDX-License-Identifier: Apache-2.0 */
import { Component, ElementRef, input, viewChild, type InputSignal } from '@angular/core';
import { AurActionFace } from '../theme/action-face.js';
import { visualScopeStyles, visualControlStyles } from '../theme/visual-styles.js';

export type MenuOverflowFocusTarget = 'toggle' | 'close';
export interface MenuOverflowPresentationContext {
    readonly open: boolean;
    readonly count: number;
    readonly label: string;
    readonly closeLabel: string;
    /** Explicit desired state; capture the callback at the originating interaction. */
    readonly request: (open: boolean) => boolean;
}
export interface MenuOverflowPresentation {
    readonly context: InputSignal<MenuOverflowPresentationContext>;
    focus(target: MenuOverflowFocusTarget): boolean;
    activeTarget(): MenuOverflowFocusTarget | undefined;
}

/** Neutral frame; the shell owns the projected menu nodes and their state. */
@Component({
    selector: 'aur-menu-overflow-presentation',
    imports: [AurActionFace],
    host: { class: 'aur-control-group' },
    standalone: true,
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
        ':host{display:block;min-width:0;max-width:100%}button{font:inherit;min-height:var(--aur-control-min-height,var(--_aur-theme-control-min-height,2.75rem));max-width:100%;white-space:normal;padding:var(--aur-control-padding,.5rem)}[hidden]{display:none!important}section{min-width:0;max-width:100%}',
        visualScopeStyles,
        visualControlStyles,
    ],
})
export class AurMenuOverflowPresentation implements MenuOverflowPresentation {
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
