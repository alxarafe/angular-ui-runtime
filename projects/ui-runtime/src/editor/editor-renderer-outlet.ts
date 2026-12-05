/** SPDX-License-Identifier: Apache-2.0 */
import {
    Component,
    DestroyRef,
    ViewContainerRef,
    effect,
    inject,
    input,
    viewChild,
} from '@angular/core';
import type {
    EditorPresentationContext,
    EditorRendererSurface,
    EditorRendererAttachment,
} from './editor-presentation.js';

/** Projects a host-selected resource; never resolves a control or accepts a component override. */
@Component({
    selector: 'aur-editor-renderer-outlet',
    template: '<ng-container #target />',
    styles: [':host{display:contents}'],
})
export class AurEditorRendererOutlet {
    readonly context = input.required<EditorPresentationContext>();
    readonly surface = input.required<EditorRendererSurface>();
    private readonly target = viewChild('target', { read: ViewContainerRef });
    private attachment?: EditorRendererAttachment;
    private binding?: object;
    private identity?: object;
    constructor() {
        inject(DestroyRef).onDestroy(() => this.release());
        effect(() => {
            const target = this.target();
            if (!target) return;
            const context = this.context(),
                surface = this.surface();
            if (
                !context.surfaces.some(
                    (item) => item.identity === surface.identity && item.kind === 'renderer',
                )
            )
                throw new Error('Renderer surface does not belong to this editor');
            if (context.binding !== this.binding || surface.identity !== this.identity) {
                this.release();
                target.clear();
                if (!context.attachRenderer) throw new Error('Missing host renderer attachment');
                const attachment = context.attachRenderer(target, surface);
                if (
                    !attachment ||
                    ['update', 'focus', 'active', 'reconcile', 'destroy'].some(
                        (name) => typeof Reflect.get(attachment, name) !== 'function',
                    )
                ) {
                    try {
                        if (typeof attachment?.destroy === 'function') attachment.destroy();
                    } finally {
                        target.clear();
                    }
                    throw new Error('Invalid host renderer attachment');
                }
                this.attachment = attachment;
                this.binding = context.binding;
                this.identity = surface.identity;
            }
            this.attachment?.update(context, surface);
        });
    }
    focus(): boolean {
        return this.attachment?.focus() === true;
    }
    active(): boolean {
        return this.attachment?.active() === true;
    }
    reconcile(): void {
        this.attachment?.reconcile();
    }
    private release(): void {
        const attachment = this.attachment;
        this.attachment = undefined;
        this.binding = undefined;
        this.identity = undefined;
        attachment?.destroy();
    }
}
