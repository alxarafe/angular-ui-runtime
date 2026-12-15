/** SPDX-License-Identifier: Apache-2.0 */
import type { Injector, Type, ViewContainerRef } from '@angular/core';
import { captureRetainedFocus } from './retained-focus.js';

/** Retain the already owned presentation root when only an optional outer frame changes. */
export class RetainedPresentationFrame {
    private component?: Type<unknown>;
    private node?: HTMLElement;

    update(
        component: Type<unknown> | undefined,
        node: HTMLElement,
        owner: ViewContainerRef,
        target: ViewContainerRef,
        injector: Injector,
    ): void {
        if (component === this.component && node === this.node) return;
        if (!component && !this.component) return;
        const restore = captureRetainedFocus(owner, [node], injector);
        this.release(owner, target);
        if (component) {
            target.createComponent(component, { projectableNodes: [[node]] });
            this.component = component;
            this.node = node;
        }
        restore();
    }

    /** Return the projected root before destroying its frame. The original owner destroys it. */
    release(owner: ViewContainerRef, target: ViewContainerRef): void {
        if (!this.component) return;
        const anchor = owner.element.nativeElement as Node;
        if (this.node && anchor.parentNode) anchor.parentNode.insertBefore(this.node, anchor);
        target.clear();
        this.component = undefined;
        this.node = undefined;
    }
}
