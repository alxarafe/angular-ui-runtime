/** SPDX-License-Identifier: Apache-2.0 */
import { Component, input, output } from '@angular/core';
import type {
    FeedbackMessagesPresentation,
    FeedbackMessagesPresentationContext,
} from '../../projects/ui-runtime/src/public-api.js';

@Component({ selector: 'aur-test-feedback-messages', standalone: true, template: '' })
export class FeedbackMessagesProbe implements FeedbackMessagesPresentation {
    readonly context = input.required<FeedbackMessagesPresentationContext>();
}

@Component({
    selector: 'aur-test-projecting-feedback-messages',
    standalone: true,
    template: '<ng-content />',
})
export class ProjectingFeedbackMessagesProbe extends FeedbackMessagesProbe {}

@Component({ selector: 'aur-test-active-feedback-messages', standalone: true, template: '' })
export class ActiveFeedbackMessagesProbe extends FeedbackMessagesProbe {
    readonly requested = output<void>();
}

@Component({ selector: 'aur-test-aliased-feedback-messages', standalone: true, template: '' })
export class AliasedFeedbackMessagesProbe {
    readonly context = input.required<FeedbackMessagesPresentationContext>({
        alias: 'wrongContext',
    });
}
