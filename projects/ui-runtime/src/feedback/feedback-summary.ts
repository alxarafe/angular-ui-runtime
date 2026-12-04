import { visualScopeStyles, visualControlStyles } from '../theme/visual-styles.js';
import { AurI18n, AUR_EN_CATALOG } from '../i18n/i18n.js';
/** SPDX-License-Identifier: Apache-2.0 */
import { Component, DestroyRef, ElementRef, computed, inject, input, signal } from '@angular/core';
import type { EditorFeedback } from '../editor/document-bindings.js';
import type { ValuePath } from '../form/form-definition.js';
import { formPathKey } from '../form/value-path.js';

/** True means focus was actually placed, not merely that a path was recognized. */
export type FeedbackReveal = (path: ValuePath) => boolean | Promise<boolean>;

/** Presentation and explicit focus interaction only; never edits or validates a document. */
@Component({
    selector: 'aur-feedback-summary',
    host: {
        role: 'region',
        tabindex: '-1',
        '[attr.aria-label]': 'heading()',
        '[attr.aria-busy]': 'busy()',
    },
    template: `<h2>{{ heading() }}</h2>
        <section [attr.aria-label]="i18n.translate({ id: 'aur.feedback.errors' })">
            <h3>
                {{ i18n.translate({ id: 'aur.feedback.errorsCount', count: errors().length }) }}
            </h3>
            @if (reveal() && errors().length) {
                <button
                    type="button"
                    [disabled]="!hasErrorPath()"
                    [attr.aria-disabled]="busy() || !hasErrorPath()"
                    (click)="focusFirstInvalid()"
                >
                    {{ i18n.translate({ id: 'aur.feedback.focusFirst' }) }}
                </button>
            }
            <ul>
                @for (item of errors(); track $index) {
                    <li>
                        @if (reveal() && item.path.length) {
                            <button
                                type="button"
                                [attr.aria-disabled]="busy()"
                                (click)="focusFeedback(item)"
                            >
                                {{ text(item) }}
                            </button>
                        } @else {
                            <span>{{ text(item) }}</span>
                        }
                    </li>
                }
            </ul>
            @if (!errors().length) {
                <p>{{ i18n.translate({ id: 'aur.feedback.noErrors' }) }}</p>
            }
        </section>
        <section [attr.aria-label]="i18n.translate({ id: 'aur.feedback.deferred' })">
            <h3>
                {{ i18n.translate({ id: 'aur.feedback.deferredCount', count: deferred().length }) }}
            </h3>
            <ul>
                @for (item of deferred(); track $index) {
                    <li>
                        @if (reveal() && item.path.length) {
                            <button
                                type="button"
                                [attr.aria-disabled]="busy()"
                                (click)="focusFeedback(item)"
                            >
                                {{ text(item) }}
                            </button>
                        } @else {
                            <span>{{ text(item) }}</span>
                        }
                    </li>
                }
            </ul>
            @if (!deferred().length) {
                <p>{{ i18n.translate({ id: 'aur.feedback.noDeferred' }) }}</p>
            }
        </section>
        <p role="status" aria-atomic="true">{{ status() }}</p>`,
    styles: [
        `
            :host {
                display: block;
                min-width: 0;
                padding: var(--aur-space-3, 0.75rem);
                border: var(--aur-border-width, 1px) solid var(--aur-border, currentColor);
                overflow-wrap: anywhere;
            }
            button {
                min-height: var(--aur-control-min-height, auto);
                font: inherit;
                color: var(--aur-control-text, inherit);
                background: transparent;
                border: var(--aur-border-width, 1px) solid var(--aur-border, currentColor);
                max-width: 100%;
                white-space: normal;
                text-align: start;
                padding: var(--aur-control-padding, 0.5rem);
                cursor: pointer;
            }
            li {
                margin-block: 0.25rem;
            }
            ul {
                padding-inline-start: 1.5rem;
            }
            :host:focus-visible,
            button:focus-visible {
                outline: var(--aur-focus-width, 3px) solid var(--aur-focus-color, currentColor);
                outline-offset: var(--aur-focus-offset, 2px);
            }
            button[aria-disabled='true'] {
                cursor: wait;
            }
        `,
        visualScopeStyles,
        visualControlStyles,
        `
            button:hover {
                background: var(--aur-hover-surface, transparent);
            }
            button:active {
                background: var(--aur-active-surface, transparent);
            }
            section:first-of-type {
                color: var(--aur-error-color, inherit);
            }
            section:nth-of-type(2) {
                color: var(--aur-info-color, inherit);
            }
        `,
    ],
})
export class FeedbackSummary {
    protected readonly i18n = inject(AurI18n);
    readonly feedback = input.required<readonly EditorFeedback[]>();
    private readonly labelProvided = signal(false);
    readonly label = input(AUR_EN_CATALOG.messages['feedback.label'] as string, {
        transform: (label: string) => {
            this.labelProvided.set(true);
            return label;
        },
    });
    protected readonly heading = computed(() =>
        this.labelProvided() ? this.label() : this.i18n.translate({ id: 'aur.feedback.label' }),
    );
    /** Optional application labels; raw property names/row keys are never inferred for display. */
    readonly labelPath = input<(path: ValuePath) => string>((path) =>
        path.length ? '' : this.i18n.translate({ id: 'aur.feedback.document' }),
    );
    readonly reveal = input<FeedbackReveal>();
    protected readonly errors = computed(() =>
        this.feedback().filter((item) => item.source !== 'deferred'),
    );
    protected readonly deferred = computed(() =>
        this.feedback().filter((item) => item.source === 'deferred'),
    );
    protected readonly hasErrorPath = computed(() =>
        this.errors().some((item) => item.path.length),
    );
    protected readonly busy = signal(false);
    private readonly result = signal<
        | {
              feedback: readonly EditorFeedback[];
              message: 'feedback.noTarget' | 'feedback.revealFailed';
          }
        | undefined
    >(undefined);
    protected readonly status = computed(() => {
        const result = this.result();
        return result?.feedback === this.feedback()
            ? this.i18n.translate({ id: 'aur.' + result.message })
            : '';
    });
    private readonly root = inject<ElementRef<HTMLElement>>(ElementRef);
    private readonly owner = inject(DestroyRef);
    protected text(item: EditorFeedback): string {
        const label = this.labelPath()(item.path);
        return this.i18n.translate({
            id: label ? 'aur.feedback.labeledItem' : 'aur.feedback.item',
            parameters: {
                source: this.i18n.translate({ id: 'aur.feedback.source.' + item.source }),
                label,
                message: item.messageDescriptor
                    ? this.i18n.translate(item.messageDescriptor)
                    : item.message,
            },
        });
    }
    /** Explicit return target for application correction flows; never called on input refresh. */
    focus(): boolean {
        if (this.owner.destroyed) return false;
        const root = this.root.nativeElement;
        root.focus();
        return root.ownerDocument.activeElement === root;
    }
    focusFeedback(item: EditorFeedback): Promise<boolean> {
        return this.navigate([item]);
    }
    focusFirstInvalid(): Promise<boolean> {
        return this.navigate(this.errors());
    }
    private async navigate(items: readonly EditorFeedback[]): Promise<boolean> {
        const reveal = this.reveal();
        if (this.busy() || !reveal || this.owner.destroyed) return false;
        const feedback = this.feedback();
        const document = this.root.nativeElement.ownerDocument;
        const origin = document.activeElement;
        const seen = new Set<string>();
        this.busy.set(true);
        this.result.set(undefined);
        try {
            for (const item of items) {
                if (!item.path.length || !feedback.includes(item)) continue;
                const key = formPathKey(item.path);
                if (seen.has(key)) continue;
                seen.add(key);
                if (
                    this.owner.destroyed ||
                    this.feedback() !== feedback ||
                    this.reveal() !== reveal ||
                    (document.activeElement !== origin && document.activeElement !== document.body)
                )
                    return false;
                const focused = await reveal(item.path);
                if (
                    this.owner.destroyed ||
                    this.feedback() !== feedback ||
                    this.reveal() !== reveal
                )
                    return false;
                if (focused) return true;
                if (document.activeElement !== origin && document.activeElement !== document.body)
                    return false;
            }
            if (!this.owner.destroyed) this.result.set({ feedback, message: 'feedback.noTarget' });
            return false;
        } catch {
            if (!this.owner.destroyed)
                this.result.set({ feedback, message: 'feedback.revealFailed' });
            return false;
        } finally {
            if (!this.owner.destroyed) this.busy.set(false);
        }
    }
}
