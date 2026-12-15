/** SPDX-License-Identifier: Apache-2.0 */
import { Component, ElementRef, input, viewChild, type InputSignal } from '@angular/core';
import {
    visualScopeStyles,
    visualControlStyles,
    visualGridTableStyles,
} from '../theme/visual-styles.js';
import { AurDetailGridPlacement } from './detail-grid-placement.js';

/** Opaque runtime-issued placement. Forward the current object unchanged to the directive. */
export interface DetailGridPlacement {
    readonly id: string;
}
export interface DetailGridBodyRow {
    readonly key: string;
    readonly label: string;
    readonly cells: readonly {
        readonly columnId: string;
        readonly placement: DetailGridPlacement;
    }[];
    readonly actions: DetailGridPlacement;
}
/** Presentation metadata only: no field definitions, editor factories or document data. */
export interface DetailGridBodyContext {
    readonly id: string;
    readonly label: string;
    readonly describedBy?: string;
    readonly emptyLabel: string;
    readonly actionsLabel: string;
    readonly columns: readonly {
        readonly id: string;
        readonly label: string;
        readonly numeric?: boolean;
    }[];
    readonly rows: readonly DetailGridBodyRow[];
}
export interface DetailGridBodyPresentation {
    readonly context: InputSignal<DetailGridBodyContext>;
    focusRegion(): boolean;
    activeRegion(): boolean;
}

@Component({
    selector: 'aur-detail-grid-body-presentation',
    host: { class: 'aur-control-group' },
    standalone: true,
    imports: [AurDetailGridPlacement],
    template: `<div
        #region
        class="scroll aur-grid-scroll"
        role="region"
        [attr.aria-label]="context().label"
        [attr.aria-describedby]="context().describedBy ?? null"
        tabindex="0"
    >
        <table class="aur-grid-table">
            <caption>
                {{
                    context().label
                }}
            </caption>
            <thead>
                <tr>
                    @for (column of context().columns; track column.id) {
                        <th scope="col" [class.numeric]="column.numeric">{{ column.label }}</th>
                    }
                    <th scope="col">{{ context().actionsLabel }}</th>
                </tr>
            </thead>
            <tbody>
                @for (row of context().rows; track row.key) {
                    <tr>
                        @for (cell of row.cells; track cell.columnId) {
                            <td><ng-container [aurDetailGridPlacement]="cell.placement" /></td>
                        }
                        <td><ng-container [aurDetailGridPlacement]="row.actions" /></td>
                    </tr>
                } @empty {
                    <tr>
                        <td [attr.colspan]="context().columns.length + 1">
                            {{ context().emptyLabel }}
                        </td>
                    </tr>
                }
            </tbody>
        </table>
    </div>`,
    styles: [
        visualGridTableStyles,
        `
            th,
            td {
                padding: var(--aur-cell-padding, 0.35rem 0.5rem);
            }
            th.numeric {
                text-align: end;
            }
            .scroll {
                /* Keep visually hidden, positioned labels inside the scrollport. */
                position: relative;
                padding-block-end: 0.5rem;
            }
        `,
        visualScopeStyles,
        visualControlStyles,
    ],
})
export class AurDetailGridBodyPresentation implements DetailGridBodyPresentation {
    readonly context = input.required<DetailGridBodyContext>();
    private readonly region = viewChild<ElementRef<HTMLElement>>('region');
    focusRegion(): boolean {
        const node = this.region()?.nativeElement;
        if (!node) return false;
        node.focus();
        return node.ownerDocument.activeElement === node;
    }
    activeRegion(): boolean {
        const node = this.region()?.nativeElement;
        return !!node && node.ownerDocument.activeElement === node;
    }
}
