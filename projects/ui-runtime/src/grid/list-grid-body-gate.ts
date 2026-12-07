/** SPDX-License-Identifier: Apache-2.0 */
import type {
    ListGridBodyFocusTarget,
    ListGridBodyIntent,
    ListGridBodyModel,
    ListGridBodyPresentationContext,
} from './list-grid-body.js';

export interface ListGridBodyState {
    readonly model: ListGridBodyModel;
    /** List identity, visible key order and page identity, supplied by the runtime. */
    readonly viewKey: string;
}
const token = () => Object.freeze({});
export function canFocusBody(model: ListGridBodyModel, target: ListGridBodyFocusTarget): boolean {
    if (target.kind === 'region') return true;
    return (
        !model.blocked &&
        model.rows.some((row) => row.key === target.key) &&
        (target.kind === 'activation'
            ? model.selectable
            : (target.kind === 'row' || target.kind === 'selection') && model.multiple)
    );
}
function admissible(model: ListGridBodyModel, intent: ListGridBodyIntent): boolean {
    if (!intent || typeof intent !== 'object' || model.blocked) return false;
    if (intent.kind === 'step') {
        const target = intent.target;
        return (
            !!target &&
            model.multiple &&
            (target.direction === 'previous' || target.direction === 'next') &&
            (target.kind === 'row' ||
                target.kind === 'selection' ||
                target.kind === 'activation') &&
            canFocusBody(model, target)
        );
    }
    if (!model.rows.some((row) => row.key === intent.key)) return false;
    if (intent.kind === 'activate') return model.selectable;
    if (intent.kind === 'range') return model.multiple;
    return intent.kind === 'select' && model.multiple && typeof intent.selected === 'boolean';
}

/** Retire callbacks without remounting an unchanged presentation on ordinary data refresh. */
export class ListGridBodyGate {
    private state?: ListGridBodyState;
    private implementation?: unknown;
    private binding?: object;
    private mount?: object;
    private admission?: object;
    private destroyed = false;
    constructor(
        private readonly emit: (intent: ListGridBodyIntent) => void,
        private readonly refresh: () => void,
    ) {}
    update(state: ListGridBodyState, implementation: unknown) {
        if (this.destroyed) return undefined;
        const previous = this.state;
        if (!this.binding || previous?.model.id !== state.model.id) {
            this.binding = token();
            this.mount = undefined;
        }
        if (!this.mount || implementation !== this.implementation) {
            this.mount = token();
            this.admission = undefined;
            this.implementation = implementation;
        }
        if (
            !this.admission ||
            previous?.viewKey !== state.viewKey ||
            previous?.model.blocked !== state.model.blocked ||
            previous?.model.multiple !== state.model.multiple ||
            previous?.model.selectable !== state.model.selectable
        )
            this.admission = token();
        this.state = state;
        const binding = this.binding,
            mount = this.mount,
            admission = this.admission;
        const model = state.model;
        const context: ListGridBodyPresentationContext = Object.freeze({
            ...model,
            request: (intent: ListGridBodyIntent) => {
                if (this.destroyed || !admissible(model, intent)) return false;
                this.refresh();
                if (
                    this.admission !== admission ||
                    !this.state ||
                    !admissible(this.state.model, intent)
                )
                    return false;
                this.emit(intent);
                return true;
            },
            selected: (key: string) => {
                if (this.destroyed) return false;
                this.refresh();
                return (
                    this.mount === mount &&
                    !!this.state?.model.rows.find((row) => row.key === key)?.selected
                );
            },
        });
        return { binding, mount, context };
    }
    destroy(): void {
        this.destroyed = true;
        this.state = undefined;
        this.binding = undefined;
        this.mount = undefined;
        this.admission = undefined;
    }
}
