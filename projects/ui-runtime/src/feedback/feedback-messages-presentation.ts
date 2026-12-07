/** SPDX-License-Identifier: Apache-2.0 */
import { Component, computed, input, type InputSignal } from '@angular/core';
import type { AurFeedbackMessage } from '../i18n/contracts.js';

export type FeedbackMessagesScope =
    | 'field'
    | 'row'
    | 'collection'
    | 'list-selection'
    | 'list-loading'
    | 'control-fallback'
    | 'summary-status';

export interface FeedbackMessagePresentationItem {
    /** Complete localized display text, including the source caption when supplied. */
    readonly text: string;
    /** Semantic origin, not an inferred severity. Legacy strings have no origin. */
    readonly source?: AurFeedbackMessage['source'];
}

/** Host-owned, immutable display projection. No document paths or editing state. */
export interface FeedbackMessagesPresentationContext {
    readonly scope: FeedbackMessagesScope;
    readonly messages: readonly FeedbackMessagePresentationItem[];
}

/** Passive, non-projecting presentation. The host owns accessible references and announcements. */
export interface FeedbackMessagesPresentation {
    readonly context: InputSignal<FeedbackMessagesPresentationContext>;
}

@Component({
    selector: 'aur-feedback-messages-presentation',
    standalone: true,
    template: `@if (context().scope === 'field') {
            @for (message of context().messages; track $index) {
                <p>{{ message.text }}</p>
            }
        } @else if (context().scope === 'row' || context().scope === 'collection') {
            @if (joinedText()) {
                <p>{{ joinedText() }}</p>
            }
        } @else {
            <p>{{ joinedText() }}</p>
        }`,
    styles: [':host{display:contents}'],
})
export class AurFeedbackMessagesPresentation implements FeedbackMessagesPresentation {
    readonly context = input.required<FeedbackMessagesPresentationContext>();
    protected readonly joinedText = computed(() =>
        this.context()
            .messages.map((message) => message.text)
            .join(' '),
    );
}
