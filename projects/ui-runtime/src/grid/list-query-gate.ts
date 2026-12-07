/** SPDX-License-Identifier: Apache-2.0 */
import type { ListQueryPresentationContext } from './list-query-presentation.js';

export interface ListQueryState {
    readonly id: string;
    /** Ordered input identities and renderer kinds, not values or labels. */
    readonly shape: string;
    readonly label: string;
    readonly applyLabel: string;
    readonly enabled: boolean;
}
const token = () => Object.freeze({});

/** Local lifetime admission. The grid still owns query values, validation and emission. */
export class ListQueryGate {
    private state?: ListQueryState;
    private implementation?: unknown;
    private binding?: object;
    private mount?: object;
    private admission?: object;
    private destroyed = false;
    constructor(
        private readonly emit: () => void,
        private readonly refresh: () => void,
    ) {}
    update(state: ListQueryState | undefined, implementation: unknown) {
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
            previous?.shape !== state.shape ||
            previous?.enabled !== state.enabled
        )
            this.admission = token();
        this.state = { ...state };
        const binding = this.binding,
            mount = this.mount,
            admission = this.admission;
        const context: ListQueryPresentationContext = Object.freeze({
            id: state.id,
            label: state.label,
            applyLabel: state.applyLabel,
            enabled: state.enabled,
            request: () => {
                if (this.destroyed || !state.enabled) return false;
                this.refresh();
                if (this.admission !== admission || !this.state?.enabled) return false;
                this.emit();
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
