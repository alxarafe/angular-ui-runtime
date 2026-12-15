/** SPDX-License-Identifier: Apache-2.0 */
import { AurActionFace, AurPassiveFace } from '../theme/action-face.js';
import { Component, ElementRef, inject, input, type InputSignal } from '@angular/core';
import type { AurFeedbackMessage } from '../i18n/contracts.js';
import {
    visualScopeStyles,
    visualControlStyles,
    visualActionLayoutStyles,
} from '../theme/visual-styles.js';

/** Snapshot-local logical action identifiers; never document paths or row keys. */
export type FeedbackSummaryActionId = 'first-invalid' | `item-${number}`;
export interface FeedbackSummaryItem {
    readonly id: number;
    readonly source: NonNullable<AurFeedbackMessage['source']>;
    readonly text: string;
    readonly action?: FeedbackSummaryActionId;
}
export interface FeedbackSummaryGroup {
    readonly kind: 'errors' | 'deferred';
    readonly label: string;
    readonly heading: string;
    readonly emptyText: string;
    readonly items: readonly FeedbackSummaryItem[];
}
export interface FeedbackSummaryPresentationContext {
    readonly heading: string;
    readonly errors: FeedbackSummaryGroup;
    readonly deferred: FeedbackSummaryGroup;
    readonly firstInvalid?: { readonly label: string; readonly enabled: boolean };
    readonly busy: boolean;
    /** True means admitted for navigation, never that a reveal succeeded. */
    readonly request: (id: FeedbackSummaryActionId) => boolean;
}
/** The runtime owns the summary region, status announcements and reveal authority. */
export interface FeedbackSummaryPresentation {
    readonly context: InputSignal<FeedbackSummaryPresentationContext>;
    focus(id: FeedbackSummaryActionId): boolean;
    activeAction(): FeedbackSummaryActionId | undefined;
}

@Component({
    selector: 'aur-feedback-summary-presentation',
    host: { class: 'aur-control-group aur-surface-raised aur-feedback-summary' },
    standalone: true,
    imports: [AurActionFace, AurPassiveFace],
    template: `<h2 class="aur-surface-title">
            <ng-container *aurPassiveFace="[['feedbackFace', 'textFace'], 'summary-heading']">
                {{ context().heading }}
            </ng-container>
        </h2>
        @for (group of [context().errors, context().deferred]; track group.kind) {
            <section
                class="aur-surface-inset aur-feedback-group"
                [attr.data-aur-feedback-kind]="group.kind"
                [attr.aria-label]="group.label"
            >
                <h3>
                    <ng-container
                        *aurPassiveFace="[
                            ['feedbackFace', 'textFace'],
                            'summary-' + group.kind + '-heading',
                        ]"
                    >
                        {{ group.heading }}
                    </ng-container>
                </h3>
                @if (group.kind === 'errors') {
                    @if (context().firstInvalid; as first) {
                        <button
                            class="aur-action-context-color"
                            type="button"
                            data-aur-summary-action="first-invalid"
                            [disabled]="!first.enabled"
                            [attr.aria-disabled]="context().busy || !first.enabled"
                            (click)="context().request('first-invalid')"
                        >
                            <ng-container *aurActionFace="['feedback', undefined, 'first-invalid']">
                                {{ first.label }}
                            </ng-container>
                        </button>
                    }
                }
                <ul>
                    @for (item of group.items; track item.id) {
                        <li>
                            @if (item.action; as action) {
                                <button
                                    class="aur-action-context-color"
                                    type="button"
                                    [attr.data-aur-summary-action]="action"
                                    [attr.aria-disabled]="context().busy"
                                    (click)="context().request(action)"
                                >
                                    <ng-container *aurActionFace="['feedback', undefined, action]">
                                        {{ item.text }}
                                    </ng-container>
                                </button>
                            } @else {
                                <span>
                                    <ng-container
                                        *aurPassiveFace="[
                                            ['feedbackFace', 'textFace'],
                                            'summary-' + group.kind + '-message',
                                        ]"
                                    >
                                        {{ item.text }}
                                    </ng-container>
                                </span>
                            }
                        </li>
                    }
                </ul>
                @if (!group.items.length) {
                    <p>
                        @if (group.emptyText) {
                            <ng-container
                                *aurPassiveFace="[
                                    ['feedbackFace', 'textFace'],
                                    'summary-' + group.kind + '-empty',
                                ]"
                            >
                                {{ group.emptyText }}
                            </ng-container>
                        }
                    </p>
                }
            </section>
        }`,
    styles: [
        visualActionLayoutStyles,
        `
            :host {
                display: block;
                min-width: 0;
                padding: var(--aur-space-3, 0.75rem);
                border: var(--aur-border-width, var(--_aur-theme-border-width, 1px)) solid
                    var(--aur-border, currentColor);
                overflow-wrap: anywhere;
            }
            button {
                min-height: var(
                    --aur-control-min-height,
                    var(--_aur-theme-control-min-height, auto)
                );
                color: var(--aur-control-text, inherit);
                background: transparent;
                border: var(--aur-border-width, var(--_aur-theme-border-width, 1px)) solid
                    var(--aur-border, currentColor);
                text-align: start;
                cursor: pointer;
            }
            li {
                margin-block: 0.25rem;
            }
            ul {
                padding-inline-start: 1.5rem;
            }
            button:focus-visible {
                outline: var(--aur-focus-width, var(--_aur-theme-focus-width, 3px)) solid
                    var(--aur-focus-color, currentColor);
                outline-offset: var(--aur-focus-offset, var(--_aur-theme-focus-offset, 2px));
            }
            button[aria-disabled='true'] {
                cursor: wait;
            }
        `,
        visualScopeStyles,
        visualControlStyles,
        `
            button:hover {
                background: var(--aur-hover-surface, var(--_aur-theme-hover-surface, transparent));
            }
            button:active {
                background: var(--aur-active-surface, transparent);
            }
            .aur-feedback-group[data-aur-feedback-kind='errors'] {
                color: var(--aur-error-color, inherit);
            }
            .aur-feedback-group[data-aur-feedback-kind='deferred'] {
                color: var(--aur-info-color, inherit);
            }
        `,
    ],
})
export class AurFeedbackSummaryPresentation implements FeedbackSummaryPresentation {
    readonly context = input.required<FeedbackSummaryPresentationContext>();
    private readonly root = inject<ElementRef<HTMLElement>>(ElementRef);
    private buttons(): HTMLButtonElement[] {
        return [
            ...this.root.nativeElement.querySelectorAll<HTMLButtonElement>(
                'button[data-aur-summary-action]',
            ),
        ];
    }
    focus(id: FeedbackSummaryActionId): boolean {
        const node = this.buttons().find(
            (button) => button.dataset['aurSummaryAction'] === id && !button.disabled,
        );
        if (!node) return false;
        node.focus({ preventScroll: true });
        return node.ownerDocument.activeElement === node;
    }
    activeAction(): FeedbackSummaryActionId | undefined {
        const active = this.root.nativeElement.ownerDocument.activeElement;
        const node = this.buttons().find((button) => button === active && !button.disabled);
        return node?.dataset['aurSummaryAction'] as FeedbackSummaryActionId | undefined;
    }
}
