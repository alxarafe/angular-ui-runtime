/** SPDX-License-Identifier: Apache-2.0 */
import type { FieldRendererContext } from '../field-types/renderer-context.js';
import { editorIdentityCurrent } from './document-editor-lifetime.js';

/** Distinct reference tokens; counters, values and context references are not identities. */
export interface EditorObservationIdentity {
    readonly binding: object;
    readonly mount: object;
    readonly surface: object;
}
const token = () => Object.freeze({});

/** Semantic inputs only. Labels, feedback, language and ordinary input revisions are excluded. */
export function editorSurfaceKey(context: FieldRendererContext): string {
    const page = context.selector;
    const request = context.control;
    return JSON.stringify([
        context.documentInput === undefined ? 'scalar' : 'lossless',
        page
            ? [
                  page.options.map((option) => option.value),
                  page.current?.value,
                  page.previous,
                  page.next,
                  !!page.busy,
              ]
            : context.choices,
        request
            ? [
                  request.domain.semantic,
                  request.domain.values,
                  Object.entries(request.presentation ?? {}).sort(([a], [b]) => a.localeCompare(b)),
              ]
            : null,
    ]);
}

/** Host-local lifecycle, also usable by future presentation callbacks captured at origin. */
export class EditorLifecycle {
    private bindingSource?: object;
    private target?: string;
    private implementation?: unknown;
    private surfaceKey?: string;
    private identity?: EditorObservationIdentity;
    private readonly manual = token();
    private destroyed = false;

    update(
        context: FieldRendererContext,
        target: string,
        implementation: unknown,
        surfaceKey = editorSurfaceKey(context),
    ): EditorObservationIdentity {
        const source = context.editingIdentity ?? this.manual;
        const bindingChanged = source !== this.bindingSource || target !== this.target;
        const mountChanged = bindingChanged || implementation !== this.implementation;
        const surfaceChanged = mountChanged || surfaceKey !== this.surfaceKey;
        if (!this.identity || surfaceChanged)
            this.identity = Object.freeze({
                binding: bindingChanged || !this.identity ? token() : this.identity.binding,
                mount: mountChanged || !this.identity ? token() : this.identity.mount,
                surface: token(),
            });
        this.bindingSource = source;
        this.target = target;
        this.implementation = implementation;
        this.surfaceKey = surfaceKey;
        return this.identity;
    }

    accepts(
        captured: EditorObservationIdentity,
        current: EditorObservationIdentity,
        context: FieldRendererContext,
        surface = true,
    ): boolean {
        return (
            !this.destroyed &&
            editorIdentityCurrent(context.editingIdentity) &&
            captured.binding === current.binding &&
            captured.mount === current.mount &&
            (!surface || captured.surface === current.surface)
        );
    }

    destroy(): void {
        this.destroyed = true;
    }
}
