/** Installed-APF QA presentation: no dependency on neutral DOM or private runtime imports. */
import { Component, input } from '@angular/core';
import type {
    FeedbackMessagesPresentation,
    FeedbackMessagesPresentationContext,
    ThemeDefinition,
} from '@alxarafe/ui-runtime';

@Component({
    selector: 'qa-feedback-messages',
    standalone: true,
    template: `<ul [attr.data-scope]="context().scope">
        @for (message of context().messages; track $index) {
            <li [attr.data-source]="message.source ?? null">{{ message.text }}</li>
        }
    </ul>`,
    styles: [
        ':host{display:block;min-width:0}ul{padding-inline-start:1.5rem;overflow-wrap:anywhere}',
    ],
})
export class ExternalFeedbackMessages implements FeedbackMessagesPresentation {
    readonly context = input.required<FeedbackMessagesPresentationContext>();
}

export const FEEDBACK_MESSAGES_THEME: ThemeDefinition = {
    id: 'feedback-messages-external',
    cssClass: 'theme-default',
    components: { feedbackMessages: ExternalFeedbackMessages },
};
