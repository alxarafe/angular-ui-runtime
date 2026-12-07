import { visualScopeStyles, visualControlStyles } from '../theme/visual-styles.js';
import { AurI18n, AurFormatter } from '../i18n/i18n.js';
import {
    validateSelectedKeys,
    validateListPaging,
    snapshotListQuery,
    type ListSelectionChange,
    type ListSelectionRangeChange,
    type ListPaging,
    type ListPageChange,
    type ListQuery,
    type ListQueryInput,
    type ListQueryChange,
} from './list-ports.js';
import { formPathKey } from '../form/value-path.js';
import { beginFocusNavigation } from '../structure/user-interaction.js';
/** SPDX-License-Identifier: Apache-2.0 */
import {
    Component,
    ElementRef,
    computed,
    inject,
    input,
    linkedSignal,
    output,
    viewChildren,
} from '@angular/core';
import { ThemeService } from '../theme/theme-runtime.js';
import { FormFrame, FormFieldOutlet } from '../form/form-outlets.js';
import { ListQueryOutlet } from './list-query-outlet.js';
import type { ListQueryState } from './list-query-gate.js';
import { ListPaginationOutlet } from './list-pagination-outlet.js';
import type { ListPaginationState } from './list-pagination-gate.js';
import type { FieldRendererContext, FieldValue } from '../field-types/renderer-context.js';
import type { FormFieldDefinition, ValuePath } from '../form/form-definition.js';
import type { ChoicePageDirection } from '../selector/choice-options.js';
import {
    exactGridValue,
    snapshotGridPath,
    validateGrid,
    type DetailGridChange,
    type DetailGridEdit,
    type DetailGridPage,
    type DetailGridTouch,
    type DetailGridColumn,
    type DetailGridContext,
    type DetailGridRow,
    type ListGridContext,
    type GridRow,
} from './grid-definition.js';

function displayValue(
    row: GridRow,
    column: ListGridContext['columns'][number],
    formatter: AurFormatter,
): string {
    if (row.displayValues && Object.hasOwn(row.displayValues, column.field))
        return row.displayValues[column.field]!;
    const value = row.values[column.field];
    return typeof value === 'string' && column.valueFormat
        ? formatter.format(value, column.valueFormat)
        : String(value ?? '—');
}

/** Ordinals describe presentation only; stable keys remain private event targets. */
function rowLabels(rows: readonly GridRow[], i18n: AurI18n): Map<string, string> {
    const labels = rows.map((row) =>
        row.labelDescriptor ? i18n.translate(row.labelDescriptor) : row.label,
    );
    const counts = new Map<string, number>();
    for (const label of labels) counts.set(label, (counts.get(label) ?? 0) + 1);
    const reserved = new Set(counts.keys()),
        used = new Set<string>();
    return new Map(
        rows.map((row, index) => {
            let label = labels[index]!;
            if (counts.get(label)! > 1) {
                const next = () =>
                    i18n.translate({
                        id: 'aur.grid.rowLabel',
                        parameters: { label, index: index + 1 },
                    });
                label = next();
                const seen = new Set<string>();
                while (reserved.has(label) || used.has(label)) {
                    if (seen.has(label)) {
                        // Nonlinguistic ordinal fallback if an override drops its label parameter.
                        do {
                            label += ` (${index + 1})`;
                        } while (reserved.has(label) || used.has(label));
                        break;
                    }
                    seen.add(label);
                    label = next();
                }
            }
            used.add(label);
            return [row.key, label] as const;
        }),
    );
}

const styles = `:host, aur-form-frame { display:block; min-width:0; max-width:100%; } .scroll { overflow-x:auto; max-width:100%; padding:var(--aur-space-1,.25rem); } table { border-collapse:collapse; width:100%; } th,td { padding:var(--aur-cell-padding,.5rem); border:var(--aur-border-width,1px) solid var(--aur-border,currentColor); text-align:start; } caption { text-align:start; font-weight:bold; padding:var(--aur-cell-padding,.5rem); } button { min-height:var(--aur-control-min-height,auto); font:inherit; padding:var(--aur-control-padding,.5rem); margin:.25rem; } :focus-visible { outline:var(--aur-focus-width,3px) solid var(--aur-focus-color,currentColor); outline-offset:var(--aur-focus-offset,2px); } aur-form-field { display:block; min-width:12rem; }`;
@Component({
    selector: 'aur-list-grid',
    imports: [FormFrame, FormFieldOutlet, ListQueryOutlet, ListPaginationOutlet],
    styles: [
        styles,
        'aur-form-field{flex:var(--_aur-list-query-field-flex,0 1 auto);min-width:0;max-width:100%}button{max-width:100%;white-space:normal;overflow-wrap:anywhere}',
        visualScopeStyles,
        visualControlStyles,
    ],
    host: { '[class]': 'theme.current().cssClass', '[attr.aria-busy]': 'busy()' },
    template: `<aur-form-frame
        presentation="listGrid"
        [context]="{ id: grid().id, label: grid().label }"
    >
        @if (queryContext(); as query) {
            <aur-list-query-outlet [source]="queryPresentationState" (applied)="applyQuery()">
                @for (control of query.inputs; track control.id) {
                    <aur-form-field
                        [presentationOnly]="true"
                        [field]="queryField(control)"
                        [context]="queryContextFor(control)"
                        (fieldChange)="editQuery(control.id, $event.value)"
                    />
                }
            </aur-list-query-outlet>
        }
        @if (keys(); as selected) {
            <p role="status">
                {{
                    i18n.translate({
                        id: regionalCounts() ? 'aur.grid.regionalSelection' : 'aur.grid.selection',
                        parameters: {
                            selected: formatCount(selected.length),
                            outside: formatCount(outsideCount()),
                            anchor: anchorLabel() ?? i18n.translate({ id: 'aur.grid.noAnchor' }),
                        },
                        count: selected.length,
                    })
                }}
            </p>
        }
        @if (busy()) {
            <p role="status">{{ i18n.translate({ id: 'aur.grid.loading' }) }}</p>
        }
        <div class="scroll" role="region" [attr.aria-label]="grid().label" tabindex="0">
            <table>
                <caption>
                    {{
                        grid().label
                    }}
                </caption>
                <thead>
                    <tr>
                        @for (column of grid().columns; track column.id) {
                            <th scope="col">{{ column.label }}</th>
                        }
                        @if (keys()) {
                            <th scope="col">
                                {{ i18n.translate({ id: 'aur.grid.multipleSelection' }) }}
                            </th>
                        }
                        @if (grid().selectable) {
                            <th scope="col">
                                {{ i18n.translate({ id: 'aur.grid.singleSelection' }) }}
                            </th>
                        }
                    </tr>
                </thead>
                <tbody>
                    @for (row of grid().rows; track row.key) {
                        <tr
                            [attr.tabindex]="keys() && !blocked() ? 0 : null"
                            [attr.aria-selected]="keys() ? isSelected(row.key) : null"
                            [attr.data-selection-anchor]="anchor() === row.key ? '' : null"
                            [attr.data-row-key]="row.key"
                            (click)="rowClick(row.key, $event)"
                            (keydown)="rowKeydown(row.key, $event)"
                        >
                            @for (column of grid().columns; track column.id) {
                                <td>
                                    {{ displayCell(row, column) }}
                                </td>
                            }
                            @if (keys()) {
                                <td>
                                    <input
                                        type="checkbox"
                                        [attr.aria-label]="
                                            i18n.translate({
                                                id: 'aur.grid.includeRow',
                                                parameters: { row: rowLabel(row) },
                                            })
                                        "
                                        [checked]="isSelected(row.key)"
                                        [disabled]="blocked()"
                                        (change)="selectionEvent(row.key, $event)"
                                    />
                                </td>
                            }
                            @if (grid().selectable) {
                                <td>
                                    <button
                                        type="button"
                                        (click)="selectClick(row.key, $event)"
                                        [disabled]="blocked()"
                                        [attr.aria-label]="
                                            i18n.translate({
                                                id: 'aur.grid.selectRow',
                                                parameters: { row: rowLabel(row) },
                                            })
                                        "
                                    >
                                        {{ i18n.translate({ id: 'aur.grid.select' }) }}
                                    </button>
                                </td>
                            }
                        </tr>
                    } @empty {
                        <tr>
                            <td
                                [attr.colspan]="
                                    grid().columns.length +
                                    (grid().selectable ? 1 : 0) +
                                    (keys() ? 1 : 0)
                                "
                            >
                                {{ grid().emptyLabel ?? i18n.translate({ id: 'aur.grid.empty' }) }}
                            </td>
                        </tr>
                    }
                </tbody>
            </table>
        </div>
        @if (page()) {
            <aur-list-pagination-outlet
                [source]="paginationPresentationState"
                (requested)="requestPage($event)"
            />
        }
    </aur-form-frame>`,
})
export class ListGrid {
    readonly regionalCounts = input(false);
    protected formatCount(count: number): string {
        return this.regionalCounts()
            ? this.formatter.format(String(count), { kind: 'integer' })
            : String(count);
    }
    private readonly formatter = inject(AurFormatter);
    displayCell(row: GridRow, column: ListGridContext['columns'][number]): string {
        return displayValue(row, column, this.formatter);
    }
    protected readonly i18n = inject(AurI18n);
    readonly context = input.required<ListGridContext>();
    readonly rowSelected = output<string>();
    readonly selectedKeys = input<readonly string[]>();
    readonly selectionChange = output<ListSelectionChange>();
    readonly selectionRangeChange = output<ListSelectionRangeChange>();
    readonly paging = input<ListPaging>();
    readonly pageChange = output<ListPageChange>();
    readonly query = input<ListQuery>();
    readonly queryChange = output<ListQueryChange>();
    readonly queryApply = output<readonly ListQueryChange[]>();
    readonly disabled = input(false);
    readonly readOnly = input(false);
    readonly busy = input(false);
    protected readonly blocked = computed(() => this.disabled() || this.readOnly() || this.busy());
    private readonly rangeView = computed(() =>
        JSON.stringify([
            this.grid().id,
            this.grid().rows.map((row) => row.key),
            this.page()?.offset,
            this.page()?.pageSize,
            this.keys() !== undefined,
        ]),
    );
    protected readonly anchor = linkedSignal<string, string | undefined>({
        source: this.rangeView,
        computation: () => undefined,
    });
    protected readonly anchorLabel = computed(() => {
        const key = this.anchor();
        return key === undefined ? undefined : this.rowLabels().get(key);
    });
    protected readonly keys = computed(() => {
        const keys = this.selectedKeys();
        if (keys === undefined) return undefined;
        validateSelectedKeys(keys);
        return Object.freeze([...keys]);
    });
    protected readonly page = computed(() => {
        const page = this.paging();
        if (page === undefined) return undefined;
        validateListPaging(page);
        return Object.freeze({ ...page });
    });
    protected readonly queryContext = computed(() =>
        this.query() === undefined ? undefined : snapshotListQuery(this.query()!),
    );
    protected readonly queryPresentationState = (): ListQueryState | undefined => {
        const query = this.queryContext();
        if (!query) return undefined;
        return {
            id: this.grid().id,
            shape: JSON.stringify(query.inputs.map((control) => [control.id, !!control.choices])),
            label: this.i18n.translate({
                id: 'aur.grid.query',
                parameters: { label: this.grid().label },
            }),
            applyLabel: query.applyLabel ?? this.i18n.translate({ id: 'aur.grid.apply' }),
            enabled: !this.blocked(),
        };
    };
    protected readonly paginationPresentationState = (): ListPaginationState | undefined => {
        const page = this.page();
        if (!page) return undefined;
        return {
            id: this.grid().id,
            pageKey: JSON.stringify([
                page.offset,
                page.pageSize,
                page.total,
                page.previous,
                page.next,
            ]),
            label: this.i18n.translate({
                id: 'aur.grid.pagination',
                parameters: { label: this.grid().label },
            }),
            summary: this.i18n.translate({
                id: 'aur.grid.pageSummary',
                parameters: {
                    offset: this.formatCount(page.offset),
                    size: this.formatCount(page.pageSize),
                    total:
                        page.total === undefined
                            ? this.i18n.translate({ id: 'aur.grid.totalUnknown' })
                            : this.formatCount(page.total),
                },
            }),
            previousLabel: this.i18n.translate({ id: 'aur.grid.previous' }),
            nextLabel: this.i18n.translate({ id: 'aur.grid.next' }),
            previousEnabled: !this.blocked() && this.canPage('previous'),
            nextEnabled: !this.blocked() && this.canPage('next'),
        };
    };
    protected readonly outsideCount = computed(
        () =>
            this.keys()?.filter((key) => !this.grid().rows.some((row) => row.key === key)).length ??
            0,
    );
    protected isSelected(key: string): boolean {
        return this.keys()?.includes(key) ?? false;
    }
    protected selectionEvent(key: string, event: Event): void {
        const target = event.target as HTMLInputElement;
        this.setSelected(key, target.checked);
        target.checked = this.isSelected(key);
    }
    setSelected(key: string, selected: boolean): void {
        if (this.blocked() || !this.keys() || !this.grid().rows.some((row) => row.key === key))
            return;
        if (typeof selected !== 'boolean') return;
        this.anchor.set(key);
        if (selected !== this.isSelected(key))
            this.selectionChange.emit(Object.freeze({ key, selected }));
    }
    /** A range adds every visible key, including already selected keys; never replaces selection. */
    selectRange(key: string): void {
        if (this.blocked() || !this.keys()) return;
        const rows = this.grid().rows;
        const end = rows.findIndex((row) => row.key === key);
        if (end < 0) return;
        const anchorKey = this.anchor() ?? key;
        const start = rows.findIndex((row) => row.key === anchorKey);
        if (start < 0) return;
        this.anchor.set(anchorKey);
        this.selectionRangeChange.emit(
            Object.freeze({
                anchorKey,
                targetKey: key,
                keys: Object.freeze(
                    rows
                        .slice(Math.min(start, end), Math.max(start, end) + 1)
                        .map((row) => row.key),
                ),
                selected: true,
            }),
        );
    }
    protected selectClick(key: string, event: MouseEvent): void {
        if (this.keys() && (event.shiftKey || event.ctrlKey || event.metaKey)) return;
        this.select(key);
    }
    protected rowClick(key: string, event: MouseEvent): void {
        if (!this.keys()) return;
        const control = (event.target as HTMLElement).closest('input,button');
        const modified = event.shiftKey || event.ctrlKey || event.metaKey;
        if (control && !modified) return;
        // Cancel native checkbox activation for modified clicks: exactly one intent channel.
        event.preventDefault();
        if (control?.tagName === 'INPUT') {
            const checkbox = control as HTMLInputElement;
            queueMicrotask(() => {
                if (checkbox.isConnected) checkbox.checked = this.isSelected(key);
            });
        }
        if (event.shiftKey) this.selectRange(key);
        else this.setSelected(key, !this.isSelected(key));
    }
    protected rowKeydown(key: string, event: KeyboardEvent): void {
        if (!event.shiftKey || !['ArrowUp', 'ArrowDown'].includes(event.key)) return;
        if (this.blocked() || !this.keys()) return;
        event.preventDefault();
        const rows = this.grid().rows;
        const index = rows.findIndex((row) => row.key === key);
        if (index < 0) return;
        const target = rows[index + (event.key === 'ArrowUp' ? -1 : 1)];
        if (!target) return;
        if (this.anchor() === undefined) this.anchor.set(key);
        // Resolve focus before emitting: a consumer may synchronously replace the visible page.
        const current = event.currentTarget as HTMLElement;
        const next = [...current.parentElement!.children].find(
            (row) => (row as HTMLElement).dataset['rowKey'] === target.key,
        ) as HTMLElement | undefined;
        const tag = (event.target as HTMLElement).tagName;
        const focus =
            tag === 'INPUT'
                ? next?.querySelector<HTMLElement>('input')
                : tag === 'BUTTON'
                  ? next?.querySelector<HTMLElement>('button')
                  : next;
        focus?.focus();
        this.selectRange(target.key);
    }
    protected canPage(direction: ChoicePageDirection): boolean {
        const page = this.page();
        if (!page) return false;
        return direction === 'previous'
            ? page.previous && page.offset > 0
            : direction === 'next' &&
                  page.next &&
                  page.offset <= Number.MAX_SAFE_INTEGER - page.pageSize &&
                  (page.total === undefined || page.offset + page.pageSize < page.total);
    }
    requestPage(direction: ChoicePageDirection): void {
        const page = this.page();
        if (this.blocked() || !page || !this.canPage(direction)) return;
        this.pageChange.emit(
            Object.freeze({
                direction,
                offset:
                    direction === 'previous'
                        ? Math.max(0, page.offset - page.pageSize)
                        : page.offset + page.pageSize,
                pageSize: page.pageSize,
            }),
        );
    }
    protected queryField(control: ListQueryInput): FormFieldDefinition {
        return {
            id: control.id,
            path: [{ kind: 'property', name: control.id }],
            artifact: control.choices ? 'field.ENUM' : 'field.STRING',
        };
    }
    protected queryContextFor(control: ListQueryInput): FieldRendererContext {
        return {
            id:
                'aur-list-query-' +
                encodeURIComponent(JSON.stringify([this.grid().id, control.id])),
            label: control.label,
            value: control.value,
            documentInput: { kind: 'value', value: control.value },
            disabled: this.disabled() || control.disabled,
            readOnly: this.readOnly() || this.busy() || control.readOnly,
            ...(control.choices
                ? { selector: { options: control.choices, previous: false, next: false } }
                : {}),
            ...(control.message ? { feedback: [control.message] } : {}),
        };
    }
    editQuery(id: string, value: FieldValue): void {
        const control = this.queryContext()?.inputs.find((control) => control.id === id);
        if (
            this.blocked() ||
            !control ||
            control.disabled ||
            control.readOnly ||
            typeof value !== 'string' ||
            value === control.value ||
            (control.choices && !control.choices.some((choice) => choice.value === value))
        )
            return;
        this.queryChange.emit(Object.freeze({ id, value }));
    }
    applyQuery(): void {
        const query = this.queryContext();
        if (this.blocked() || !query) return;
        this.queryApply.emit(
            Object.freeze(query.inputs.map(({ id, value }) => Object.freeze({ id, value }))),
        );
    }
    protected readonly theme = inject(ThemeService);
    readonly grid = computed(() => {
        validateGrid(this.context());
        return this.context();
    });
    private readonly rowLabels = computed(() => rowLabels(this.grid().rows, this.i18n));
    protected rowLabel(row: GridRow): string {
        return this.rowLabels().get(row.key)!;
    }
    select(key: string): void {
        if (
            !this.blocked() &&
            this.grid().selectable &&
            this.grid().rows.some((row) => row.key === key)
        ) {
            if (this.keys()) this.anchor.set(key);
            this.rowSelected.emit(key);
        }
    }
}
@Component({
    selector: 'aur-detail-grid',
    imports: [FormFrame, FormFieldOutlet],
    styles: [styles, visualScopeStyles, visualControlStyles],
    host: { '[class]': 'theme.current().cssClass' },
    template: `<aur-form-frame
        presentation="detailGrid"
        [context]="{ id: grid().id, label: grid().label }"
    >
        @if (collectionMessage()) {
            <p [id]="grid().id + '-message'">{{ collectionMessage() }}</p>
        }
        <div
            [attr.aria-describedby]="collectionMessage() ? grid().id + '-message' : null"
            class="scroll"
            role="region"
            [attr.aria-label]="grid().label"
            tabindex="0"
        >
            <table>
                <caption>
                    {{
                        grid().label
                    }}
                </caption>
                <thead>
                    <tr>
                        @for (column of grid().columns; track column.id) {
                            <th scope="col">{{ column.label }}</th>
                        }
                        <th scope="col">{{ i18n.translate({ id: 'aur.grid.rowActions' }) }}</th>
                    </tr>
                </thead>
                <tbody>
                    @for (row of grid().rows; track row.key; let index = $index) {
                        <tr>
                            @for (column of grid().columns; track column.id) {
                                <td>
                                    <aur-form-field
                                        [attr.data-aur-cell]="cell(row, column).id"
                                        [field]="field(row, column)"
                                        [context]="cell(row, column)"
                                        (fieldChange)="edit(row.key, column.field, $event.value)"
                                        (fieldEdit)="editInput(row.key, column.field, $event.input)"
                                        (fieldPage)="page(row.key, column.field, $event.direction)"
                                        (fieldTouched)="touch(row.key, column.field)"
                                    />
                                    @if (regionalCell(row, column)) {
                                        <span data-aur-regional>{{
                                            displayCell(row, column)
                                        }}</span>
                                    }
                                </td>
                            }
                            <td>
                                @if (rowMessage(row)) {
                                    <p [id]="messageId(row.key)">{{ rowMessage(row) }}</p>
                                }
                                @if (grid().allowRemove) {
                                    <button
                                        type="button"
                                        [disabled]="blocked()"
                                        [attr.aria-label]="
                                            i18n.translate({
                                                id: 'aur.grid.removeRow',
                                                parameters: { row: rowLabel(row) },
                                            })
                                        "
                                        (click)="remove(row.key)"
                                    >
                                        {{ i18n.translate({ id: 'aur.grid.remove' }) }}
                                    </button>
                                }
                                @if (grid().ordered && grid().allowReorder) {
                                    <button
                                        type="button"
                                        [disabled]="blocked() || index === 0"
                                        [attr.aria-label]="
                                            i18n.translate({
                                                id: 'aur.grid.moveUpRow',
                                                parameters: { row: rowLabel(row) },
                                            })
                                        "
                                        (click)="step(row.key, -1)"
                                    >
                                        {{
                                            i18n.translate({ id: 'aur.grid.moveUp' })
                                        }}</button><button
                                        type="button"
                                        [disabled]="blocked() || index === grid().rows.length - 1"
                                        [attr.aria-label]="
                                            i18n.translate({
                                                id: 'aur.grid.moveDownRow',
                                                parameters: { row: rowLabel(row) },
                                            })
                                        "
                                        (click)="step(row.key, 1)"
                                    >
                                        {{ i18n.translate({ id: 'aur.grid.moveDown' }) }}
                                    </button>
                                }
                            </td>
                        </tr>
                    } @empty {
                        <tr>
                            <td [attr.colspan]="grid().columns.length + 1">
                                {{ grid().emptyLabel ?? i18n.translate({ id: 'aur.grid.empty' }) }}
                            </td>
                        </tr>
                    }
                </tbody>
            </table>
        </div>
        @if (grid().allowAdd) {
            <button
                type="button"
                [disabled]="blocked()"
                [attr.aria-label]="
                    i18n.translate({ id: 'aur.grid.addRow', parameters: { label: grid().label } })
                "
                (click)="add()"
            >
                {{ i18n.translate({ id: 'aur.grid.add' }) }}
            </button>
        }
    </aur-form-frame>`,
})
export class DetailGrid {
    private readonly formatter = inject(AurFormatter);
    displayCell(row: GridRow, column: DetailGridColumn): string {
        return displayValue(row, column, this.formatter);
    }
    regionalCell(row: DetailGridRow, column: DetailGridColumn): boolean {
        const context = row.contexts?.[column.field];
        if (!(this.blocked() || context?.readOnly)) return false;
        if (row.displayValues && Object.hasOwn(row.displayValues, column.field)) return true;
        return (
            !!column.valueFormat &&
            typeof row.values[column.field] === 'string' &&
            (context?.documentInput === undefined || context.documentInput.kind === 'value')
        );
    }
    protected readonly collectionMessage = computed(
        () =>
            this.grid()
                .feedbackMessages?.map((item) => this.i18n.feedback(item))
                .join(' ') ??
            this.grid().message ??
            '',
    );
    rowMessage(row: GridRow): string {
        return (
            row.feedbackMessages?.map((item) => this.i18n.feedback(item)).join(' ') ??
            row.message ??
            ''
        );
    }
    protected readonly i18n = inject(AurI18n);
    readonly context = input.required<DetailGridContext>();
    readonly readOnly = input(false);
    readonly gridChange = output<DetailGridChange>();
    readonly gridEdit = output<DetailGridEdit>();
    readonly gridPage = output<DetailGridPage>();
    readonly gridTouched = output<DetailGridTouch>();
    protected readonly theme = inject(ThemeService);
    readonly grid = computed(() => {
        validateGrid(this.context(), true);
        return this.context();
    });
    readonly blocked = computed(
        () => this.readOnly() || this.grid().readOnly || !!this.grid().disabled,
    );
    /** Ordinals describe presentation only; stable keys remain private event targets. */
    private readonly rowLabels = computed(() => {
        return rowLabels(this.grid().rows, this.i18n);
    });
    protected rowLabel(row: DetailGridRow): string {
        return this.rowLabels().get(row.key)!;
    }
    private readonly root = inject<ElementRef<HTMLElement>>(ElementRef, { optional: true });
    private readonly fieldOutlets = viewChildren(FormFieldOutlet);
    /** Exact typed path lookup; no CSS selector interpolation or positional row identity. */
    revealPath(path: ValuePath): boolean {
        const root = this.root?.nativeElement;
        if (!root) return false;
        beginFocusNavigation(root.ownerDocument);
        const prefix = this.grid().path;
        if (
            path.length < prefix.length ||
            formPathKey(path.slice(0, prefix.length)) !== formPathKey(prefix)
        )
            return false;
        const row = path[prefix.length],
            field = path[prefix.length + 1];
        if (path.length === prefix.length) {
            const target = root.querySelector<HTMLElement>('.scroll');
            target?.focus();
            return !!target && target.ownerDocument.activeElement === target;
        }
        const entry =
            row?.kind === 'row' ? this.grid().rows.find((item) => item.key === row.key) : undefined;
        if (!entry) return false;
        const column =
            field?.kind === 'property'
                ? this.grid().columns.find((item) => item.field === field.name)
                : undefined;
        if (field && !column) return false;
        if (path.length > prefix.length + 2) return false;
        const cells = [...root.querySelectorAll<HTMLElement>('aur-form-field[data-aur-cell]')];
        for (const candidate of column ? [column] : this.grid().columns) {
            const context = this.cell(entry, candidate);
            if (context.disabled) continue;
            const outlet = this.fieldOutlets?.().find((item) => item.context().id === context.id);
            if (outlet?.focus()) {
                root.ownerDocument.activeElement?.scrollIntoView({
                    block: 'nearest',
                    inline: 'nearest',
                    behavior: 'instant',
                });
                return true;
            }
            const cell = cells.find((item) => item.dataset['aurCell'] === context.id);
            // A renderer can expose a lossless draft beside a disabled primary chooser.
            // Stay in the exact keyed cell; only an identified primary button is a field target.
            const controls = cell?.querySelectorAll<HTMLElement>(
                'input:not(:disabled),select:not(:disabled),textarea:not(:disabled),button:not(:disabled)',
            );
            for (const target of controls ?? []) {
                if (target.tagName === 'BUTTON' && target.id !== context.id) continue;
                target.focus({ preventScroll: true });
                if (target.ownerDocument.activeElement !== target) continue;
                // Repeated reveal must also work when a focused cell was scrolled away.
                target.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'instant' });
                return true;
            }
        }
        return false;
    }

    private path(key: string, field: string): ValuePath {
        return Object.freeze([
            ...snapshotGridPath(this.grid().path),
            Object.freeze({ kind: 'row' as const, key }),
            Object.freeze({ kind: 'property' as const, name: field }),
        ]);
    }
    touch(key: string, field: string): void {
        const row = this.grid().rows.find((item) => item.key === key);
        const column = this.grid().columns.find((item) => item.field === field);
        if (!row || !column) return;
        const context = this.cell(row, column);
        if (context.disabled || context.readOnly) return;
        this.gridTouched.emit({
            collectionId: this.grid().id,
            collectionPath: snapshotGridPath(this.grid().path),
            key,
            field,
            path: this.path(key, field),
        });
    }
    field(row: DetailGridRow, column: DetailGridColumn): FormFieldDefinition {
        return { ...column, path: this.path(row.key, column.field) };
    }
    editInput(
        key: string,
        field: string,
        input: import('../state/document-state.js').EditingInput,
    ): void {
        const row = this.grid().rows.find((row) => row.key === key);
        const column = this.grid().columns.find((column) => column.field === field);
        if (!row || !column) throw new Error('Unknown grid cell');
        const context = this.cell(row, column);
        if (!context.disabled && !context.readOnly)
            this.gridEdit.emit(
                Object.freeze({
                    collectionId: this.grid().id,
                    collectionPath: snapshotGridPath(this.grid().path),
                    key,
                    field,
                    path: this.path(key, field),
                    input: Object.freeze({ ...input }),
                }),
            );
    }
    cell(row: DetailGridRow, column: DetailGridColumn): FieldRendererContext {
        const options = row.contexts?.[column.field];
        return {
            ...options,
            id:
                'aur-cell-' +
                encodeURIComponent(JSON.stringify([this.grid().id, row.key, column.id])),
            label: this.i18n.translate({
                id: 'aur.grid.cellLabel',
                parameters: { column: column.label, row: this.rowLabel(row) },
            }),
            value: row.values[column.field]!,
            readOnly: this.blocked() || options?.readOnly,
            disabled: this.grid().disabled || options?.disabled,
            describedBy: [
                ...(options?.describedBy ?? []),
                ...(this.rowMessage(row) ? [this.messageId(row.key)] : []),
            ],
        };
    }
    page(key: string, field: string, direction: ChoicePageDirection): void {
        const row = this.grid().rows.find((row) => row.key === key);
        const column = this.grid().columns.find((column) => column.field === field);
        if (!row || !column) throw new Error('Unknown grid cell');
        const context = this.cell(row, column);
        if (
            !context.disabled &&
            !context.readOnly &&
            !context.selector?.busy &&
            context.selector?.[direction]
        )
            this.gridPage.emit({
                collectionId: this.grid().id,
                collectionPath: snapshotGridPath(this.grid().path),
                key,
                field,
                path: this.path(key, field),
                direction,
            });
    }
    private emit(
        intent:
            | Omit<Extract<DetailGridChange, { kind: 'cell' }>, 'collectionId' | 'collectionPath'>
            | { kind: 'add-row' }
            | { kind: 'remove-row'; key: string }
            | { kind: 'move-row'; key: string; before: string | null },
    ): void {
        this.gridChange.emit(
            Object.freeze({
                ...intent,
                collectionId: this.grid().id,
                collectionPath: snapshotGridPath(this.grid().path),
            }),
        );
    }
    edit(key: string, property: string, value: FieldValue): void {
        const row = this.grid().rows.find((row) => row.key === key),
            column = this.grid().columns.find((column) => column.field === property);
        if (!row || !column) throw new Error('Unknown grid cell');
        exactGridValue(value);
        const context = this.cell(row, column);
        if (!context.readOnly && !context.disabled)
            this.emit({
                kind: 'cell',
                key,
                field: property,
                path: this.path(key, property),
                value,
            });
    }
    add(): void {
        if (!this.blocked() && this.grid().allowAdd) this.emit({ kind: 'add-row' });
    }
    messageId(key: string): string {
        return 'aur-row-message-' + encodeURIComponent(JSON.stringify([this.grid().id, key]));
    }
    step(key: string, direction: -1 | 1): void {
        const rows = this.grid().rows,
            index = rows.findIndex((row) => row.key === key);
        if (index < 0) throw new Error('Unknown grid row');
        if (index + direction < 0 || index + direction >= rows.length) return;
        this.move(key, direction === -1 ? rows[index - 1]!.key : (rows[index + 2]?.key ?? null));
    }
    remove(key: string): void {
        if (!this.grid().rows.some((row) => row.key === key)) throw new Error('Unknown grid row');
        if (!this.blocked() && this.grid().allowRemove) this.emit({ kind: 'remove-row', key });
    }
    move(key: string, before: string | null): void {
        const rows = this.grid().rows;
        if (
            !rows.some((row) => row.key === key) ||
            (before !== null && !rows.some((row) => row.key === before))
        )
            throw new Error('Unknown move target');
        if (!this.blocked() && this.grid().ordered && this.grid().allowReorder && before !== key)
            this.emit({ kind: 'move-row', key, before });
    }
}
