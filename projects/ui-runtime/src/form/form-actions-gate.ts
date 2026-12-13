/** SPDX-License-Identifier: Apache-2.0 */
import type { ContextAction } from './form-definition.js';
import type { FormActionsPresentationContext } from './form-actions-presentation.js';

export interface FormActionsState {
    readonly id: string;
    readonly label: string;
    readonly active: boolean;
    readonly actions: readonly ContextAction[];
    /** Internal semantic identities, never projected into a presentation context. */
    readonly parameterKeys?: ReadonlyMap<string, string>;
}
interface ActionLifetime {
    readonly enabled: boolean;
    readonly token: object;
    readonly parameterKey: string | undefined;
}
const token = () => Object.freeze({});

/** Host-local admission only; never owns application actions, state or document data. */
export class FormActionsGate {
    private id?: string;
    private binding?: object;
    private mount?: object;
    private implementation?: unknown;
    private entries = new Map<string, ActionLifetime>();
    private destroyed = false;
    constructor(
        private readonly emit: (id: string) => void,
        private readonly refresh: () => void,
    ) {}
    update(state: FormActionsState | undefined, implementation: unknown) {
        if (this.destroyed || !state) {
            this.id = undefined;
            this.binding = undefined;
            this.mount = undefined;
            this.entries.clear();
            return undefined;
        }
        if (state.id !== this.id || !this.binding) {
            this.id = state.id;
            this.binding = token();
            this.mount = undefined;
        }
        if (!this.mount || implementation !== this.implementation) {
            this.mount = token();
            this.implementation = implementation;
            this.entries.clear();
        }
        const mount = this.mount,
            binding = this.binding;
        const entries = new Map<string, ActionLifetime>();
        const actions = Object.freeze(
            state.actions.map((action) => {
                const enabled = state.active && action.enabled;
                const previous = this.entries.get(action.id);
                const parameterKey = state.parameterKeys?.get(action.id);
                entries.set(
                    action.id,
                    previous &&
                        previous.enabled === enabled &&
                        previous.parameterKey === parameterKey
                        ? previous
                        : { enabled, parameterKey, token: token() },
                );
                return Object.freeze({
                    id: action.id,
                    label: action.label,
                    enabled,
                    ...(action.icon !== undefined ? { icon: action.icon } : {}),
                });
            }),
        );
        this.entries = entries;
        const context: FormActionsPresentationContext = Object.freeze({
            id: state.id,
            label: state.label,
            actions,
            request: (id: string) => {
                if (this.destroyed || typeof id !== 'string') return false;
                const captured = entries.get(id);
                if (!captured?.enabled) return false;
                this.refresh();
                const current = this.entries.get(id);
                if (this.mount !== mount || !current?.enabled || current.token !== captured.token)
                    return false;
                this.emit(id);
                return true;
            },
        });
        return { mount, binding, context };
    }
    destroy(): void {
        this.destroyed = true;
        this.mount = undefined;
        this.entries.clear();
    }
}
