/** SPDX-License-Identifier: Apache-2.0 */
import type {
    DetailActionId,
    DetailActionsPresentationContext,
} from './detail-actions-presentation.js';

export interface DetailActionsState extends Omit<DetailActionsPresentationContext, 'request'> {
    /** Ordered row identities; a move must not be interpreted on a different row order. */
    readonly viewKey: string;
}
const token = () => Object.freeze({});
function enabled(state: DetailActionsState, id: DetailActionId): boolean {
    return state.actions.some((action) => action.id === id && action.enabled);
}

/** A per-outlet admission lifetime, independent of data ownership and event semantics. */
export class DetailActionsGate {
    private state?: DetailActionsState;
    private implementation?: unknown;
    private binding?: object;
    private mount?: object;
    private admission?: object;
    private signature?: string;
    private destroyed = false;
    constructor(
        private readonly emit: (id: DetailActionId) => void,
        private readonly refresh: () => void,
    ) {}
    update(state: DetailActionsState | undefined, implementation: unknown) {
        if (this.destroyed || !state) {
            this.state = undefined;
            this.binding = undefined;
            this.mount = undefined;
            this.admission = undefined;
            this.signature = undefined;
            return undefined;
        }
        if (!this.binding || this.state?.id !== state.id) {
            this.binding = token();
            this.mount = undefined;
        }
        if (!this.mount || implementation !== this.implementation) {
            this.mount = token();
            this.admission = undefined;
            this.implementation = implementation;
        }
        const signature = JSON.stringify(state.actions.map(({ id, enabled }) => [id, enabled]));
        if (
            !this.admission ||
            this.state?.viewKey !== state.viewKey ||
            this.signature !== signature
        )
            this.admission = token();
        this.signature = signature;
        const snapshot: DetailActionsState = Object.freeze({
            ...state,
            actions: Object.freeze(state.actions.map((action) => Object.freeze({ ...action }))),
        });
        this.state = snapshot;
        const admission = this.admission;
        const context: DetailActionsPresentationContext = Object.freeze({
            id: snapshot.id,
            label: snapshot.label,
            actions: snapshot.actions,
            request: (id: DetailActionId) => {
                if (this.destroyed || !enabled(snapshot, id)) return false;
                this.refresh();
                if (this.admission !== admission || !this.state || !enabled(this.state, id))
                    return false;
                this.emit(id);
                return true;
            },
        });
        return { binding: this.binding, mount: this.mount, context };
    }
    destroy(): void {
        this.destroyed = true;
        this.state = undefined;
        this.binding = undefined;
        this.mount = undefined;
        this.admission = undefined;
        this.signature = undefined;
    }
}
