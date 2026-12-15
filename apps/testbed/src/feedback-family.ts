/** Installed APF probe for independent passive text, feedback and action regions. */
import { Component, computed, inject, signal } from '@angular/core';
import {
    AurFeedbackMessagesPresentation,
    AurFeedbackSummaryPresentation,
    AurFormTextPresentation,
    AurPassiveFace,
    AurPresencePresentation,
    createEditorBindingIdentity,
    providePresentationFamilies,
    ThemeScope,
    ThemeService,
    type FeedbackMessagesPresentationContext,
    type FeedbackMessagesScope,
    type FeedbackSummaryPresentationContext,
    type PresencePresentationContext,
    type ThemeDefinition,
} from '@alxarafe/aur';

@Component({
    selector: 'qa-text-face',
    template: '<ng-content />',
    styles: [':host{display:inline;text-decoration:underline}'],
})
class TextFace {}
@Component({
    selector: 'qa-feedback-face',
    template: '<ng-content />',
    styles: [':host{display:inline;text-decoration:underline dotted}'],
})
class FeedbackFace {}
@Component({
    selector: 'qa-loading-face',
    template: '<ng-content />',
    styles: [':host{display:inline;text-decoration:underline dashed}'],
})
class LoadingFace {}
@Component({
    selector: 'qa-exact-feedback-face',
    template: '<ng-content />',
    styles: [':host{display:inline;text-decoration:underline double}'],
})
class ExactFace {}

export const TEXT_FAMILY_THEME: ThemeDefinition = {
    id: 'text-family',
    cssClass: 'theme-default',
    presentationFamilies: { textFace: { common: TextFace } },
};

export const FEEDBACK_FAMILY_THEME: ThemeDefinition = {
    id: 'feedback-family',
    cssClass: 'theme-default',
    presentationFamilies: {
        textFace: { common: TextFace },
        feedbackFace: {
            common: FeedbackFace,
            types: { 'list-loading': LoadingFace },
            instances: { 'presence-demo': ExactFace },
        },
        actionFace: { common: TextFace },
    },
};

@Component({
    selector: 'qa-local-feedback',
    imports: [AurFeedbackMessagesPresentation, AurFormTextPresentation],
    providers: [providePresentationFamilies({ feedbackFace: { common: ExactFace } })],
    template: `<div role="status" data-testid="local-status">
            <aur-feedback-messages-presentation
                [context]="{ scope: 'list-loading', messages: [{ text: 'Local loading' }] }"
            />
        </div>
        <aur-form-text-presentation
            data-testid="local-help"
            [context]="{ scope: 'field-help', text: 'Local help' }"
        />`,
})
class LocalFeedback {}

@Component({
    selector: 'qa-testbed',
    imports: [
        ThemeScope,
        AurFeedbackMessagesPresentation,
        AurFeedbackSummaryPresentation,
        AurFormTextPresentation,
        AurPresencePresentation,
        AurPassiveFace,
        LocalFeedback,
    ],
    template: `<aur-theme-scope [attr.data-theme]="theme.current().id">
        <button type="button" data-testid="default-theme" (click)="theme.activate('default')">
            Default
        </button>
        <button type="button" data-testid="text-theme" (click)="theme.activate('text-family')">
            Text family
        </button>
        <button
            type="button"
            data-testid="feedback-theme"
            (click)="theme.activate('feedback-family')"
        >
            Feedback family
        </button>
        <button type="button" data-testid="update-message" (click)="updated.set(true)">
            Update message
        </button>
        <section data-testid="feedback-family">
            <input
                aria-label="Retained editor"
                aria-describedby="field-notice"
                value="Exact draft"
            />
            @for (message of messages(); track message.scope) {
                <div
                    role="status"
                    [attr.id]="message.scope === 'field' ? 'field-notice' : null"
                    [attr.data-testid]="message.scope"
                >
                    <aur-feedback-messages-presentation [context]="message" />
                </div>
            }
            <div role="status" data-testid="empty-message">
                <aur-feedback-messages-presentation
                    [context]="{ scope: 'list-loading', messages: [] }"
                />
            </div>
            <aur-feedback-summary-presentation data-testid="summary" [context]="summary()" />
            <aur-form-text-presentation
                data-testid="help"
                [context]="{ scope: 'field-help', text: 'Field help' }"
            />
            <aur-presence-presentation data-testid="presence" [context]="presence" />
            <p data-testid="future">
                <ng-container *aurPassiveFace="[['feedbackFace', 'textFace'], 'future-status']">
                    Future status
                </ng-container>
            </p>
            <qa-local-feedback />
            <p data-testid="unowned">Application text</p>
        </section>
        <output data-testid="events">{{ events().join('|') }}</output>
    </aur-theme-scope>`,
    styles: [
        ':host{display:block;min-width:0;max-width:100%;overflow-wrap:anywhere}input{box-sizing:border-box;max-width:100%}output{display:block;overflow-wrap:anywhere}',
    ],
})
export class FeedbackFamilyTestbed {
    readonly theme = inject(ThemeService);
    readonly updated = signal(false);
    readonly events = signal<string[]>([]);
    readonly scopes: readonly FeedbackMessagesScope[] = [
        'field',
        'row',
        'collection',
        'list-selection',
        'list-loading',
        'control-fallback',
        'summary-status',
    ];
    readonly messages = computed<readonly FeedbackMessagesPresentationContext[]>(() =>
        this.scopes.map((scope) => ({
            scope,
            messages: [{ text: scope + (this.updated() ? ' updated' : ' notice') }],
        })),
    );
    readonly summary = computed<FeedbackSummaryPresentationContext>(() => ({
        heading: 'Validation',
        errors: {
            kind: 'errors',
            label: 'Errors',
            heading: 'Errors',
            emptyText: 'None',
            items: [
                { id: 0, source: 'local', text: 'Invalid value' },
                { id: 1, source: 'server', text: 'Reveal error', action: 'item-1' },
            ],
        },
        deferred: {
            kind: 'deferred',
            label: 'Deferred',
            heading: 'Deferred',
            emptyText: 'No deferred checks',
            items: [],
        },
        busy: false,
        request: (id) => this.record(id),
    }));
    readonly presence: PresencePresentationContext = {
        binding: createEditorBindingIdentity(),
        access: {
            id: 'presence-demo',
            label: 'Presence field',
            describedBy: [],
            invalid: false,
            disabled: false,
            readOnly: false,
        },
        state: 'present',
        stateLabel: 'Present',
        actions: [{ id: 'unset', label: 'Clear', accessibleLabel: 'Clear field', disabled: false }],
        request: (id) => this.record(id),
    };
    record(id: string): boolean {
        this.events.update((items) => [...items, id]);
        return true;
    }
}
