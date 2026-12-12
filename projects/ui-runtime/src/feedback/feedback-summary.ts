import { visualScopeStyles, visualControlStyles } from '../theme/visual-styles.js';
import { AurI18n, AUR_EN_CATALOG } from '../i18n/i18n.js';
/** SPDX-License-Identifier: Apache-2.0 */
import {
    Component,
    DestroyRef,
    ElementRef,
    computed,
    inject,
    input,
    signal,
    viewChild,
} from '@angular/core';
import type { EditorFeedback } from '../editor/document-bindings.js';
import type { ValuePath } from '../form/form-definition.js';
import { formPathKey } from '../form/value-path.js';
import { FeedbackSummaryOutlet } from './feedback-summary-outlet.js';
import { FeedbackMessagesOutlet } from './feedback-messages-outlet.js';
import { projectOperationalFeedback } from './feedback-messages-projection.js';
import type { FeedbackSummaryState, FeedbackSummaryTarget } from './feedback-summary-gate.js';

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
    imports: [FeedbackSummaryOutlet, FeedbackMessagesOutlet],
    template: `<aur-feedback-summary-outlet
            [source]="presentationState"
            (requested)="request($event)"
        />
        <div role="status" aria-atomic="true">
            <aur-feedback-messages-outlet [context]="statusFeedback()" />
        </div>`,
    styles: [
        `
            :host {
                display: block;
                min-width: 0;
                overflow-wrap: anywhere;
            }
            :host:focus-visible {
                outline: var(--aur-focus-width, var(--_aur-theme-focus-width, 3px)) solid
                    var(--aur-focus-color, currentColor);
                outline-offset: var(--aur-focus-offset, var(--_aur-theme-focus-offset, 2px));
            }
        `,
        visualScopeStyles,
        visualControlStyles,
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
    private readonly presentation = viewChild(FeedbackSummaryOutlet);
    protected readonly presentationState = (): FeedbackSummaryState => ({
        feedback: this.feedback(),
        reveal: this.reveal(),
        busy: this.busy(),
        heading: this.heading(),
        errors: {
            label: this.i18n.translate({ id: 'aur.feedback.errors' }),
            heading: this.i18n.translate({
                id: 'aur.feedback.errorsCount',
                count: this.errors().length,
            }),
            emptyText: this.i18n.translate({ id: 'aur.feedback.noErrors' }),
        },
        deferred: {
            label: this.i18n.translate({ id: 'aur.feedback.deferred' }),
            heading: this.i18n.translate({
                id: 'aur.feedback.deferredCount',
                count: this.deferred().length,
            }),
            emptyText: this.i18n.translate({ id: 'aur.feedback.noDeferred' }),
        },
        firstInvalidLabel: this.i18n.translate({ id: 'aur.feedback.focusFirst' }),
        text: (item) => this.text(item),
    });
    protected request(target: FeedbackSummaryTarget): void {
        void (target === 'first-invalid' ? this.focusFirstInvalid() : this.focusFeedback(target));
    }
    private setBusy(busy: boolean): void {
        this.busy.set(busy);
        // Observe both transitions even if navigation settles between Angular renders.
        this.presentation()?.refreshAdmission();
    }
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
    protected readonly statusFeedback = computed(() =>
        projectOperationalFeedback('summary-status', this.status()),
    );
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
        this.setBusy(true);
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
            if (!this.owner.destroyed) this.setBusy(false);
        }
    }
}
