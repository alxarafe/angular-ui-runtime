/** SPDX-License-Identifier: Apache-2.0 */
import type { FormSectionPresentationContext } from './form-container-presentation.js';

export interface FormSectionState extends Omit<FormSectionPresentationContext, 'request'> {
    readonly active: boolean;
}
const token = () => Object.freeze({});
/** The form owns the collapsed state; this gate owns only presentation lifetime. */
export class FormSectionGate {
    private state?: FormSectionState;
    private implementation?: unknown;
    private mount?: object;
    private binding?: object;
    private admission?: object;
    private destroyed = false;
    constructor(
        private readonly change: (collapsed: boolean) => void,
        private readonly refresh: () => void,
    ) {}
    update(state: FormSectionState | undefined, implementation: unknown) {
        if (!state || this.destroyed) {
            this.state = undefined;
            this.mount = this.binding = this.admission = undefined;
            return undefined;
        }
        const previous = this.state;
        if (!this.binding || previous?.id !== state.id) {
            this.binding = token();
            this.mount = undefined;
        }
        if (!this.mount || this.implementation !== implementation) {
            this.mount = token();
            this.admission = undefined;
        }
        if (
            !this.admission ||
            previous?.active !== state.active ||
            previous?.collapsible !== state.collapsible
        )
            this.admission = token();
        this.implementation = implementation;
        this.state = state;
        const mount = this.mount,
            binding = this.binding,
            admission = this.admission;
        const { active, ...presentation } = state;
        const context: FormSectionPresentationContext = Object.freeze({
            ...presentation,
            request: (collapsed: boolean) => {
                if (
                    this.destroyed ||
                    typeof collapsed !== 'boolean' ||
                    !active ||
                    !state.collapsible
                )
                    return false;
                this.refresh();
                const current = this.state;
                if (
                    this.mount !== mount ||
                    this.admission !== admission ||
                    !current?.active ||
                    !current.collapsible
                )
                    return false;
                if (current.collapsed !== collapsed) this.change(collapsed);
                return true;
            },
        });
        return { mount, binding, context };
    }
    destroy(): void {
        this.destroyed = true;
        this.state = undefined;
        this.mount = this.binding = this.admission = undefined;
    }
}
