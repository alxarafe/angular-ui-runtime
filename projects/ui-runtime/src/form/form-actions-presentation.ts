/** SPDX-License-Identifier: Apache-2.0 */
import { AurActionFace } from '../theme/action-face.js';
import { forwardRef, Component, ElementRef, inject, input, type InputSignal } from '@angular/core';
import type { ContextAction } from './form-definition.js';
import { AurIcon } from '../theme/aur-icon.js';
import { AurActionHint } from '../theme/action-hint.js';
import { ThemeRegistry } from '../theme/theme-runtime.js';
import {
    visualScopeStyles,
    visualControlStyles,
    visualActionLayoutStyles,
} from '../theme/visual-styles.js';

/** Effective, ordered action group. Capture request at the originating interaction. */
export interface FormActionsPresentationContext {
    readonly id: string;
    readonly label: string;
    readonly actions: readonly ContextAction[];
    /** True means admitted and forwarded, never executed or saved by AUR. */
    readonly request: (id: string) => boolean;
}
export interface FormActionsPresentation {
    readonly context: InputSignal<FormActionsPresentationContext>;
    focus(id: string): boolean;
    activeAction(): string | undefined;
}

@Component({
    selector: 'aur-form-actions-presentation',
    host: { class: 'aur-control-group' },
    standalone: true,
    imports: [AurActionFace, forwardRef(() => AurIcon), AurActionHint],
    template: `<div role="group" [attr.aria-label]="context().label">
        @for (action of context().actions; track action.id) {
            <button
                class="aur-action-button"
                type="button"
                [attr.data-aur-form-action]="action.id"
                [aurActionHint]="action.label"
                [disabled]="!action.enabled"
                (click)="context().request(action.id)"
            >
                <ng-container *aurActionFace="['form', context().id, action.id]">
                    @if (hasIcons && action.icon; as icon) {
                        <aur-icon [name]="icon" />
                    }
                    {{ action.label }}
                </ng-container>
            </button>
        }
    </div>`,
    styles: [
        visualActionLayoutStyles,
        ':host{display:block;min-width:0}[role=group]{display:flex;flex-wrap:wrap;gap:var(--aur-action-gap,.5rem);margin-block:.5rem}button{display:inline-flex;align-items:center;gap:.4rem;margin:0;cursor:pointer}',
        visualScopeStyles,
        visualControlStyles,
    ],
})
export class AurFormActionsPresentation implements FormActionsPresentation {
    protected readonly hasIcons =
        inject(ThemeRegistry, { optional: true })?.hasDefaultIcons ?? false;
    readonly context = input.required<FormActionsPresentationContext>();
    private readonly root = inject<ElementRef<HTMLElement>>(ElementRef);
    focus(id: string): boolean {
        const node = [
            ...this.root.nativeElement.querySelectorAll<HTMLButtonElement>(
                'button[data-aur-form-action]',
            ),
        ].find((button) => button.dataset['aurFormAction'] === id && !button.disabled);
        if (!node) return false;
        node.focus({ preventScroll: true });
        return node.ownerDocument.activeElement === node;
    }
    activeAction(): string | undefined {
        const node = this.root.nativeElement.ownerDocument.activeElement as HTMLElement | null;
        return node && this.root.nativeElement.contains(node)
            ? node.dataset['aurFormAction']
            : undefined;
    }
}
