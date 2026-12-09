/** SPDX-License-Identifier: Apache-2.0 */
import { Component, ElementRef, input, viewChild, type InputSignal } from '@angular/core';
import { visualScopeStyles, visualControlStyles } from '../theme/visual-styles.js';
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
    readonly columns: readonly { readonly id: string; readonly label: string }[];
    readonly rows: readonly DetailGridBodyRow[];
}
export interface DetailGridBodyPresentation {
    readonly context: InputSignal<DetailGridBodyContext>;
    focusRegion(): boolean;
    activeRegion(): boolean;
}

@Component({
    selector: 'aur-detail-grid-body-presentation',
    standalone: true,
    imports: [AurDetailGridPlacement],
    template: `<div
        #region
        class="scroll"
        role="region"
        [attr.aria-label]="context().label"
        [attr.aria-describedby]="context().describedBy ?? null"
        tabindex="0"
    >
        <table>
            <caption>
                {{
                    context().label
                }}
            </caption>
            <thead>
                <tr>
                    @for (column of context().columns; track column.id) {
                        <th scope="col">{{ column.label }}</th>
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
        ':host{display:block;min-width:0;max-width:100%}.scroll{overflow-x:auto;max-width:100%;padding:var(--aur-space-1,.25rem)}table{border-collapse:collapse;width:100%;min-width:var(--aur-grid-min-width,auto)}th,td{padding:var(--aur-cell-padding,.5rem);border-bottom:var(--aur-border-width,1px) solid var(--aur-border,var(--theme-border,currentColor));text-align:start;white-space:var(--aur-grid-white-space,inherit);overflow-wrap:var(--aur-grid-overflow-wrap,inherit);word-break:var(--aur-grid-word-break,inherit)}thead th{background:var(--aur-surface-secondary,var(--theme-code,transparent))}tbody tr[aria-selected=true]{background:var(--aur-selected-surface,var(--theme-code,transparent))}caption{text-align:start;font-weight:bold;padding:var(--aur-cell-padding,.5rem)}',
        `
            .scroll {
                padding-block-end: 0.5rem;
                scrollbar-width: auto;
            }
            @supports not selector(::-webkit-scrollbar) {
                .scroll {
                    scrollbar-color: var(--aur-control-border, var(--aur-border, GrayText))
                        var(--aur-surface-secondary, var(--aur-surface, Canvas));
                }
            }
            .scroll::-webkit-scrollbar {
                height: 14px;
            }
            .scroll::-webkit-scrollbar-track {
                background: var(--aur-surface-secondary, var(--aur-surface, Canvas));
            }
            .scroll::-webkit-scrollbar-thumb {
                background: var(--aur-control-border, var(--aur-border, GrayText));
                border-radius: 6px;
                border: 2px solid var(--aur-surface-secondary, var(--aur-surface, Canvas));
            }
            @media (forced-colors: active) {
                .scroll {
                    scrollbar-color: auto;
                }
                .scroll::-webkit-scrollbar-track {
                    background: Canvas;
                }
                .scroll::-webkit-scrollbar-thumb {
                    background: ButtonText;
                    border-color: Canvas;
                }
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
