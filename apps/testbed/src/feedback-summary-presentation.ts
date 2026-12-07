/** Installed-APF QA representation. No access to runtime internals or document paths. */
import { Component, ElementRef, inject, input } from '@angular/core';
import type {
    FeedbackSummaryActionId,
    FeedbackSummaryPresentation,
    FeedbackSummaryPresentationContext,
    ThemeDefinition,
} from '@alxarafe/ui-runtime';

let captured: (() => boolean) | undefined;
export const replaySummaryRequest = () => captured?.() ?? false;
export const clearSummaryRequest = () => {
    captured = undefined;
};

@Component({
    standalone: true,
    template: `<article data-qa-summary>
        <h2>{{ context().heading }}</h2>
        @for (group of [context().errors, context().deferred]; track group.kind) {
            <div role="region" [attr.aria-label]="group.label">
                <h3>{{ group.heading }}</h3>
                @if (group.kind === 'errors') {
                    @if (context().firstInvalid; as first) {
                        <button
                            type="button"
                            data-qa-summary-action="first-invalid"
                            [disabled]="!first.enabled"
                            [attr.aria-disabled]="context().busy || !first.enabled"
                            (click)="context().request('first-invalid')"
                        >
                            {{ first.label }}
                        </button>
                    }
                }
                <ol>
                    @for (item of group.items; track item.id) {
                        <li>
                            @if (item.action; as action) {
                                <button
                                    type="button"
                                    [attr.data-qa-summary-action]="action"
                                    [attr.aria-disabled]="context().busy"
                                    (click)="context().request(action)"
                                >
                                    {{ item.text }}
                                </button>
                            } @else {
                                <span>{{ item.text }}</span>
                            }
                        </li>
                    }
                </ol>
                @if (!group.items.length) {
                    <p>{{ group.emptyText }}</p>
                }
            </div>
        }
        <button type="button" (click)="capture()">Capture summary request</button>
    </article>`,
    styles: [
        ':host{display:block;min-width:0}article{display:grid;gap:.5rem;border:2px solid currentColor;padding:.5rem;overflow-wrap:anywhere}button{font:inherit;max-width:100%;white-space:normal}:focus-visible{outline:3px solid currentColor}',
    ],
})
export class ExternalFeedbackSummary implements FeedbackSummaryPresentation {
    readonly context = input.required<FeedbackSummaryPresentationContext>();
    private readonly root = inject<ElementRef<HTMLElement>>(ElementRef);
    private buttons(): HTMLButtonElement[] {
        return [
            ...this.root.nativeElement.querySelectorAll<HTMLButtonElement>(
                'button[data-qa-summary-action]',
            ),
        ];
    }
    focus(id: FeedbackSummaryActionId): boolean {
        const node = this.buttons().find(
            (button) => button.dataset['qaSummaryAction'] === id && !button.disabled,
        );
        if (!node) return false;
        node.focus({ preventScroll: true });
        return node.ownerDocument.activeElement === node;
    }
    activeAction(): FeedbackSummaryActionId | undefined {
        const node = this.buttons().find(
            (button) => button === button.ownerDocument.activeElement && !button.disabled,
        );
        return node?.dataset['qaSummaryAction'] as FeedbackSummaryActionId | undefined;
    }
    capture(): void {
        const context = this.context();
        const id = context.errors.items.find((item) => item.action)?.action;
        captured = id === undefined ? undefined : () => context.request(id);
    }
}
export const FEEDBACK_SUMMARY_THEME: ThemeDefinition = {
    id: 'feedback-summary-external',
    cssClass: 'theme-default',
    overrides: {},
    components: { feedbackSummary: ExternalFeedbackSummary },
};
