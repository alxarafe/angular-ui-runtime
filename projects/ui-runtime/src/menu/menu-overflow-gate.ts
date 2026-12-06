/** SPDX-License-Identifier: Apache-2.0 */
import type { MenuOverflowPresentationContext } from './menu-overflow-presentation.js';

export type MenuOverflowState = Omit<MenuOverflowPresentationContext, 'request'>;

/** Only interaction lifetime is stored here. The shell owns open/count. */
export class MenuOverflowGate {
    private implementation?: unknown;
    private mount?: object;
    private state?: MenuOverflowState;
    private destroyed = false;
    constructor(
        private readonly change: (open: boolean) => void,
        private readonly refresh: () => void,
    ) {}
    update(state: MenuOverflowState, implementation: unknown) {
        if (this.destroyed || !state.count) {
            this.mount = undefined;
            this.state = undefined;
            return undefined;
        }
        if (!this.mount || this.implementation !== implementation) this.mount = Object.freeze({});
        this.implementation = implementation;
        this.state = state;
        const mount = this.mount;
        const context: MenuOverflowPresentationContext = Object.freeze({
            ...state,
            request: (open: boolean) => {
                if (this.destroyed || typeof open !== 'boolean') return false;
                this.refresh();
                if (this.mount !== mount || !this.state?.count) return false;
                if (open !== this.state.open) this.change(open);
                return true;
            },
        });
        return { mount, context };
    }
    destroy(): void {
        this.destroyed = true;
        this.mount = undefined;
        this.state = undefined;
    }
}
