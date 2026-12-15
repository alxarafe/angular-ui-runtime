/** Installed APF probe: unregistered feedback uses public roles and explicit semantic metadata. */
import { Component, inject } from '@angular/core';
import {
    AurFeedbackMessagesPresentation,
    AurFeedbackSummaryPresentation,
    ThemeScope,
    ThemeService,
    type FeedbackMessagesPresentationContext,
    type FeedbackSummaryPresentationContext,
} from '@alxarafe/aur';

const summary: FeedbackSummaryPresentationContext = {
    heading: 'Validation',
    errors: {
        kind: 'errors',
        label: 'Errors',
        heading: 'Errors',
        emptyText: 'No errors',
        items: [{ id: 1, source: 'local', text: 'Invalid value' }],
    },
    deferred: {
        kind: 'deferred',
        label: 'Deferred checks',
        heading: 'Deferred checks',
        emptyText: 'No deferred checks',
        items: [{ id: 2, source: 'deferred', text: 'Pending server check' }],
    },
    busy: false,
    request: () => false,
};
const loading: FeedbackMessagesPresentationContext = {
    scope: 'list-loading',
    messages: [{ text: 'Loading rows.' }],
};
const selection: FeedbackMessagesPresentationContext = {
    scope: 'list-selection',
    messages: [{ text: 'One row selected.' }],
};

@Component({
    selector: 'qa-future-feedback',
    template: `
        <section class="aur-control-group aur-surface-raised aur-feedback-summary">
            <h2 class="aur-surface-title">{{ summary.heading }}</h2>
            @for (group of [summary.deferred, summary.errors]; track group.kind) {
                <section
                    class="aur-surface-inset aur-feedback-group"
                    [attr.data-aur-feedback-kind]="group.kind"
                    [attr.aria-label]="group.label"
                >
                    <h3>{{ group.heading }}</h3>
                    <ul>
                        @for (item of group.items; track item.id) {
                            <li>
                                <span>{{ item.text }}</span>
                            </li>
                        }
                    </ul>
                </section>
            }
        </section>
        <div role="status">
            <div
                class="aur-control-group aur-feedback-messages"
                data-aur-feedback-scope="list-loading"
            >
                <p class="aur-surface-inset">Loading rows.</p>
            </div>
        </div>
        <div role="status">
            <div
                class="aur-control-group aur-feedback-messages"
                data-aur-feedback-scope="list-selection"
            >
                <p class="aur-surface-inset">One row selected.</p>
            </div>
        </div>
    `,
})
class QaFutureFeedback {
    readonly summary = summary;
}

@Component({
    selector: 'qa-testbed',
    imports: [
        ThemeScope,
        AurFeedbackMessagesPresentation,
        AurFeedbackSummaryPresentation,
        QaFutureFeedback,
    ],
    template: `<aur-theme-scope [attr.data-theme]="theme.current().id">
        @for (id of themes; track id) {
            <button type="button" (click)="theme.activate(id)">{{ id }}</button>
        }
        <section data-testid="common-feedback">
            <div data-testid="ordinary-feedback">
                <aur-feedback-summary-presentation [context]="summary" />
                <div role="status">
                    <aur-feedback-messages-presentation [context]="selection" />
                </div>
                <div role="status">
                    <aur-feedback-messages-presentation [context]="loading" />
                </div>
            </div>
            <qa-future-feedback data-testid="future-feedback" />
        </section>
        <p data-testid="unowned-message">Application-owned text</p>
    </aur-theme-scope>`,
})
export class CommonFeedbackTestbed {
    readonly theme = inject(ThemeService);
    readonly themes = ['default', 'alternative', 'cyberpunk', 'vintage', 'high-contrast'];
    readonly summary = summary;
    readonly loading = loading;
    readonly selection = selection;
}
