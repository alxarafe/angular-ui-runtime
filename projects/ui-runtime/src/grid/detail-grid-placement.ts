/** SPDX-License-Identifier: Apache-2.0 */
import {
    Directive,
    ViewContainerRef,
    inject,
    input,
    type OnChanges,
    type OnDestroy,
    type TemplateRef,
} from '@angular/core';
import type { DetailGridFragmentContext, DetailGridFragments } from './detail-grid-fragments.js';
import type { DetailGridBodyContext, DetailGridPlacement } from './detail-grid-body.js';

interface FragmentSpec {
    readonly key: string;
    readonly context: DetailGridFragmentContext;
}
export interface DetailGridBodyState {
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
    readonly rows: readonly {
        readonly key: string;
        readonly label: string;
        readonly cells: readonly (FragmentSpec & { readonly columnId: string })[];
        readonly actions: FragmentSpec;
    }[];
}
interface PlacementEntry extends FragmentSpec {
    readonly template: TemplateRef<DetailGridFragmentContext>;
}

/** Internal authority scoped to one structural component mount. */
export class DetailGridPlacementSession {
    private entries = new Map<DetailGridPlacement, PlacementEntry>();
    private readonly claims = new Map<string, ViewContainerRef>();
    private retired = false;
    private expected = new Set<string>();
    private dirty = true;
    constructor(private readonly fragments: DetailGridFragments) {}

    project(
        state: DetailGridBodyState,
        cell: TemplateRef<DetailGridFragmentContext>,
        row: TemplateRef<DetailGridFragmentContext>,
    ): DetailGridBodyContext {
        if (this.retired) throw new Error('Retired detail grid placement session');
        const entries = new Map<DetailGridPlacement, PlacementEntry>();
        const expected = new Set<string>();
        const issue = (
            spec: FragmentSpec,
            template: TemplateRef<DetailGridFragmentContext>,
        ): DetailGridPlacement => {
            if (expected.has(spec.key)) throw new Error('Duplicate detail grid placement identity');
            expected.add(spec.key);
            const placement = Object.freeze({ id: spec.key });
            entries.set(placement, { ...spec, template });
            return placement;
        };
        const context = Object.freeze({
            id: state.id,
            label: state.label,
            describedBy: state.describedBy,
            emptyLabel: state.emptyLabel,
            actionsLabel: state.actionsLabel,
            columns: Object.freeze(
                state.columns.map(({ id, label, numeric }) =>
                    Object.freeze({ id, label, ...(numeric !== undefined ? { numeric } : {}) }),
                ),
            ),
            rows: Object.freeze(
                state.rows.map((item) =>
                    Object.freeze({
                        key: item.key,
                        label: item.label,
                        cells: Object.freeze(
                            item.cells.map((spec) =>
                                Object.freeze({
                                    columnId: spec.columnId,
                                    placement: issue(spec, cell),
                                }),
                            ),
                        ),
                        actions: issue(item.actions, row),
                    }),
                ),
            ),
        });
        this.entries = entries;
        this.expected = expected;
        this.dirty = true;
        return context;
    }

    claim(placement: DetailGridPlacement, target: ViewContainerRef): string {
        const entry = this.entries.get(placement);
        if (this.retired || !entry) throw new Error('Invalid or retired detail grid placement');
        const previous = this.claims.get(entry.key);
        if (previous && previous !== target) throw new Error('Duplicate detail grid placement');
        this.fragments.mount(entry.key, entry.template, entry.context, target);
        this.claims.set(entry.key, target);
        this.dirty = true;
        return entry.key;
    }

    release(key: string, target: ViewContainerRef): void {
        if (this.retired || this.claims.get(key) !== target) return;
        this.claims.delete(key);
        this.dirty = true;
        this.fragments.release(key, target);
    }

    assertComplete(): void {
        if (this.retired || !this.dirty) return;
        if (
            this.claims.size !== this.expected.size ||
            [...this.expected].some((key) => !this.claims.has(key))
        )
            throw new Error('Incomplete detail grid placements');
        this.dirty = false;
    }

    /** The outlet parks the runtime views before retiring their presentation. */
    retire(): void {
        this.retired = true;
        this.entries.clear();
        this.claims.clear();
        this.expected.clear();
    }
}

/** Place exactly one current host-owned fragment; never create or interpret its editor. */
@Directive({ selector: '[aurDetailGridPlacement]', standalone: true })
export class AurDetailGridPlacement implements OnChanges, OnDestroy {
    readonly aurDetailGridPlacement = input.required<DetailGridPlacement>();
    private readonly target = inject(ViewContainerRef);
    private readonly session = inject(DetailGridPlacementSession);
    private key?: string;

    ngOnChanges(): void {
        const placement = this.aurDetailGridPlacement();
        if (this.key !== undefined && this.key !== placement.id) {
            this.session.release(this.key, this.target);
            this.key = undefined;
        }
        this.key = this.session.claim(placement, this.target);
    }

    ngOnDestroy(): void {
        if (this.key !== undefined) this.session.release(this.key, this.target);
    }
}
