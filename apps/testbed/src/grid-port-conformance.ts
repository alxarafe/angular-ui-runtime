/** SPDX-License-Identifier: Apache-2.0 */
// Installed-APF QA: reuse the existing independent presentation and application probes.
import {
    Component,
    ViewContainerRef,
    computed,
    inject,
    viewChild,
    type AfterViewInit,
} from '@angular/core';
import { ThemeResolver, ThemeService } from '@alxarafe/ui-runtime';
import { FEEDBACK_INTEGRATION_THEME } from './grid-integration';
import { RATING_THEMES } from './rating';
import { ListPortsTestbed } from './list-ports';
import { GridTestbed } from './grid';
import { FeedbackTestbed } from './feedback';

const ports = FEEDBACK_INTEGRATION_THEME.components;
if (
    !ports?.listQuery ||
    !ports.listPagination ||
    !ports.listGridBody ||
    !ports.detailRowActions ||
    !ports.detailCollectionActions ||
    !ports.detailGridBody ||
    !ports.feedbackMessages ||
    !ports.feedbackSummary
)
    throw new Error('Missing independent grid/feedback presentations');
export const GRID_CONFORMANCE_COMPONENTS = {
    listQuery: ports.listQuery,
    listPagination: ports.listPagination,
    listGridBody: ports.listGridBody,
    detailRowActions: ports.detailRowActions,
    detailCollectionActions: ports.detailCollectionActions,
    detailGridBody: ports.detailGridBody,
    feedbackMessages: ports.feedbackMessages,
    feedbackSummary: ports.feedbackSummary,
} as const;
// The existing numeric representation is independent of Default. Both compared themes
// supply it directly, so the rating request needs no Default renderer or CSS.
const numeric = RATING_THEMES.find((theme) => theme.id === 'qa-alternative')?.controls?.['numeric'];
if (!numeric) throw new Error('Missing independent numeric control');
export const GRID_CONFORMANCE_CONTROLS = { numeric };

@Component({
    selector: 'qa-grid-port-conformance',
    template: `<div class="port-toolbar">
            <button type="button" (click)="theme.activate('grid-conformance-external')">
                External grid ports
            </button>
            <button type="button" (click)="theme.activate('grid-conformance-frames')">
                Fallback grid ports
            </button>
        </div>
        <pre data-testid="grid-port-resolution">{{ encode(resolution()) }}</pre>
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
        ':host{display:block;min-width:0}.port-toolbar{display:flex;flex-wrap:wrap;gap:.5rem}section{min-width:0;margin-block:1rem}pre{white-space:pre-wrap;overflow-wrap:anywhere}button{font:inherit;max-width:100%}',
    ],
})
export class GridPortConformanceTestbed implements AfterViewInit {
    readonly theme = inject(ThemeService);
    private readonly resolver = inject(ThemeResolver);
    readonly encode = JSON.stringify;
    readonly resolution = computed(() => {
        this.theme.current();
        return Object.keys(GRID_CONFORMANCE_COMPONENTS).map((name) => {
            const key = name as keyof typeof GRID_CONFORMANCE_COMPONENTS;
            return {
                key,
                external: this.resolver.resolveComponent(key) === GRID_CONFORMANCE_COMPONENTS[key],
            };
        });
    });
    private readonly list = viewChild.required('list', { read: ViewContainerRef });
    private readonly grid = viewChild.required('grid', { read: ViewContainerRef });
    private readonly feedback = viewChild.required('feedback', { read: ViewContainerRef });
    ngAfterViewInit(): void {
        const list = this.list().createComponent(ListPortsTestbed);
        list.setInput('embedded', true);
        list.changeDetectorRef.detectChanges();
        this.grid().createComponent(GridTestbed).changeDetectorRef.detectChanges();
        this.feedback().createComponent(FeedbackTestbed).changeDetectorRef.detectChanges();
    }
}
