/** Installed APF probe for a single optional action-face definition. */
import { Component, computed, inject, signal } from '@angular/core';
import {
    AurActionFace,
    actionFaceId,
    AurFormActionsPresentation,
    AurDetailActionsPresentation,
    AurListQueryPresentation,
    AurListPaginationPresentation,
    AurListGridBodyPresentation,
    AurFeedbackSummaryPresentation,
    AurFormSectionPresentation,
    AurPresencePresentation,
    AurEditorValuePresentation,
    createEditorBindingIdentity,
    createEditorSurfaceIdentity,
    providePresentationFamilies,
    ThemeScope,
    ThemeService,
    type ThemeDefinition,
    type FormActionsPresentationContext,
    type DetailActionsPresentationContext,
    type ListQueryPresentationContext,
    type ListPaginationPresentationContext,
    type ListGridBodyPresentationContext,
    type FeedbackSummaryPresentationContext,
    type FormSectionPresentationContext,
    type PresencePresentationContext,
    type EditorPresentationContext,
} from '@alxarafe/aur';

@Component({
    selector: 'qa-common-action-face',
    template: '<span><ng-content /></span>',
    styles: [
        ':host{display:inline-flex;align-items:center;border:1px solid currentColor;padding:.15em}',
    ],
})
class CommonFace {}
@Component({
    selector: 'qa-type-action-face',
    template: '<span><ng-content /></span>',
    styles: [
        ':host{display:inline-flex;align-items:center;border:1px dashed currentColor;padding:.15em}',
    ],
})
class TypeFace {}
@Component({
    selector: 'qa-instance-action-face',
    template: '<span><ng-content /></span>',
    styles: [
        ':host{display:inline-flex;align-items:center;border:3px double currentColor;padding:.15em}',
    ],
})
class InstanceFace {}

export const ACTION_FAMILY_THEME: ThemeDefinition = {
    id: 'action-family',
    cssClass: 'theme-default',
    presentationFamilies: {
        actionFace: {
            common: CommonFace,
            types: { detail: TypeFace },
            instances: { [actionFaceId('form', 'order-actions', 'save')]: InstanceFace },
        },
    },
};

@Component({
    selector: 'qa-local-action',
    imports: [AurActionFace],
    providers: [providePresentationFamilies({ actionFace: { common: InstanceFace } })],
    template: `<button type="button" data-testid="local-action">
        <ng-container *aurActionFace="['future', 'local-actions', 'local']"
            >Local action</ng-container
        >
    </button>`,
})
class LocalAction {}

@Component({
    selector: 'qa-testbed',
    imports: [
        ThemeScope,
        AurActionFace,
        AurFormActionsPresentation,
        AurDetailActionsPresentation,
        AurListQueryPresentation,
        AurListPaginationPresentation,
        AurListGridBodyPresentation,
        AurFeedbackSummaryPresentation,
        AurFormSectionPresentation,
        AurPresencePresentation,
        AurEditorValuePresentation,
        LocalAction,
    ],
    template: `<aur-theme-scope [attr.data-theme]="theme.current().id">
        <button type="button" (click)="theme.activate('default')">Default theme</button>
        <button type="button" (click)="theme.activate('action-family')">Action family</button>
        <button type="button" (click)="disabled.set(!disabled())">Toggle blocked</button>
        <section data-testid="action-family">
            <aur-form-actions-presentation data-testid="form-actions" [context]="form()" />
            <aur-detail-actions-presentation data-testid="detail-actions" [context]="detail()" />
            <aur-list-query-presentation data-testid="query-actions" [context]="query()" />
            <aur-list-pagination-presentation data-testid="page-actions" [context]="pagination()" />
            <aur-list-grid-body data-testid="row-actions" [context]="body()" />
            <aur-feedback-summary-presentation
                data-testid="feedback-actions"
                [context]="summary()"
            />
            <aur-form-section-presentation data-testid="section-actions" [context]="section()" />
            <aur-presence-presentation data-testid="presence-actions" [context]="presence()" />
            <aur-editor-value-presentation data-testid="choice-actions" [context]="editor()" />
            <button
                type="button"
                data-testid="future-action"
                [disabled]="disabled()"
                (click)="record('future')"
            >
                <ng-container *aurActionFace="['future', 'future-actions', 'activate']"
                    >Future action</ng-container
                >
            </button>
            <qa-local-action />
        </section>
        <output data-testid="action-events">{{ events().join('|') }}</output>
    </aur-theme-scope>`,
    // The diagnostic event trace must not widen the mobile layout viewport.
    styles: ['output{display:block;min-width:0;overflow-wrap:anywhere}'],
})
export class ActionFamilyTestbed {
    readonly theme = inject(ThemeService);
    readonly disabled = signal(false);
    readonly collapsed = signal(false);
    readonly events = signal<string[]>([]);
    readonly binding = createEditorBindingIdentity();
    readonly surface = createEditorSurfaceIdentity();
    record(event: string): boolean {
        if (this.disabled()) return false;
        this.events.update((events) => [...events, event]);
        return true;
    }
    readonly form = computed<FormActionsPresentationContext>(() => ({
        id: 'order-actions',
        label: 'Order actions',
        actions: [
            { id: 'save', label: 'Save order', enabled: !this.disabled() },
            { id: 'preview', label: 'Preview order', enabled: !this.disabled() },
        ],
        request: (id) => this.record(`form:${id}`),
    }));
    readonly detail = computed<DetailActionsPresentationContext>(() => ({
        id: 'detail-demo',
        label: 'Detail actions',
        actions: [{ id: 'add', label: 'Add detail', caption: 'Add', enabled: !this.disabled() }],
        request: (id) => this.record(`detail:${id}`),
    }));
    readonly query = computed<ListQueryPresentationContext>(() => ({
        id: 'query-demo',
        label: 'Query actions',
        applyLabel: 'Apply query',
        enabled: !this.disabled(),
        request: () => this.record('query:apply'),
    }));
    readonly pagination = computed<ListPaginationPresentationContext>(() => ({
        id: 'pagination-demo',
        label: 'Page actions',
        summary: 'Page 1',
        previousLabel: 'Previous page',
        nextLabel: 'Next page',
        previousEnabled: false,
        nextEnabled: !this.disabled(),
        request: (direction) => this.record(`pagination:${direction}`),
    }));
    readonly body = computed<ListGridBodyPresentationContext>(() => ({
        id: 'row-demo',
        label: 'List rows',
        columns: [{ id: 'name', label: 'Name' }],
        rows: [
            {
                key: 'one',
                cells: [{ id: 'name', text: 'One' }],
                selected: false,
                anchor: false,
                includeLabel: 'Include one',
                selectLabel: 'Select one',
            },
        ],
        multiple: false,
        selectable: true,
        blocked: this.disabled(),
        multipleLabel: 'Include',
        singleLabel: 'Select',
        selectCaption: 'Select',
        emptyLabel: 'Empty',
        request: (intent) => intent.kind === 'activate' && this.record(`row:${intent.key}`),
        selected: () => false,
    }));
    readonly summary = computed<FeedbackSummaryPresentationContext>(() => ({
        heading: 'Feedback',
        errors: {
            kind: 'errors',
            label: 'Errors',
            heading: 'Errors',
            emptyText: 'None',
            items: [{ id: 0, source: 'server', text: 'Reveal error', action: 'item-0' }],
        },
        deferred: {
            kind: 'deferred',
            label: 'Deferred',
            heading: 'Deferred',
            emptyText: 'None',
            items: [],
        },
        firstInvalid: { label: 'First error', enabled: !this.disabled() },
        busy: this.disabled(),
        request: (id) => this.record(`feedback:${id}`),
    }));
    readonly section = computed<FormSectionPresentationContext>(() => ({
        id: 'section-demo',
        label: 'Expand section',
        headingId: 'section-heading',
        contentId: 'section-content',
        collapsible: true,
        collapsed: this.collapsed(),
        request: (collapsed) => {
            if (!this.record('section:toggle')) return false;
            this.collapsed.set(collapsed);
            return true;
        },
    }));
    private access(id: string, label: string) {
        return {
            id,
            label,
            describedBy: [],
            invalid: false,
            disabled: this.disabled(),
            readOnly: false,
        };
    }
    readonly presence = computed<PresencePresentationContext>(() => ({
        binding: this.binding,
        access: this.access('presence-demo', 'Presence field'),
        state: 'present',
        stateLabel: 'Present',
        compact: true,
        actions: [
            {
                id: 'unset',
                label: 'Clear',
                accessibleLabel: 'Clear field',
                disabled: this.disabled(),
            },
        ],
        request: (id) => this.record(`presence:${id}`),
    }));
    readonly editor = computed<EditorPresentationContext>(() => ({
        key: 'choice-selector',
        channel: 'lossless',
        binding: this.binding,
        surfaces: [
            {
                kind: 'selection',
                role: 'value',
                identity: this.surface,
                access: this.access('choice-demo', 'Choice field'),
                selected: 'one',
                options: [{ token: 'one', label: 'One', disabled: false }],
            },
        ],
        paging: { previous: false, next: true, busy: this.disabled() },
        observe: (event) => ({
            admitted: event.kind === 'page' && this.record(`choice:${event.direction}`),
            reconcile: 'none',
        }),
    }));
}
