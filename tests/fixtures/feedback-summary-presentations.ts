/** SPDX-License-Identifier: Apache-2.0 */
import { Component, input, output } from '@angular/core';
import type {
    FeedbackSummaryActionId,
    FeedbackSummaryPresentation,
    FeedbackSummaryPresentationContext,
} from '../../projects/ui-runtime/src/public-api.js';

@Component({ standalone: true, template: '' })
export class SummaryProbe implements FeedbackSummaryPresentation {
    readonly context = input.required<FeedbackSummaryPresentationContext>();
    focus(_id: FeedbackSummaryActionId): boolean {
        return false;
    }
    activeAction(): FeedbackSummaryActionId | undefined {
        return undefined;
    }
}
@Component({ standalone: true, template: '<ng-content />' })
export class ProjectingSummaryProbe extends SummaryProbe {}
@Component({ standalone: true, template: '' })
export class OutputSummaryProbe extends SummaryProbe {
    readonly requested = output<void>();
}
@Component({ standalone: true, template: '' })
export class NoFocusSummaryProbe {
    readonly context = input.required<FeedbackSummaryPresentationContext>();
}
