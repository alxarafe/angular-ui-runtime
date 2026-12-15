/** SPDX-License-Identifier: Apache-2.0 */
import { Component, computed, input, type InputSignal } from '@angular/core';
import { AurPassiveFace } from '../theme/action-face.js';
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
    host: {
        class: 'aur-control-group aur-feedback-messages',
        '[attr.data-aur-feedback-scope]': 'context().scope',
    },
    standalone: true,
    imports: [AurPassiveFace],
    // Keep interpolation adjacent to its container boundaries: an added leading
    // space changes inline decoration spacing (e.g. the classic loading icon).
    template: `@if (context().scope === 'field') {
            @for (message of context().messages; track $index) {
                <p [class.aur-surface-inset]="!!message.text">
                    @if (message.text) {
                        <!-- prettier-ignore -->
                        <ng-container *aurPassiveFace="[['feedbackFace', 'textFace'], context().scope]">{{ message.text }}</ng-container>
                    }
                </p>
            }
        } @else if (
            (context().scope !== 'row' && context().scope !== 'collection') || joinedText()
        ) {
            <p [class.aur-surface-inset]="!!joinedText()">
                @if (joinedText()) {
                    <!-- prettier-ignore -->
                    <ng-container *aurPassiveFace="[['feedbackFace', 'textFace'], context().scope]">{{ joinedText() }}</ng-container>
                }
            </p>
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
