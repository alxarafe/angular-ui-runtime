/** SPDX-License-Identifier: Apache-2.0 */
import type { FormTabsPresentationContext } from './form-tabs-presentation.js';
export type FormTabsState = Omit<FormTabsPresentationContext, 'request'>;
const token = () => Object.freeze({});
/** The runtime owns tab selection and panels. The gate stores interaction lifetime only. */
export class FormTabsGate {
    private id?: string;
    private implementation?: unknown;
    private binding?: object;
    private mount?: object;
    private entries = new Map<string, object>();
    private destroyed = false;
    constructor(
        private readonly select: (id: string) => void,
        private readonly refresh: () => void,
    ) {}
    update(state: FormTabsState | undefined, implementation: unknown) {
        if (this.destroyed || !state?.tabs.length) {
            this.id = undefined;
            this.binding = this.mount = undefined;
            this.entries.clear();
            return undefined;
        }
        if (this.id !== state.id || !this.binding) {
            this.id = state.id;
            this.binding = token();
            this.mount = undefined;
        }
        if (!this.mount || this.implementation !== implementation) {
            this.mount = token();
            this.implementation = implementation;
            this.entries.clear();
        }
        const mount = this.mount,
            binding = this.binding;
        const entries = new Map(
            state.tabs.map((tab) => [tab.id, this.entries.get(tab.id) ?? token()]),
        );
        this.entries = entries;
        const context: FormTabsPresentationContext = Object.freeze({
            id: state.id,
            label: state.label,
            tabs: Object.freeze(state.tabs.map((tab) => Object.freeze({ ...tab }))),
            selectedTab: state.selectedTab,
            request: (id: string) => {
                if (this.destroyed || typeof id !== 'string' || !entries.has(id)) return false;
                this.refresh();
                if (this.mount !== mount || this.entries.get(id) !== entries.get(id)) return false;
                this.select(id);
                return true;
            },
        });
        return { mount, binding, context };
    }
    destroy(): void {
        this.destroyed = true;
        this.binding = this.mount = undefined;
        this.entries.clear();
    }
}
