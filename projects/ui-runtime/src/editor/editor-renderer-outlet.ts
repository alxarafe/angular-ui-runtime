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
import { isEditorRendererAttachment } from './editor-presentation.js';
import { editorRendererEpoch } from './editor-presentation-gate.js';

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
    private epoch?: object;
    constructor() {
        inject(DestroyRef).onDestroy(() => this.release());
        effect(() => {
            const target = this.target();
            if (!target) return;
            const context = this.context();
            const surface = context.surfaces.find(
                (item) => item.identity === this.surface().identity && item.kind === 'renderer',
            );
            if (!surface || surface.kind !== 'renderer')
                throw new Error('Renderer surface does not belong to this editor');
            const epoch = editorRendererEpoch(context, surface.identity);
            if (
                context.binding !== this.binding ||
                surface.identity !== this.identity ||
                epoch !== this.epoch
            ) {
                this.release();
                target.clear();
                if (!context.attachRenderer) throw new Error('Missing host renderer attachment');
                const attachment = context.attachRenderer(target, surface);
                if (!isEditorRendererAttachment(attachment)) {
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
                this.epoch = epoch;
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
        this.epoch = undefined;
        attachment?.destroy();
    }
}
