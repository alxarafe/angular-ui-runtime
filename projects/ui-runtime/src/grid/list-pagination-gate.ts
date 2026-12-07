/** SPDX-License-Identifier: Apache-2.0 */
import type { ChoicePageDirection } from '../selector/choice-options.js';
import type { ListPaginationPresentationContext } from './list-pagination-presentation.js';

export interface ListPaginationState extends Omit<ListPaginationPresentationContext, 'request'> {
    /** Exact paging snapshot, excluding translated text. */
    readonly pageKey: string;
}
const token = () => Object.freeze({});
function enabled(state: ListPaginationState, direction: ChoicePageDirection): boolean {
    return direction === 'previous'
        ? state.previousEnabled
        : direction === 'next' && state.nextEnabled;
}

/** Presentation-local admission; all arithmetic, validation and emission remain in ListGrid. */
export class ListPaginationGate {
    private state?: ListPaginationState;
    private implementation?: unknown;
    private binding?: object;
    private mount?: object;
    private admission?: object;
    private destroyed = false;
    constructor(
        private readonly emit: (direction: ChoicePageDirection) => void,
        private readonly refresh: () => void,
    ) {}
    update(state: ListPaginationState | undefined, implementation: unknown) {
        if (this.destroyed || !state) {
            this.state = undefined;
            this.binding = undefined;
            this.mount = undefined;
            this.admission = undefined;
            return undefined;
        }
        const previous = this.state;
        if (!this.binding || previous?.id !== state.id) {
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
            previous?.pageKey !== state.pageKey ||
            previous?.previousEnabled !== state.previousEnabled ||
            previous?.nextEnabled !== state.nextEnabled
        )
            this.admission = token();
        this.state = { ...state };
        const binding = this.binding,
            mount = this.mount,
            admission = this.admission;
        const context: ListPaginationPresentationContext = Object.freeze({
            id: state.id,
            label: state.label,
            summary: state.summary,
            previousLabel: state.previousLabel,
            nextLabel: state.nextLabel,
            previousEnabled: state.previousEnabled,
            nextEnabled: state.nextEnabled,
            request: (direction: ChoicePageDirection) => {
                if (this.destroyed || !enabled(state, direction)) return false;
                this.refresh();
                if (this.admission !== admission || !this.state || !enabled(this.state, direction))
                    return false;
                this.emit(direction);
                return true;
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
