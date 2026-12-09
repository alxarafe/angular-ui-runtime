import { editorHostPageEpochs } from './editor-host-epochs.js';
/** SPDX-License-Identifier: Apache-2.0 */
import { EditorLifecycle, type EditorObservationIdentity } from './editor-lifecycle.js';
import type { ViewContainerRef } from '@angular/core';
import {
    snapshotEditorContext,
    isEditorRendererAttachment,
    type EditorPresentationContext,
    type EditorObservation,
    type EditorObservationResult,
    type EditorSurfaceIdentity,
    type EditorSurface,
    type EditorRendererSurface,
    type EditorRendererAttachment,
} from './editor-presentation.js';
import type { FieldRendererContext } from '../field-types/renderer-context.js';

interface SurfaceState {
    readonly lifecycle: EditorLifecycle;
    readonly stamp: EditorObservationIdentity;
    readonly surface: EditorSurface;
}
interface Projection {
    readonly source: EditorPresentationContext;
    readonly context: EditorPresentationContext;
    readonly field: FieldRendererContext;
    readonly stamp: EditorObservationIdentity;
    readonly surfaces: ReadonlyMap<EditorSurfaceIdentity, SurfaceState>;
    readonly page: EditorObservationIdentity;
}
const rejected: EditorObservationResult = Object.freeze({ admitted: false, reconcile: 'surface' });
// Private capability provenance, not another renderer registry or mutable document projection.
const rendererEpochs = new WeakMap<
    NonNullable<EditorPresentationContext['attachRenderer']>,
    ReadonlyMap<EditorSurfaceIdentity, object>
>();
export function editorRendererEpoch(
    context: EditorPresentationContext,
    surface: EditorSurfaceIdentity,
): object | undefined {
    return context.attachRenderer
        ? rendererEpochs.get(context.attachRenderer)?.get(surface)
        : undefined;
}
// Capture the outlet's existing origin guard while the functional host mounts a renderer.
// Delegated scalar outputs must use it too, before physical Angular destruction.
const rendererAdmissions = new WeakMap<ViewContainerRef, () => boolean>();
export function captureEditorRendererAdmission(target: ViewContainerRef): () => boolean {
    return rendererAdmissions.get(target) ?? (() => true);
}
const protocol = (surface: EditorSurface) =>
    JSON.stringify([
        surface.kind,
        surface.role,
        surface.kind === 'text'
            ? [
                  surface.multiline,
                  surface.money?.currency,
                  surface.money?.scale,
                  surface.money?.decimalSeparator ?? '.',
                  surface.numeric?.kind,
                  surface.numeric?.decimalSeparator,
                  surface.numeric?.unit,
              ]
            : undefined,
        surface.kind === 'selection'
            ? surface.options.map((option) => [option.token, option.disabled])
            : undefined,
        surface.kind === 'native'
            ? [surface.type, surface.min, surface.max, surface.step]
            : undefined,
    ]);

/** Admission for controlled presentation observations only; never edits or validates a document. */
export class EditorPresentationGate {
    private readonly lifecycle = new EditorLifecycle();
    private readonly pageLifecycle = new EditorLifecycle();
    private current?: Projection;
    private readonly serials = new WeakMap<object, number>();
    private serial = 0;
    constructor(
        private readonly reconcile: (surface: EditorSurfaceIdentity) => void,
        private readonly refresh: () => void = () => {},
    ) {}

    update(
        context: EditorPresentationContext,
        implementation: unknown,
    ): {
        readonly context: EditorPresentationContext;
        readonly identity: EditorObservationIdentity;
    } {
        const source = snapshotEditorContext(context);
        const field: FieldRendererContext = {
            id: source.key,
            label: '',
            value: '',
            editingIdentity: source.binding,
            ...(source.channel === 'lossless'
                ? { documentInput: { kind: 'absent' as const } }
                : {}),
        };
        const stamp = this.lifecycle.update(field, source.key, implementation, source.channel);
        const surfaces = new Map<EditorSurfaceIdentity, SurfaceState>();
        for (const surface of source.surfaces) {
            const lifecycle =
                this.current?.surfaces.get(surface.identity)?.lifecycle ?? new EditorLifecycle();
            surfaces.set(surface.identity, {
                surface,
                lifecycle,
                stamp: lifecycle.update(
                    field,
                    surface.access.id,
                    implementation,
                    protocol(surface),
                ),
            });
        }
        for (const [identity, state] of this.current?.surfaces ?? [])
            if (!surfaces.has(identity)) state.lifecycle.destroy();
        const pageStamps = [...surfaces.values()]
            .filter((state) => state.surface.kind === 'selection')
            .map((state) => state.stamp.surface);
        const hostPageEpoch = editorHostPageEpochs.get(context);
        if (hostPageEpoch) pageStamps.push(hostPageEpoch);
        const selectionStamps = pageStamps.map((stamp) => {
            let id = this.serials.get(stamp);
            if (id === undefined) {
                id = ++this.serial;
                this.serials.set(stamp, id);
            }
            return id;
        });
        const page = this.pageLifecycle.update(
            field,
            'page',
            implementation,
            JSON.stringify([
                source.paging
                    ? [source.paging.previous, source.paging.next, source.paging.busy]
                    : null,
                selectionStamps,
            ]),
        );
        let projection: Projection;
        const exposed: EditorPresentationContext = Object.freeze({
            ...source,
            observe: (observation: EditorObservation) => {
                this.refresh();
                return this.observe(projection, observation);
            },
            ...(source.attachRenderer
                ? {
                      attachRenderer: (target: ViewContainerRef, surface: EditorRendererSurface) =>
                          this.attach(projection, target, surface),
                  }
                : {}),
        });
        projection = { source, context: exposed, field, stamp, surfaces, page };
        if (exposed.attachRenderer)
            rendererEpochs.set(
                exposed.attachRenderer,
                new Map(
                    [...surfaces].map(([identity, state]) => [
                        identity,
                        this.current?.stamp === stamp &&
                        this.current.surfaces.get(identity)?.stamp === state.stamp
                            ? (editorRendererEpoch(this.current.context, identity) ??
                              Object.freeze({}))
                            : Object.freeze({}),
                    ]),
                ),
            );
        this.current = projection;
        return Object.freeze({ identity: stamp, context: exposed });
    }
    /** A presentation supplies only an identity selector, never authoritative access data. */
    private renderer(origin: Projection, identity: EditorSurfaceIdentity) {
        const current = this.current!;
        const old = origin.surfaces.get(identity),
            now = current.surfaces.get(identity);
        if (
            !this.lifecycle.accepts(origin.stamp, current.stamp, current.field) ||
            !old ||
            !now ||
            now.surface.kind !== 'renderer' ||
            !now.lifecycle.accepts(old.stamp, now.stamp, current.field)
        )
            return undefined;
        return { context: current.context, source: current.source, surface: now.surface };
    }
    private attach(
        origin: Projection,
        target: ViewContainerRef,
        candidate: EditorRendererSurface,
    ): EditorRendererAttachment {
        this.refresh();
        const initial =
            candidate?.kind === 'renderer' ? this.renderer(origin, candidate.identity) : undefined;
        if (!initial?.source.attachRenderer)
            throw new Error('Retired or unknown editor renderer surface');
        let destroyed = false;
        const current = () => {
            this.refresh();
            return destroyed ? undefined : this.renderer(origin, initial.surface.identity);
        };
        const previousAdmission = rendererAdmissions.get(target);
        rendererAdmissions.set(target, () => !!current());
        let resource: EditorRendererAttachment;
        try {
            resource = initial.source.attachRenderer(target, initial.surface);
        } finally {
            if (previousAdmission) rendererAdmissions.set(target, previousAdmission);
            else rendererAdmissions.delete(target);
        }
        if (!isEditorRendererAttachment(resource)) {
            try {
                if (typeof resource?.destroy === 'function') resource.destroy();
            } finally {
                target.clear();
            }
            throw new Error('Invalid host renderer attachment');
        }
        const update = () => {
            const latest = current();
            if (latest) resource.update(latest.context, latest.surface);
            return latest;
        };
        return Object.freeze({
            // Ignore caller projections: the functional host receives canonical current data.
            update: () => {
                update();
            },
            focus: () => {
                const latest = update();
                return !!latest && !latest.surface.access.disabled && resource.focus() === true;
            },
            active: () => !!current() && resource.active() === true,
            reconcile: () => {
                if (update()) resource.reconcile();
            },
            destroy: () => {
                if (!destroyed) {
                    destroyed = true;
                    resource.destroy();
                }
            },
        });
    }
    private observe(origin: Projection, observation: EditorObservation): EditorObservationResult {
        const current = this.current!;
        if (!observation || !this.lifecycle.accepts(origin.stamp, current.stamp, current.field))
            return rejected;
        if (observation.kind === 'page') {
            const page = current.source.paging;
            if (
                !this.pageLifecycle.accepts(origin.page, current.page, current.field) ||
                !['previous', 'next'].includes(observation.direction) ||
                !page ||
                page.busy ||
                !page[observation.direction] ||
                current.source.surfaces.some((s) => s.access.disabled || s.access.readOnly)
            )
                return rejected;
        } else {
            const old = origin.surfaces.get(observation.surface),
                now = current.surfaces.get(observation.surface);
            if (!old || !now || !now.lifecycle.accepts(old.stamp, now.stamp, current.field)) {
                if (now) this.reconcile(now.surface.identity);
                return rejected;
            }
            const surface = now.surface;
            const shape =
                (observation.kind === 'text' &&
                    surface.kind === 'text' &&
                    typeof observation.text === 'string') ||
                (observation.kind === 'boolean' &&
                    surface.kind === 'boolean' &&
                    typeof observation.checked === 'boolean') ||
                (observation.kind === 'native-input' &&
                    surface.kind === 'native' &&
                    typeof observation.text === 'string') ||
                (observation.kind === 'selection' &&
                    surface.kind === 'selection' &&
                    typeof observation.token === 'string' &&
                    surface.options.some(
                        (option) => option.token === observation.token && !option.disabled,
                    ));
            if (
                !shape ||
                surface.access.disabled ||
                surface.access.readOnly ||
                current.source.paging?.busy
            ) {
                this.reconcile(surface.identity);
                return rejected;
            }
        }
        const result = current.source.observe(Object.freeze({ ...observation }));
        if (
            !result ||
            typeof result.admitted !== 'boolean' ||
            !['none', 'surface'].includes(result.reconcile)
        )
            throw new Error('Invalid editor observation result');
        if (result.reconcile === 'surface' && observation.kind !== 'page')
            this.reconcile(observation.surface);
        return Object.freeze({ admitted: result.admitted, reconcile: result.reconcile });
    }
    destroy(): void {
        this.lifecycle.destroy();
        this.pageLifecycle.destroy();
        for (const state of this.current?.surfaces.values() ?? []) state.lifecycle.destroy();
    }
}
