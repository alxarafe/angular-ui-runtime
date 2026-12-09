/** SPDX-License-Identifier: Apache-2.0 */
import { Component, ElementRef, inject, input, type InputSignal } from '@angular/core';
import type { EditorBindingIdentity } from './editor-identity.js';
import type { EditorAccess } from './editor-presentation.js';
import { visualScopeStyles, visualControlStyles } from '../theme/visual-styles.js';

/** Display classification supplied by the functional host, not a new value type. */
export type PresenceState = 'absent' | 'null' | 'draft' | 'present' | 'unknown';
export type PresenceAction = 'unset' | 'set-null' | 'empty-text';
export interface PresenceActionPresentation {
    readonly id: PresenceAction;
    readonly label: string;
    readonly accessibleLabel: string;
    readonly disabled: boolean;
}
export interface PresencePresentationContext {
    readonly binding: EditorBindingIdentity;
    readonly access: EditorAccess;
    readonly state: PresenceState;
    readonly stateLabel: string;
    /** Compact user-facing projection: at most one explicitly mapped clear action. */
    readonly compact?: boolean;
    readonly actions: readonly PresenceActionPresentation[];
    /** Capture at the originating interaction. True means admitted, not valid or saved. */
    readonly request: (action: PresenceAction) => boolean;
}
export interface PresencePresentation {
    readonly context: InputSignal<PresencePresentationContext>;
    focus(action: PresenceAction): boolean;
    reconcile(): void;
    activeAction?(): PresenceAction | undefined;
}

/** Neutral display-only representation; functional hosts own presence semantics. */
@Component({
    selector: 'aur-presence-presentation',
    standalone: true,
    template: `@if (context().compact) {
            @for (action of context().actions; track action.id) {
                <button
                    class="clear-action"
                    type="button"
                    [attr.data-aur-presence-action]="action.id"
                    [disabled]="
                        action.disabled || context().access.disabled || context().access.readOnly
                    "
                    [attr.aria-label]="action.accessibleLabel"
                    [attr.aria-describedby]="context().access.describedBy.join(' ') || null"
                    [attr.title]="action.label"
                    (click)="context().request(action.id)"
                >
                    <span aria-hidden="true">×</span>
                </button>
            }
        } @else {
            <details data-aur-presence-options>
                <summary
                    [attr.aria-label]="context().access.label + ': ' + context().stateLabel"
                    [attr.aria-describedby]="context().access.describedBy.join(' ') || null"
                >
                    {{ context().stateLabel }}
                </summary>
                <div class="actions">
                    @for (action of context().actions; track action.id) {
                        <button
                            type="button"
                            [attr.data-aur-presence-action]="action.id"
                            [disabled]="
                                action.disabled ||
                                context().access.disabled ||
                                context().access.readOnly
                            "
                            [attr.aria-label]="action.accessibleLabel"
                            [attr.aria-describedby]="context().access.describedBy.join(' ') || null"
                            (click)="context().request(action.id)"
                        >
                            {{ action.label }}
                        </button>
                    }
                </div>
            </details>
        }`,
    styles: [
        `
            :host {
                display: contents;
            }
            details {
                display: inline-block;
                vertical-align: middle;
                max-width: 100%;
                font-size: var(--aur-secondary-size, 0.8em);
            }
            details[open] {
                display: block;
            }
            summary {
                cursor: pointer;
                width: fit-content;
                max-width: 100%;
                padding: 0.2rem 0.35rem;
            }
            .actions {
                display: flex;
                flex-wrap: wrap;
                gap: 0.25rem;
                padding: 0.25rem 0;
            }
            button[data-aur-presence-action] {
                font: inherit;
                max-width: 100%;
                box-sizing: border-box;
                min-height: var(--aur-control-min-height, 1.75rem);
                padding: var(--aur-control-padding, 0.25rem 0.4rem);
            }
            button.clear-action {
                min-width: var(--aur-control-min-height, 2.25rem);
                padding: 0.25rem;
                font-size: 1.15em;
                line-height: 1;
            }
        `,
        visualScopeStyles,
        visualControlStyles,
    ],
})
export class AurPresencePresentation implements PresencePresentation {
    readonly context = input.required<PresencePresentationContext>();
    private readonly root = inject<ElementRef<HTMLElement>>(ElementRef);
    focus(action: PresenceAction): boolean {
        const node = [
            ...this.root.nativeElement.querySelectorAll<HTMLButtonElement>(
                'button[data-aur-presence-action]',
            ),
        ].find((button) => button.dataset['aurPresenceAction'] === action && !button.disabled);
        if (!node) return false;
        // Reopening the disclosure is a presentation operation, never an edit.
        const disclosure = node.closest('details');
        if (disclosure) disclosure.open = true;
        node.focus({ preventScroll: true });
        return node.ownerDocument.activeElement === node;
    }
    activeAction(): PresenceAction | undefined {
        const node = this.root.nativeElement.ownerDocument.activeElement as HTMLElement | null;
        return node && this.root.nativeElement.contains(node)
            ? this.context().actions.find(
                  (action) => action.id === node.dataset['aurPresenceAction'],
              )?.id
            : undefined;
    }
    reconcile(): void {
        // Native buttons carry no local selection or draft to restore.
    }
}
