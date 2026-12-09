/** SPDX-License-Identifier: Apache-2.0 */
import { Component, ElementRef, inject, input, type InputSignal } from '@angular/core';
import { visualScopeStyles, visualControlStyles } from '../theme/visual-styles.js';
import type { ListSelectionChange } from './list-ports.js';

export interface ListGridFocusTarget {
    readonly kind: 'row' | 'selection' | 'activation';
    readonly key: string;
}
export interface ListGridRangeStep extends ListGridFocusTarget {
    readonly direction: 'previous' | 'next';
}
export interface ListGridBodyRow {
    readonly key: string;
    readonly cells: readonly { readonly id: string; readonly text: string }[];
    readonly selected: boolean;
    readonly anchor: boolean;
    readonly includeLabel: string;
    readonly selectLabel: string;
}
/** Immutable display model. No raw application values or field definitions. */
export interface ListGridBodyModel {
    readonly id: string;
    readonly label: string;
    readonly columns: readonly { readonly id: string; readonly label: string }[];
    readonly rows: readonly ListGridBodyRow[];
    readonly multiple: boolean;
    readonly selectable: boolean;
    readonly blocked: boolean;
    readonly multipleLabel: string;
    readonly singleLabel: string;
    readonly selectCaption: string;
    readonly emptyLabel: string;
}

/** Logical region or keyed control; independent of the presentation's DOM. */
export type ListGridBodyFocusTarget = ListGridFocusTarget | { readonly kind: 'region' };
export type ListGridBodyIntent =
    | { readonly kind: 'activate'; readonly key: string }
    | ({ readonly kind: 'select' } & ListSelectionChange)
    | { readonly kind: 'range'; readonly key: string }
    | { readonly kind: 'step'; readonly target: ListGridRangeStep };
export interface ListGridBodyPresentationContext extends ListGridBodyModel {
    readonly request: (intent: ListGridBodyIntent) => boolean;
    /** Read current controlled selection, including after a rejected intent. */
    readonly selected: (key: string) => boolean;
}
export interface ListGridBodyPresentation {
    readonly context: InputSignal<ListGridBodyPresentationContext>;
    focus(target: ListGridBodyFocusTarget): boolean;
    activeTarget(): ListGridBodyFocusTarget | undefined;
}

/** Neutral body. Owns native DOM, not row ordering or selection state. */
@Component({
    selector: 'aur-list-grid-body',
    standalone: true,
    template: `<div class="scroll" role="region" [attr.aria-label]="context().label" tabindex="0">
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
                    @if (context().multiple) {
                        <th scope="col">{{ context().multipleLabel }}</th>
                    }
                    @if (context().selectable) {
                        <th scope="col">{{ context().singleLabel }}</th>
                    }
                </tr>
            </thead>
            <tbody>
                @for (row of context().rows; track row.key) {
                    <tr
                        [attr.tabindex]="context().multiple && !context().blocked ? 0 : null"
                        [attr.aria-selected]="context().multiple ? row.selected : null"
                        [attr.data-selection-anchor]="row.anchor ? '' : null"
                        [attr.data-row-key]="row.key"
                        (click)="rowClick(row.key, $event)"
                        (keydown)="rowKeydown(row.key, $event)"
                    >
                        @for (cell of row.cells; track cell.id) {
                            <td>{{ cell.text }}</td>
                        }
                        @if (context().multiple) {
                            <td>
                                <input
                                    type="checkbox"
                                    [attr.aria-label]="row.includeLabel"
                                    [checked]="row.selected"
                                    [disabled]="context().blocked"
                                    (change)="selectionEvent(row.key, $event)"
                                />
                            </td>
                        }
                        @if (context().selectable) {
                            <td>
                                <button
                                    type="button"
                                    (click)="selectClick(row.key, $event)"
                                    [disabled]="context().blocked"
                                    [attr.aria-label]="row.selectLabel"
                                >
                                    {{ context().selectCaption }}
                                </button>
                            </td>
                        }
                    </tr>
                } @empty {
                    <tr>
                        <td
                            [attr.colspan]="
                                context().columns.length +
                                (context().selectable ? 1 : 0) +
                                (context().multiple ? 1 : 0)
                            "
                        >
                            {{ context().emptyLabel }}
                        </td>
                    </tr>
                }
            </tbody>
        </table>
    </div>`,
    styles: [
        ':host{display:block;min-width:0;max-width:100%}.scroll{overflow-x:auto;max-width:100%;padding:var(--aur-space-1,.25rem)}table{border-collapse:collapse;width:100%;min-width:var(--aur-grid-min-width,auto)}th,td{padding:var(--aur-cell-padding,.5rem);border-bottom:var(--aur-border-width,1px) solid var(--aur-border,var(--theme-border,currentColor));text-align:start;white-space:var(--aur-grid-white-space,inherit);overflow-wrap:var(--aur-grid-overflow-wrap,inherit);word-break:var(--aur-grid-word-break,inherit)}thead th{background:var(--aur-surface-secondary,var(--theme-code,transparent))}tbody tr[aria-selected=true]{background:var(--aur-selected-surface,var(--theme-code,transparent))}caption{text-align:start;font-weight:bold;padding:var(--aur-cell-padding,.5rem)}button{min-height:var(--aur-control-min-height,auto);font:inherit;padding:var(--aur-control-padding,.5rem);margin:.25rem;max-width:100%;white-space:normal;overflow-wrap:break-word}:focus-visible{outline:var(--aur-focus-width,3px) solid var(--aur-focus-color,currentColor);outline-offset:var(--aur-focus-offset,2px)}',
        visualScopeStyles,
        visualControlStyles,
    ],
})
export class AurListGridBodyPresentation implements ListGridBodyPresentation {
    readonly context = input.required<ListGridBodyPresentationContext>();
    private readonly root = inject<ElementRef<HTMLElement>>(ElementRef);

    protected selectionEvent(key: string, event: Event): void {
        const target = event.target as HTMLInputElement;
        this.context().request({ kind: 'select', key, selected: target.checked });
        target.checked = this.context().selected(key);
    }
    protected selectClick(key: string, event: MouseEvent): void {
        if (this.context().multiple && (event.shiftKey || event.ctrlKey || event.metaKey)) return;
        this.context().request({ kind: 'activate', key });
    }
    protected rowClick(key: string, event: MouseEvent): void {
        if (!this.context().multiple) return;
        const control = (event.target as HTMLElement).closest('input,button');
        const modified = event.shiftKey || event.ctrlKey || event.metaKey;
        if (control && !modified) return;
        // Cancel native checkbox activation for modified clicks: exactly one intent channel.
        event.preventDefault();
        if (control?.tagName === 'INPUT') {
            const checkbox = control as HTMLInputElement;
            queueMicrotask(() => {
                if (checkbox.isConnected) checkbox.checked = this.context().selected(key);
            });
        }
        if (event.shiftKey) this.context().request({ kind: 'range', key });
        else
            this.context().request({
                kind: 'select',
                key,
                selected: !this.context().selected(key),
            });
    }
    protected rowKeydown(key: string, event: KeyboardEvent): void {
        if (!event.shiftKey || !['ArrowUp', 'ArrowDown'].includes(event.key)) return;
        if (this.context().blocked || !this.context().multiple) return;
        event.preventDefault();
        const tag = (event.target as HTMLElement).tagName;
        this.context().request({
            kind: 'step',
            target: {
                key,
                kind: tag === 'INPUT' ? 'selection' : tag === 'BUTTON' ? 'activation' : 'row',
                direction: event.key === 'ArrowUp' ? 'previous' : 'next',
            },
        });
    }
    /** Match opaque keys as data, never interpolate them into a CSS selector. */
    focus(target: ListGridBodyFocusTarget): boolean {
        if (target.kind === 'region') {
            const region = this.root.nativeElement.querySelector<HTMLElement>('.scroll');
            region?.focus();
            return !!region && region.ownerDocument.activeElement === region;
        }
        if (target.kind !== 'row' && target.kind !== 'selection' && target.kind !== 'activation')
            return false;
        const context = this.context();
        if (
            context.blocked ||
            (target.kind === 'activation' ? !context.selectable : !context.multiple)
        )
            return false;
        const root = this.root.nativeElement;
        const row = [...root.querySelectorAll<HTMLElement>('[data-row-key]')].find(
            (node) => node.dataset['rowKey'] === target.key,
        );
        const node =
            target.kind === 'selection'
                ? row?.querySelector<HTMLInputElement>('input')
                : target.kind === 'activation'
                  ? row?.querySelector<HTMLButtonElement>('button')
                  : row;
        if (!node?.isConnected || node.matches(':disabled')) return false;
        node.focus();
        return root.ownerDocument.activeElement === node;
    }
    activeTarget(): ListGridBodyFocusTarget | undefined {
        const root = this.root.nativeElement;
        const node = root.ownerDocument.activeElement;
        if (!node || !root.contains(node)) return undefined;
        if (node === root.querySelector('.scroll')) return { kind: 'region' };
        const row = node.closest<HTMLElement>('[data-row-key]');
        const key = row?.dataset['rowKey'];
        if (key === undefined) return undefined;
        if (node === row) return { kind: 'row', key };
        if (node === row?.querySelector('input')) return { kind: 'selection', key };
        if (node === row?.querySelector('button')) return { kind: 'activation', key };
        return undefined;
    }
}
