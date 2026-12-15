/** SPDX-License-Identifier: Apache-2.0 */
import type { EditorBindingIdentity } from '../editor/editor-identity.js';
import {
    editorIdentitiesCurrent,
    sameEditorIdentities,
} from '../editor/document-editor-lifetime.js';
import type {
    DetailActionId,
    DetailActionsPresentationContext,
} from './detail-actions-presentation.js';

export interface DetailActionsState extends Omit<DetailActionsPresentationContext, 'request'> {
    /** Ordered row identities; a move must not be interpreted on a different row order. */
    readonly viewKey: string;
    readonly bindingIdentities?: readonly (EditorBindingIdentity | undefined)[];
    readonly viewIdentities?: readonly (EditorBindingIdentity | undefined)[];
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
        if (
            this.destroyed ||
            !state ||
            !editorIdentitiesCurrent(state.bindingIdentities) ||
            !editorIdentitiesCurrent(state.viewIdentities)
        ) {
            this.state = undefined;
            this.binding = undefined;
            this.mount = undefined;
            this.admission = undefined;
            this.signature = undefined;
            return undefined;
        }
        if (
            !this.binding ||
            this.state?.id !== state.id ||
            !sameEditorIdentities(this.state?.bindingIdentities, state.bindingIdentities)
        ) {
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
            !sameEditorIdentities(this.state?.viewIdentities, state.viewIdentities) ||
            this.signature !== signature
        )
            this.admission = token();
        this.signature = signature;
        const snapshot: DetailActionsState = Object.freeze({
            ...state,
            bindingIdentities:
                state.bindingIdentities && Object.freeze([...state.bindingIdentities]),
            viewIdentities: state.viewIdentities && Object.freeze([...state.viewIdentities]),
            actions: Object.freeze(state.actions.map((action) => Object.freeze({ ...action }))),
        });
        this.state = snapshot;
        const admission = this.admission;
        const context: DetailActionsPresentationContext = Object.freeze({
            id: snapshot.id,
            label: snapshot.label,
            actions: snapshot.actions,
            request: (id: DetailActionId) => {
                if (
                    this.destroyed ||
                    !enabled(snapshot, id) ||
                    !editorIdentitiesCurrent(snapshot.bindingIdentities) ||
                    !editorIdentitiesCurrent(snapshot.viewIdentities)
                )
                    return false;
                this.refresh();
                if (
                    this.admission !== admission ||
                    !this.state ||
                    !editorIdentitiesCurrent(snapshot.bindingIdentities) ||
                    !editorIdentitiesCurrent(snapshot.viewIdentities) ||
                    !enabled(this.state, id)
                )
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
