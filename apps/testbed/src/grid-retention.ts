/** SPDX-License-Identifier: Apache-2.0 */
// Private feasibility probe. This is not a public grid presentation contract.
import {
    Component,
    Directive,
    DestroyRef,
    ElementRef,
    Injectable,
    TemplateRef,
    ViewContainerRef,
    afterNextRender,
    computed,
    inject,
    input,
    signal,
    viewChild,
    viewChildren,
    type EmbeddedViewRef,
} from '@angular/core';
import {
    AurEditorPresentationOutlet,
    createEditorBindingIdentity,
    createEditorSurfaceIdentity,
    type EditorPresentationContext,
} from '@alxarafe/ui-runtime';

@Injectable()
class Ledger {
    readonly created = signal(0);
    readonly destroyed = signal(0);
    readonly events = signal(0);
}

class Cell {
    readonly binding = createEditorBindingIdentity();
    readonly surface = createEditorSurfaceIdentity();
    readonly text;
    readonly id;
    readonly label;
    constructor(
        row: string,
        readonly column: 'quantity' | 'amount',
        private readonly ledger: Ledger,
    ) {
        this.id = `probe-${row}-${column}`;
        this.label = `${row} ${column}`;
        this.text = signal(
            column === 'quantity' ? '18446744073709551615' : '9223372036854775807.123456789',
        );
    }
    readonly context = computed<EditorPresentationContext>(() => ({
        key: this.column === 'quantity' ? 'field.INTEGER' : 'field.DECIMAL',
        binding: this.binding,
        channel: 'lossless',
        surfaces: [
            {
                kind: 'text',
                role: 'draft',
                identity: this.surface,
                access: {
                    id: this.id,
                    label: this.label,
                    describedBy: [],
                    invalid: false,
                    disabled: false,
                    readOnly: false,
                },
                text: this.text(),
                multiline: false,
            },
        ],
        observe: (event) => {
            if (event.kind !== 'text' || event.surface !== this.surface)
                return { admitted: false, reconcile: 'surface' };
            this.text.set(event.text);
            this.ledger.events.update((count) => count + 1);
            return { admitted: true, reconcile: 'none' };
        },
    }));
}
interface Row {
    readonly key: string;
    readonly cells: readonly Cell[];
}
interface CellViewContext {
    readonly $implicit: Cell;
}

@Component({
    selector: 'qa-retained-cell',
    imports: [AurEditorPresentationOutlet],
    template: '<aur-editor-presentation-outlet [context]="cell().context()" />',
    host: { '[attr.data-instance]': 'instance' },
    styles: [
        ':host{display:block;min-width:0}aur-editor-presentation-outlet{display:block;min-width:0}',
    ],
})
class RetainedCell {
    readonly cell = input.required<Cell>();
    readonly instance: number;
    constructor() {
        const ledger = inject(Ledger);
        this.instance = ledger.created() + 1;
        ledger.created.set(this.instance);
        inject(DestroyRef).onDestroy(() => ledger.destroyed.update((count) => count + 1));
    }
}

// A container anchor emits no element of its own inside native table cells.
@Directive({ selector: '[qaCellTarget]' })
class CellTarget {
    readonly key = input.required<string>({ alias: 'qaCellTarget' });
    readonly container = inject(ViewContainerRef);
}

@Component({
    imports: [CellTarget],
    template: `<div class="scroll">
        <table>
            <caption>
                Retained cells
            </caption>
            <thead>
                <tr>
                    <th scope="col">Row</th>
                    <th scope="col">Quantity</th>
                    <th scope="col">Amount</th>
                </tr>
            </thead>
            <tbody>
                @for (row of rows(); track row.key) {
                    <tr [attr.data-qa-row]="row.key">
                        <th scope="row">{{ row.key }}</th>
                        @for (cell of row.cells; track cell.id) {
                            <td><ng-container [qaCellTarget]="cell.id" /></td>
                        }
                    </tr>
                }
            </tbody>
        </table>
    </div>`,
    styles: [
        ':host{display:block;min-width:0}.scroll{overflow-x:auto;max-width:100%}td,th{padding:.5rem;border:1px solid currentColor}table{border-collapse:collapse}',
    ],
})
class TableLayout {
    readonly rows = input.required<readonly Row[]>();
    readonly targets = viewChildren(CellTarget);
}

@Component({
    imports: [CellTarget],
    template: `<section aria-label="Retained cell cards">
        @for (row of rows(); track row.key) {
            <article [attr.data-qa-row]="row.key">
                <h2>{{ row.key }}</h2>
                @for (cell of row.cells; track cell.id) {
                    <div><ng-container [qaCellTarget]="cell.id" /></div>
                }
            </article>
        }
    </section>`,
    styles: [
        ':host{display:block;min-width:0}article{display:grid;min-width:0;border:1px solid currentColor;padding:.5rem;gap:.5rem;margin:.5rem 0}article>div{min-width:0;overflow-x:auto}',
    ],
})
class CardLayout {
    readonly rows = input.required<readonly Row[]>();
    readonly targets = viewChildren(CellTarget);
}

interface MountedCell {
    readonly view: EmbeddedViewRef<CellViewContext>;
    readonly target: ViewContainerRef;
}

@Component({
    selector: 'qa-testbed',
    imports: [RetainedCell],
    providers: [Ledger],
    template: `<main class="theme-default">
        <h1>Retained grid cell feasibility</h1>
        <button type="button" (click)="render('table')">Table</button>
        <button type="button" (click)="render('cards')">Cards</button>
        <button type="button" (click)="reverse()">Reverse rows</button>
        <button type="button" (click)="removeA()">Remove row A</button>
        <button type="button" (click)="restoreA()">Restore row A</button>
        <button type="button" (click)="clear()">Clear rows</button>
        <ng-template #cell let-model><qa-retained-cell [cell]="model" /></ng-template>
        <ng-container #layout />
        <output data-testid="retention-lifetime"
            >{{ ledger.created() }}/{{ ledger.destroyed() }}</output
        >
        <output data-testid="retention-events">{{ ledger.events() }}</output>
    </main>`,
    styles: [
        ':host{display:block;min-width:0;padding:.5rem}main{min-width:0}button{font:inherit;margin:.25rem;max-width:100%}output{display:block}',
    ],
})
export class GridRetentionTestbed {
    readonly ledger = inject(Ledger);
    private readonly root = inject<ElementRef<HTMLElement>>(ElementRef);
    private readonly layout = viewChild.required('layout', { read: ViewContainerRef });
    private readonly cellTemplate = viewChild.required<TemplateRef<CellViewContext>>('cell');
    private rows: readonly Row[] = [this.row('A'), this.row('B')];
    private mode: 'table' | 'cards' = 'table';
    private mounted = new Map<string, MountedCell>();
    constructor() {
        afterNextRender(() => this.render('table'));
    }
    private row(key: string): Row {
        return {
            key,
            cells: [new Cell(key, 'quantity', this.ledger), new Cell(key, 'amount', this.ledger)],
        };
    }
    reverse(): void {
        this.rows = [...this.rows].reverse();
        this.render(this.mode);
    }
    removeA(): void {
        this.rows = this.rows.filter((row) => row.key !== 'A');
        this.render(this.mode);
    }
    restoreA(): void {
        if (this.rows.some((row) => row.key === 'A')) return;
        this.rows = [...this.rows, this.row('A')];
        this.render(this.mode);
    }
    clear(): void {
        this.rows = [];
        this.render(this.mode);
    }
    render(mode: 'table' | 'cards'): void {
        this.mode = mode;
        const document = this.root.nativeElement.ownerDocument;
        const candidate = document.activeElement as HTMLElement | null;
        const active =
            candidate &&
            [...this.mounted.values()].some(({ view }) =>
                view.rootNodes.some((node: Node) => node.contains(candidate)),
            )
                ? candidate
                : null;
        const text =
            active instanceof HTMLInputElement || active instanceof HTMLTextAreaElement
                ? active
                : undefined;
        const selection = text
            ? ([text.selectionStart, text.selectionEnd, text.selectionDirection] as const)
            : undefined;
        const cells = this.rows.flatMap((row) => row.cells);
        const wanted = new Set(cells.map((cell) => cell.id));
        const retained = new Map<string, EmbeddedViewRef<CellViewContext>>();
        // Detach every retained view before destroying its previous insertion container.
        for (const [id, entry] of this.mounted) {
            const index = entry.target.indexOf(entry.view);
            if (index < 0) throw new Error('Missing mounted cell');
            if (!wanted.has(id)) {
                entry.target.remove(index);
                continue;
            }
            // detach may return a new ViewRef for the same underlying embedded view.
            const detached = entry.target.detach(index) as EmbeddedViewRef<CellViewContext> | null;
            if (!detached) throw new Error('Lost retained cell ownership');
            retained.set(id, detached);
        }
        this.mounted.clear();
        const target = this.layout();
        try {
            target.clear();
            const layout = target.createComponent(mode === 'table' ? TableLayout : CardLayout);
            layout.setInput('rows', this.rows);
            layout.changeDetectorRef.detectChanges();
            const anchors = layout.instance.targets();
            const slots = new Map(anchors.map((anchor) => [anchor.key(), anchor.container]));
            if (
                slots.size !== cells.length ||
                anchors.length !== cells.length ||
                cells.some((cell) => !slots.has(cell.id))
            )
                throw new Error('Invalid cell target coverage');
            for (const cell of cells) {
                const container = slots.get(cell.id)!;
                const previous = retained.get(cell.id);
                const view = previous
                    ? (container.insert(previous) as EmbeddedViewRef<CellViewContext>)
                    : container.createEmbeddedView(this.cellTemplate(), { $implicit: cell });
                retained.delete(cell.id);
                this.mounted.set(cell.id, { view, target: container });
                view.detectChanges();
            }
        } finally {
            for (const view of retained.values()) view.destroy();
        }
        // Restore only the same surviving node, never a new row or an unrelated focus target.
        if (
            active &&
            active.isConnected &&
            this.root.nativeElement.contains(active) &&
            document.activeElement === document.body
        ) {
            active.focus({ preventScroll: true });
        }
        if (
            text &&
            document.activeElement === text &&
            selection &&
            selection[0] !== null &&
            selection[1] !== null
        ) {
            text.setSelectionRange(selection[0], selection[1], selection[2] ?? undefined);
        }
    }
}
