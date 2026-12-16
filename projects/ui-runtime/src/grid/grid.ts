import { visualScopeStyles, visualControlStyles } from '../theme/visual-styles.js';
import { AurI18n, AurFormatter } from '../i18n/i18n.js';
import { FeedbackMessagesOutlet } from '../feedback/feedback-messages-outlet.js';
import {
    projectFeedbackMessages,
    projectOperationalFeedback,
} from '../feedback/feedback-messages-projection.js';
import type { FeedbackMessagesPresentationContext } from '../feedback/feedback-messages-presentation.js';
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
import { resolveGridValueFormat } from './grid-money.js';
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
    viewChild,
} from '@angular/core';
import { ThemeService } from '../theme/theme-runtime.js';
import { FormFrame, FormFieldOutlet } from '../form/form-outlets.js';
import { FormTextOutlet } from '../form/form-text-outlet.js';
import { ListQueryOutlet } from './list-query-outlet.js';
import type { ListQueryState } from './list-query-gate.js';
import { ListPaginationOutlet } from './list-pagination-outlet.js';
import type { ListPaginationState } from './list-pagination-gate.js';
import type {
    ListGridBodyModel,
    ListGridBodyPresentation,
    ListGridRangeStep,
} from './list-grid-body.js';
import { ListGridBodyOutlet } from './list-grid-body-outlet.js';
import type { ListGridBodyState } from './list-grid-body-gate.js';
import { DetailActionsOutlet } from './detail-actions-outlet.js';
import { FormActionsOutlet, type FormActionScope } from '../form/form-actions-outlet.js';
import type { FormActionsState } from '../form/form-actions-gate.js';
import {
    detailBusinessActionState,
    detailBusinessActions,
    type DetailBusinessActionOwner,
    type DetailGridActionSelection,
} from './detail-business-actions.js';
import {
    listBusinessActionState,
    selectListBusinessAction,
    type ListGridActionScope,
    type ListGridActionSelection,
} from './list-business-actions.js';
import { DetailGridFragments } from './detail-grid-fragments.js';
import { DetailGridCellFocus, DetailGridCellFocusRegistry } from './detail-grid-cell-focus.js';
import { DetailGridBodyOutlet } from './detail-grid-body-outlet.js';
import type { DetailGridBodyState } from './detail-grid-placement.js';
import type { DetailActionsState } from './detail-actions-gate.js';
import type { DetailAction, DetailActionId } from './detail-actions-presentation.js';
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
    const format = resolveGridValueFormat(row, column);
    return typeof value === 'string' && format
        ? formatter.format(value, format)
        : String(value ?? '—');
}

function numericColumn(column: ListGridContext['columns'][number]): boolean {
    return (
        !!column.money ||
        ['integer', 'decimal', 'currency', 'percent'].includes(column.valueFormat?.kind ?? '')
    );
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

const styles = `:host, aur-form-frame { display:block; min-width:0; max-width:100%; } .scroll { overflow-x:auto; max-width:100%; padding:var(--aur-space-1,.25rem); } table { border-collapse:collapse; width:100%; } th,td { padding:var(--aur-cell-padding,.5rem); border:var(--aur-border-width,var(--_aur-theme-border-width,1px)) solid var(--aur-border,currentColor); text-align:start; } caption { text-align:start; font-weight:bold; padding:var(--aur-cell-padding,.5rem); } button { min-height:var(--aur-control-min-height,var(--_aur-theme-control-min-height,auto)); font:inherit; padding:var(--aur-control-padding,.5rem); margin:.25rem; } :focus-visible { outline:var(--aur-focus-width,var(--_aur-theme-focus-width,3px)) solid var(--aur-focus-color,currentColor); outline-offset:var(--aur-focus-offset,var(--_aur-theme-focus-offset,2px)); } aur-form-field { display:block; min-width:12rem; }`;
@Component({
    selector: 'aur-list-grid',
    imports: [
        FormFrame,
        FormFieldOutlet,
        ListQueryOutlet,
        ListPaginationOutlet,
        ListGridBodyOutlet,
        FeedbackMessagesOutlet,
        FormActionsOutlet,
    ],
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
        @if (grid().actions?.length) {
            <aur-form-actions-outlet
                [scope]="['root']"
                [source]="listActionState"
                (selected)="requestListAction({ kind: 'list' }, $event)"
            />
        }
        @if (keys()) {
            <div role="status">
                <aur-feedback-messages-outlet [context]="selectionFeedback()" />
            </div>
        }
        @if (grid().selectionActions?.length && keys() !== undefined) {
            <div>
                <span>{{ i18n.translate({ id: 'aur.grid.multipleSelection' }) }}</span>
                <aur-form-actions-outlet
                    [scope]="['selection']"
                    [source]="listActionState"
                    (selected)="requestListAction({ kind: 'selection' }, $event)"
                />
            </div>
        }
        @if (busy()) {
            <div role="status">
                <aur-feedback-messages-outlet [context]="loadingFeedback()" />
            </div>
        }
        <aur-list-grid-body-outlet
            #body
            [source]="bodyPresentationState"
            (selectionRequested)="setSelected($event.key, $event.selected)"
            (rangeRequested)="selectRange($event)"
            (activated)="select($event)"
            (rangeStep)="stepRange($event, body)"
        />
        @for (row of grid().rows; track row.key) {
            @if (row.actions?.length) {
                <div>
                    <span>{{ rowLabel(row) }}</span>
                    <aur-form-actions-outlet
                        [scope]="['row', row.key]"
                        [source]="listActionState"
                        (selected)="requestListAction({ kind: 'row', rowKey: row.key }, $event)"
                    />
                </div>
            }
        }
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
    /** Expose technical paging offsets and range anchors for diagnostic consumers. */
    readonly technicalDetails = input(true);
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
    protected readonly selectionFeedback = computed(() => {
        const count = this.keys()?.length ?? 0;
        return projectOperationalFeedback(
            'list-selection',
            this.i18n.translate({
                id: !this.technicalDetails()
                    ? 'aur.grid.selectionCompact'
                    : this.regionalCounts()
                      ? 'aur.grid.regionalSelection'
                      : 'aur.grid.selection',
                parameters: {
                    selected: this.formatCount(count),
                    outside: this.formatCount(this.outsideCount()),
                    anchor: this.anchorLabel() ?? this.i18n.translate({ id: 'aur.grid.noAnchor' }),
                },
                count,
            }),
        );
    });
    protected readonly loadingFeedback = computed(() =>
        projectOperationalFeedback('list-loading', this.i18n.translate({ id: 'aur.grid.loading' })),
    );
    readonly context = input.required<ListGridContext>();
    readonly rowSelected = output<string>();
    readonly actionSelected = output<ListGridActionSelection>();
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
                id: this.technicalDetails() ? 'aur.grid.pageSummary' : 'aur.grid.pageCompact',
                parameters: {
                    page: this.formatCount(Math.floor(page.offset / page.pageSize) + 1),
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
    /** List business actions do not reuse selection or activation event channels. */
    protected readonly listActionState = (scope: FormActionScope): FormActionsState | undefined => {
        const grid = this.grid();
        const blocked = this.blocked();
        if (scope[0] === 'root')
            return listBusinessActionState(grid, { kind: 'list' }, undefined, blocked, grid.label);
        if (scope[0] === 'selection') {
            const keys = this.keys();
            if (keys === undefined) return undefined;
            return listBusinessActionState(
                grid,
                { kind: 'selection' },
                keys,
                blocked,
                this.i18n.translate({ id: 'aur.grid.multipleSelection' }),
            );
        }
        if (scope[0] !== 'row') return undefined;
        const row = grid.rows.find((entry) => entry.key === scope[1]);
        if (!row) return undefined;
        return listBusinessActionState(
            grid,
            { kind: 'row', rowKey: row.key },
            undefined,
            blocked,
            this.rowLabel(row),
        );
    };
    protected requestListAction(scope: ListGridActionScope, actionId: string): void {
        const selection = selectListBusinessAction(
            this.grid(),
            scope,
            this.keys(),
            this.blocked(),
            actionId,
        );
        if (selection) this.actionSelected.emit(selection);
    }
    protected readonly bodyContext = computed<ListGridBodyModel>(() => {
        const grid = this.grid();
        return Object.freeze({
            id: grid.id,
            label: grid.label,
            columns: Object.freeze(
                grid.columns.map((column) =>
                    Object.freeze({
                        id: column.id,
                        label: column.label,
                        ...(numericColumn(column) ? { numeric: true } : {}),
                    }),
                ),
            ),
            rows: Object.freeze(
                grid.rows.map((row) =>
                    Object.freeze({
                        key: row.key,
                        cells: Object.freeze(
                            grid.columns.map((column) =>
                                Object.freeze({
                                    id: column.id,
                                    text: this.displayCell(row, column),
                                    ...(numericColumn(column) ? { numeric: true } : {}),
                                }),
                            ),
                        ),
                        selected: this.isSelected(row.key),
                        anchor: this.anchor() === row.key,
                        includeLabel: this.i18n.translate({
                            id: 'aur.grid.includeRow',
                            parameters: { row: this.rowLabel(row) },
                        }),
                        selectLabel: this.i18n.translate({
                            id: 'aur.grid.selectRow',
                            parameters: { row: this.rowLabel(row) },
                        }),
                    }),
                ),
            ),
            multiple: this.keys() !== undefined,
            selectable: !!grid.selectable,
            blocked: this.blocked(),
            multipleLabel: this.i18n.translate({ id: 'aur.grid.multipleSelection' }),
            singleLabel: this.i18n.translate({ id: 'aur.grid.singleSelection' }),
            selectCaption: this.i18n.translate({ id: 'aur.grid.select' }),
            emptyLabel: grid.emptyLabel ?? this.i18n.translate({ id: 'aur.grid.empty' }),
        });
    });
    protected readonly bodyPresentationState = (): ListGridBodyState => ({
        model: this.bodyContext(),
        viewKey: this.rangeView(),
    });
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
    /** Resolve the ordered target and range in the runtime, not in presentation DOM. */
    protected stepRange(
        intent: ListGridRangeStep,
        body: Pick<ListGridBodyPresentation, 'focus'>,
    ): void {
        if (this.blocked() || !this.keys()) return;
        if (intent.direction !== 'previous' && intent.direction !== 'next') return;
        if (intent.kind !== 'row' && intent.kind !== 'selection' && intent.kind !== 'activation')
            return;
        if (intent.kind === 'activation' && !this.grid().selectable) return;
        const rows = this.grid().rows;
        const index = rows.findIndex((row) => row.key === intent.key);
        if (index < 0) return;
        const target = rows[index + (intent.direction === 'previous' ? -1 : 1)];
        if (!target) return;
        if (this.anchor() === undefined) this.anchor.set(intent.key);
        // Focus before emission: the consumer may synchronously replace the visible page.
        body.focus({ kind: intent.kind, key: target.key });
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
    imports: [
        FormFrame,
        FormFieldOutlet,
        DetailActionsOutlet,
        FormActionsOutlet,
        DetailGridBodyOutlet,
        DetailGridCellFocus,
        FeedbackMessagesOutlet,
        FormTextOutlet,
    ],
    providers: [DetailGridFragments],
    styles: [
        styles,
        '.derived-cell{display:block;min-width:0}.derived-cell__value{display:block}.derived-cell__value.numeric{text-align:end;font-variant-numeric:tabular-nums}',
        visualScopeStyles,
        visualControlStyles,
    ],
    host: { '[class]': 'theme.current().cssClass' },
    template: `<aur-form-frame
        presentation="detailGrid"
        [context]="{ id: grid().id, label: grid().label }"
    >
        @if (collectionMessage()) {
            <div [id]="grid().id + '-message'">
                <aur-feedback-messages-outlet [context]="collectionFeedback()" />
            </div>
        }
        <ng-template #cellFragment let-row let-column="column">
            @if (column.displayOnly) {
                @let ctx = cell(row, column);
                @let text = derivedCellText(row, column);
                @let feedback = derivedCellFeedback(ctx);
                <div
                    class="derived-cell"
                    role="group"
                    [attr.id]="ctx.id"
                    [attr.data-aur-cell]="ctx.id"
                    [attr.aria-label]="ctx.label + ': ' + text"
                    [attr.aria-describedby]="derivedCellDescription(ctx, feedback)"
                    [attr.aria-disabled]="ctx.disabled ? 'true' : null"
                    [attr.tabindex]="ctx.disabled ? null : -1"
                    [aurDetailCellFocus]="fragmentKey(row, column)"
                    [focusRegistry]="cellFocus"
                >
                    <span
                        class="derived-cell__value"
                        [class.numeric]="derivedCellNumeric(row, column)"
                        data-aur-derived
                        >{{ text }}</span
                    >
                    @if (ctx.help) {
                        <aur-form-text-outlet
                            [attr.id]="ctx.id + '-help'"
                            [context]="{ scope: 'field-help', text: ctx.help! }"
                        />
                    }
                    @if (feedback.messages.length) {
                        <div [id]="ctx.id + '-feedback'" aria-live="polite">
                            <aur-feedback-messages-outlet [context]="feedback" />
                        </div>
                    }
                </div>
            } @else {
                <aur-form-field
                    [attr.data-aur-cell]="cell(row, column).id"
                    [aurDetailCellFocus]="fragmentKey(row, column)"
                    [focusRegistry]="cellFocus"
                    [field]="field(row, column)"
                    [context]="cell(row, column)"
                    (fieldChange)="edit(row.key, column.field, $event.value)"
                    (fieldEdit)="editInput(row.key, column.field, $event.input)"
                    (fieldPage)="page(row.key, column.field, $event.direction)"
                    (fieldTouched)="touch(row.key, column.field)"
                />
                @if (regionalCell(row, column)) {
                    <span data-aur-regional>{{ displayCell(row, column) }}</span>
                }
            }
        </ng-template>
        <ng-template #rowFragment let-row>
            @if (rowMessage(row)) {
                <div [id]="messageId(row.key)">
                    <aur-feedback-messages-outlet [context]="rowFeedback(row)" />
                </div>
            }
            <aur-detail-actions-outlet
                port="detailRowActions"
                [rowKey]="row.key"
                [source]="detailActionsState"
                (requested)="requestDetailAction(row.key, $event)"
            />
            @if (row.actions?.length) {
                <aur-form-actions-outlet
                    [scope]="['row', row.key]"
                    [source]="businessActionState"
                    (selected)="requestBusinessAction(row.key, $event)"
                />
            }
        </ng-template>
        <aur-detail-grid-body-outlet
            [source]="detailBodyState"
            [cellTemplate]="cellFragment"
            [rowTemplate]="rowFragment"
        />
        <aur-detail-actions-outlet
            port="detailCollectionActions"
            [source]="detailActionsState"
            (requested)="requestDetailAction(undefined, $event)"
        />
        @if (grid().actions?.length) {
            <aur-form-actions-outlet
                [scope]="['collection']"
                [source]="businessActionState"
                (selected)="requestBusinessAction(undefined, $event)"
            />
        }
    </aur-form-frame>`,
})
export class DetailGrid {
    private readonly formatter = inject(AurFormatter);
    displayCell(row: GridRow, column: DetailGridColumn): string {
        return displayValue(row, column, this.formatter);
    }
    /** Derived values have a single read-only surface, independent of the editor lifecycle. */
    derivedCellText(row: DetailGridRow, column: DetailGridColumn): string {
        if (row.displayValues && Object.hasOwn(row.displayValues, column.field))
            return row.displayValues[column.field]!;
        const context = row.contexts?.[column.field];
        const slot = context?.documentInput;
        if (slot?.kind === 'raw') return slot.text;
        if (slot?.kind === 'absent') return '—';
        const value = slot?.kind === 'value' ? slot.value : row.values[column.field];
        const format =
            context && Object.hasOwn(context, 'moneyProfile')
                ? context.moneyProfile?.format
                : resolveGridValueFormat(row, column);
        return typeof value === 'string' && format
            ? this.formatter.format(value, format)
            : String(value ?? '—');
    }
    protected derivedCellNumeric(row: DetailGridRow, column: DetailGridColumn): boolean {
        const format = resolveGridValueFormat(row, column);
        return (
            column.artifact === 'field.INTEGER' ||
            column.artifact === 'field.DECIMAL' ||
            format?.kind === 'integer' ||
            format?.kind === 'decimal' ||
            format?.kind === 'currency' ||
            format?.kind === 'percent'
        );
    }
    protected derivedCellFeedback(
        context: FieldRendererContext,
    ): FeedbackMessagesPresentationContext {
        return projectFeedbackMessages(
            'field',
            context.feedbackMessages,
            context.feedback,
            (item) => this.i18n.feedback(item),
        );
    }
    protected derivedCellDescription(
        context: FieldRendererContext,
        feedback: FeedbackMessagesPresentationContext,
    ): string | null {
        return (
            [
                ...new Set([
                    ...(context.describedBy ?? []),
                    ...(context.help ? [context.id + '-help'] : []),
                    ...(feedback.messages.length ? [context.id + '-feedback'] : []),
                ]),
            ].join(' ') || null
        );
    }
    regionalCell(row: DetailGridRow, column: DetailGridColumn): boolean {
        if (column.displayOnly) return false;
        const context = row.contexts?.[column.field];
        if (!(this.blocked() || context?.readOnly)) return false;
        if (row.displayValues && Object.hasOwn(row.displayValues, column.field)) return true;
        // A lossless monetary editor already presents its currency, even when locked.
        // An unresolved monetary binding must not fall back to stale column metadata.
        if (
            column.artifact === 'field.DECIMAL' &&
            context?.documentInput !== undefined &&
            Object.hasOwn(context, 'moneyProfile')
        )
            return false;
        return (
            !!resolveGridValueFormat(row, column) &&
            typeof row.values[column.field] === 'string' &&
            (context?.documentInput === undefined || context.documentInput.kind === 'value')
        );
    }
    protected readonly collectionFeedback = computed(() =>
        this.projectAggregateFeedback('collection', this.grid()),
    );
    private readonly rowFeedbacks = computed(
        () =>
            new Map(
                this.grid().rows.map(
                    (row) => [row, this.projectAggregateFeedback('row', row)] as const,
                ),
            ),
    );
    private projectAggregateFeedback(
        scope: 'collection' | 'row',
        source: Pick<GridRow, 'feedbackMessages' | 'message'>,
    ): FeedbackMessagesPresentationContext {
        return projectFeedbackMessages(
            scope,
            source.feedbackMessages,
            source.message === undefined ? undefined : [source.message],
            (item) => this.i18n.feedback(item),
        );
    }
    protected rowFeedback(row: GridRow): FeedbackMessagesPresentationContext {
        return this.rowFeedbacks().get(row) ?? this.projectAggregateFeedback('row', row);
    }
    // Preserve the aggregate text and its historical empty-text visibility policy.
    protected readonly collectionMessage = computed(() =>
        this.collectionFeedback()
            .messages.map((item) => item.text)
            .join(' '),
    );
    rowMessage(row: GridRow): string {
        return this.projectAggregateFeedback('row', row)
            .messages.map((item) => item.text)
            .join(' ');
    }
    protected readonly i18n = inject(AurI18n);
    readonly context = input.required<DetailGridContext>();
    readonly readOnly = input(false);
    readonly gridChange = output<DetailGridChange>();
    readonly gridEdit = output<DetailGridEdit>();
    readonly gridPage = output<DetailGridPage>();
    readonly gridTouched = output<DetailGridTouch>();
    readonly actionSelected = output<DetailGridActionSelection>();
    /** Internal placement binding used by FormComposition; standalone grids omit it. */
    readonly businessActionOwner = input<DetailBusinessActionOwner>();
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
    private readonly fragmentScope = computed(
        () => [this.grid().id, formPathKey(this.grid().path)] as const,
    );
    protected fragmentKey(row: DetailGridRow, column?: DetailGridColumn): string {
        return JSON.stringify([
            ...this.fragmentScope(),
            row.key,
            column ? ['cell', column.id, column.field] : ['row'],
        ]);
    }
    protected readonly detailBodyState = (): DetailGridBodyState => {
        const grid = this.grid();
        return {
            id: JSON.stringify(this.fragmentScope()),
            label: grid.label,
            describedBy: this.collectionMessage() ? grid.id + '-message' : undefined,
            emptyLabel: grid.emptyLabel ?? this.i18n.translate({ id: 'aur.grid.empty' }),
            actionsLabel: this.i18n.translate({ id: 'aur.grid.rowActions' }),
            columns: grid.columns.map((column) => ({
                id: column.id,
                label: column.label,
                ...(numericColumn(column) ||
                column.artifact === 'field.INTEGER' ||
                column.artifact === 'field.DECIMAL'
                    ? { numeric: true }
                    : {}),
            })),
            rows: grid.rows.map((row) => ({
                key: row.key,
                label: this.rowLabel(row),
                cells: grid.columns.map((column) => ({
                    columnId: column.id,
                    key: this.fragmentKey(row, column),
                    context: { $implicit: row, column },
                })),
                actions: { key: this.fragmentKey(row), context: { $implicit: row } },
            })),
        };
    };
    private currentBusinessContext(): DetailGridContext | undefined {
        const context = this.grid();
        const owner = this.businessActionOwner();
        return owner ? owner.source(owner.scope, context.id, context.path) : context;
    }
    /** Never reinterpret a displayed structural operation on a newer parent snapshot. */
    private structuralOwnerCurrent(): boolean {
        return this.currentBusinessContext() === this.grid();
    }
    private structuralBlocked(): boolean {
        return this.blocked() || this.businessActionOwner()?.readOnly?.() === true;
    }
    /** Reuse the form action admission port, but retain grid-origin event identity. */
    protected readonly businessActionState = (
        scope: FormActionScope,
    ): FormActionsState | undefined => {
        if (scope[0] !== 'collection' && scope[0] !== 'row') return undefined;
        const context = this.currentBusinessContext();
        if (!context) return undefined;
        const key = scope[0] === 'row' ? scope[1] : undefined;
        const state = detailBusinessActionState(context, key);
        if (!state) return undefined;
        const owner = this.businessActionOwner();
        return {
            ...state,
            id: owner ? JSON.stringify([owner.scope, state.id]) : state.id,
            label: key === undefined ? context.label : rowLabels(context.rows, this.i18n).get(key)!,
        };
    };
    protected requestBusinessAction(rowKey: string | undefined, actionId: string): void {
        const context = this.currentBusinessContext();
        if (!context || context.disabled) return;
        const action = detailBusinessActions(context, rowKey).find(
            (entry) => entry.id === actionId,
        );
        if (!action?.enabled) return;
        this.actionSelected.emit(
            Object.freeze({
                collectionId: context.id,
                collectionPath: snapshotGridPath(context.path),
                ...(rowKey !== undefined ? { rowKey } : {}),
                actionId,
            }),
        );
    }
    private readonly actionRowIndexes = computed(
        () => new Map(this.grid().rows.map((row, index) => [row.key, index] as const)),
    );
    private readonly actionViewKey = computed(() =>
        JSON.stringify(this.grid().rows.map((row) => row.key)),
    );
    /** Presentation receives only the current effective actions, never the document rows. */
    protected readonly detailActionsState = (
        key: string | undefined,
    ): DetailActionsState | undefined => {
        if (!this.structuralOwnerCurrent()) return undefined;
        const grid = this.grid();
        const index = key === undefined ? -1 : (this.actionRowIndexes().get(key) ?? -1);
        if (key !== undefined && index < 0) return undefined;
        const label = key === undefined ? grid.label : this.rowLabel(grid.rows[index]!);
        const actions: DetailAction[] = [];
        const blocked = this.structuralBlocked();
        if (key === undefined) {
            if (grid.allowAdd)
                actions.push({
                    id: 'add',
                    caption: this.i18n.translate({ id: 'aur.grid.add' }),
                    label: this.i18n.translate({ id: 'aur.grid.addRow', parameters: { label } }),
                    enabled: !blocked,
                });
        } else {
            if (grid.allowRemove)
                actions.push({
                    id: 'remove',
                    caption: this.i18n.translate({ id: 'aur.grid.remove' }),
                    label: this.i18n.translate({
                        id: 'aur.grid.removeRow',
                        parameters: { row: label },
                    }),
                    enabled: !blocked,
                });
            if (grid.ordered && grid.allowReorder) {
                actions.push(
                    {
                        id: 'move-up',
                        caption: this.i18n.translate({ id: 'aur.grid.moveUp' }),
                        label: this.i18n.translate({
                            id: 'aur.grid.moveUpRow',
                            parameters: { row: label },
                        }),
                        enabled: !blocked && index > 0,
                    },
                    {
                        id: 'move-down',
                        caption: this.i18n.translate({ id: 'aur.grid.moveDown' }),
                        label: this.i18n.translate({
                            id: 'aur.grid.moveDownRow',
                            parameters: { row: label },
                        }),
                        enabled: !blocked && index < grid.rows.length - 1,
                    },
                );
            }
        }
        if (!actions.length) return undefined;
        const owner = this.businessActionOwner();
        const id = [grid.id, formPathKey(grid.path), key ?? null];
        return {
            id: JSON.stringify(owner ? [owner.scope, id] : id),
            label,
            viewKey: this.actionViewKey(),
            bindingIdentities: [grid.editingIdentity, grid.rows[index]?.editingIdentity],
            // Only neighbours relevant to move-up/down, not a row-sized copy per outlet.
            viewIdentities:
                index >= 0 && grid.ordered && grid.allowReorder
                    ? [
                          grid.rows[index - 1]?.editingIdentity,
                          grid.rows[index + 1]?.editingIdentity,
                          grid.rows[index + 2]?.editingIdentity,
                      ]
                    : [],
            actions,
        };
    };
    protected requestDetailAction(key: string | undefined, id: DetailActionId): void {
        if (
            !this.detailActionsState(key)?.actions.some(
                (action) => action.id === id && action.enabled,
            )
        )
            return;
        if (key === undefined) {
            if (id === 'add') this.add();
            return;
        }
        if (id === 'remove') this.remove(key);
        else if (id === 'move-up') this.step(key, -1);
        else if (id === 'move-down') this.step(key, 1);
    }
    private readonly root = inject<ElementRef<HTMLElement>>(ElementRef, { optional: true });
    protected readonly cellFocus = new DetailGridCellFocusRegistry();
    private readonly detailBody = viewChild(DetailGridBodyOutlet);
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
            return this.detailBody()?.focusRegion() ?? false;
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
        for (const candidate of column ? [column] : this.grid().columns) {
            if (this.cell(entry, candidate).disabled) continue;
            if (this.cellFocus.focus(this.fragmentKey(entry, candidate))) return true;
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
        if (!this.structuralOwnerCurrent()) return;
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
        if (!this.structuralOwnerCurrent()) return;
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
            readOnly: column.displayOnly === true || this.structuralBlocked() || options?.readOnly,
            disabled: this.grid().disabled || options?.disabled,
            describedBy: [
                ...(options?.describedBy ?? []),
                ...(this.rowMessage(row) ? [this.messageId(row.key)] : []),
            ],
        };
    }
    page(key: string, field: string, direction: ChoicePageDirection): void {
        if (!this.structuralOwnerCurrent()) return;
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
        if (!this.structuralOwnerCurrent()) return;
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
        if (this.structuralOwnerCurrent() && !this.structuralBlocked() && this.grid().allowAdd)
            this.emit({ kind: 'add-row' });
    }
    messageId(key: string): string {
        return 'aur-row-message-' + encodeURIComponent(JSON.stringify([this.grid().id, key]));
    }
    step(key: string, direction: -1 | 1): void {
        if (!this.structuralOwnerCurrent()) return;
        const rows = this.grid().rows,
            index = rows.findIndex((row) => row.key === key);
        if (index < 0) throw new Error('Unknown grid row');
        if (index + direction < 0 || index + direction >= rows.length) return;
        this.move(key, direction === -1 ? rows[index - 1]!.key : (rows[index + 2]?.key ?? null));
    }
    remove(key: string): void {
        if (!this.structuralOwnerCurrent()) return;
        if (!this.grid().rows.some((row) => row.key === key)) throw new Error('Unknown grid row');
        if (!this.structuralBlocked() && this.grid().allowRemove)
            this.emit({ kind: 'remove-row', key });
    }
    move(key: string, before: string | null): void {
        if (!this.structuralOwnerCurrent()) return;
        const rows = this.grid().rows;
        if (
            !rows.some((row) => row.key === key) ||
            (before !== null && !rows.some((row) => row.key === before))
        )
            throw new Error('Unknown move target');
        if (
            !this.structuralBlocked() &&
            this.grid().ordered &&
            this.grid().allowReorder &&
            before !== key
        )
            this.emit({ kind: 'move-row', key, before });
    }
}
