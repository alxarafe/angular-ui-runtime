/** Installed APF probe: an unregistered native table uses public table roles. */
import { Component, inject } from '@angular/core';
import { ListGrid, ThemeScope, ThemeService, type ListGridContext } from '@alxarafe/aur';

@Component({
    selector: 'qa-future-grid',
    styles: [':host { display: block; min-width: 0; max-width: 100%; }'],
    template: `<div
        class="aur-grid-scroll"
        role="region"
        aria-label="Independent grid"
        tabindex="0"
    >
        <table class="aur-grid-table">
            <caption>
                Independent grid
            </caption>
            <thead>
                <tr>
                    <th scope="col">Name</th>
                </tr>
            </thead>
            <tbody>
                <tr aria-selected="true">
                    <td>Alpha</td>
                </tr>
                <tr aria-selected="false">
                    <td>Beta</td>
                </tr>
            </tbody>
        </table>
    </div>`,
})
class QaFutureGrid {}

@Component({
    selector: 'qa-testbed',
    imports: [ThemeScope, ListGrid, QaFutureGrid],
    template: `<aur-theme-scope [attr.data-theme]="theme.current().id">
        @for (id of themes; track id) {
            <button type="button" (click)="theme.activate(id)">{{ id }}</button>
        }
        <section data-testid="common-grids">
            <aur-list-grid [context]="context" [selectedKeys]="selectedKeys" />
            <qa-future-grid />
        </section>
        <table data-testid="unowned-table">
            <thead>
                <tr>
                    <th scope="col">Unowned table</th>
                </tr>
            </thead>
            <tbody>
                <tr>
                    <td>Plain content</td>
                </tr>
            </tbody>
        </table>
    </aur-theme-scope>`,
})
export class CommonGridsTestbed {
    readonly theme = inject(ThemeService);
    readonly themes = ['default', 'alternative', 'cyberpunk', 'vintage', 'high-contrast'];
    readonly context: ListGridContext = {
        id: 'common-grids',
        label: 'Ordinary grid',
        columns: [{ id: 'name', field: 'name', label: 'Name' }],
        rows: [
            { key: 'a', label: 'Alpha', values: { name: 'Alpha' } },
            { key: 'b', label: 'Beta', values: { name: 'Beta' } },
        ],
    };
    readonly selectedKeys = ['a'];
}
