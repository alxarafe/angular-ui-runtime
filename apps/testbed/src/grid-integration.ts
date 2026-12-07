/** SPDX-License-Identifier: Apache-2.0 */
// Private installed-APF composition probe; no runtime internals or new application contracts.
import { Component, ViewContainerRef, inject, viewChild, type AfterViewInit } from '@angular/core';
import { ThemeService, type ThemeDefinition } from '@alxarafe/ui-runtime';
import { LIST_QUERY_THEME } from './list-query-presentation';
import { LIST_PAGINATION_THEME } from './list-pagination-presentation';
import { LIST_BODY_THEME } from './list-grid-body-presentation';
import { DETAIL_ACTION_THEMES } from './detail-actions-presentation';
import { DETAIL_BODY_THEME } from './detail-grid-body-presentation';
import { ListPortsTestbed } from './list-ports';
import { GridTestbed } from './grid';
import { FeedbackTestbed } from './feedback';
import { FEEDBACK_MESSAGES_THEME } from './feedback-messages-presentation';
import { FEEDBACK_SUMMARY_THEME } from './feedback-summary-presentation';

export const GRID_INTEGRATION_THEME: ThemeDefinition = {
    id: 'grid-integration-external',
    cssClass: 'theme-default',
    overrides: {},
    components: {
        ...LIST_QUERY_THEME.components,
        ...LIST_BODY_THEME.components,
        ...LIST_PAGINATION_THEME.components,
        ...DETAIL_BODY_THEME.components,
        ...DETAIL_ACTION_THEMES[0]!.components,
        ...DETAIL_ACTION_THEMES[1]!.components,
    },
};

// Exercise both feedback ports alongside the existing six independent grid ports.
// This is an application-owned QA registration, not a distributed theme.
export const FEEDBACK_INTEGRATION_THEME: ThemeDefinition = {
    ...GRID_INTEGRATION_THEME,
    id: 'feedback-integration-external',
    components: {
        ...GRID_INTEGRATION_THEME.components,
        ...FEEDBACK_MESSAGES_THEME.components,
        ...FEEDBACK_SUMMARY_THEME.components,
    },
};

@Component({
    selector: 'qa-testbed',
    standalone: true,
    template: `<h1>Combined external grid presentation QA</h1>
        <div class="toolbar" data-testid="combined-themes">
            @for (id of themes; track id) {
                <button
                    type="button"
                    [attr.aria-pressed]="theme.current().id === id"
                    (click)="theme.activate(id)"
                >
                    {{ id }}
                </button>
            }
        </div>
        <section data-testid="combined-list" aria-label="List integration probe">
            <ng-container #list />
        </section>
        <section data-testid="combined-grid" aria-label="Detail integration probe">
            <ng-container #grid />
        </section>
        <section data-testid="combined-feedback" aria-label="Document integration probe">
            <ng-container #feedback />
        </section>`,
    styles: [
        ':host{display:block;min-width:0;padding:.5rem}.toolbar{display:flex;flex-wrap:wrap;gap:.25rem}section{min-width:0;margin-block:1rem}button{font:inherit;max-width:100%;overflow-wrap:anywhere}',
    ],
})
export class GridIntegrationTestbed implements AfterViewInit {
    protected readonly theme = inject(ThemeService);
    protected readonly themes = [
        'default',
        'grid-integration-external',
        'feedback-integration-external',
        'list-body-external',
        'detail-body-external',
    ];
    private readonly list = viewChild.required('list', { read: ViewContainerRef });
    private readonly grid = viewChild.required('grid', { read: ViewContainerRef });
    private readonly feedback = viewChild.required('feedback', { read: ViewContainerRef });

    ngAfterViewInit(): void {
        // The three standalone QA hosts share the same root selector. Mount them
        // at separate anchors using the already permitted Angular core API.
        const list = this.list().createComponent(ListPortsTestbed);
        list.setInput('embedded', true);
        list.changeDetectorRef.detectChanges();
        this.grid().createComponent(GridTestbed).changeDetectorRef.detectChanges();
        this.feedback().createComponent(FeedbackTestbed).changeDetectorRef.detectChanges();
    }
}
