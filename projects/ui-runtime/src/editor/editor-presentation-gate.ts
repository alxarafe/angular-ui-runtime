/** SPDX-License-Identifier: Apache-2.0 */
import { EditorLifecycle, type EditorObservationIdentity } from './editor-lifecycle.js';
import {
    snapshotEditorContext,
    type EditorPresentationContext,
    type EditorObservation,
    type EditorObservationResult,
    type EditorSurfaceIdentity,
    type EditorSurface,
} from './editor-presentation.js';
import type { FieldRendererContext } from '../field-types/renderer-context.js';

interface SurfaceState {
    readonly lifecycle: EditorLifecycle;
    readonly stamp: EditorObservationIdentity;
    readonly surface: EditorSurface;
}
interface Projection {
    readonly source: EditorPresentationContext;
    readonly field: FieldRendererContext;
    readonly stamp: EditorObservationIdentity;
    readonly surfaces: ReadonlyMap<EditorSurfaceIdentity, SurfaceState>;
    readonly page: EditorObservationIdentity;
}
const rejected: EditorObservationResult = Object.freeze({ admitted: false, reconcile: 'surface' });
const protocol = (surface: EditorSurface) =>
    JSON.stringify([
        surface.kind,
        surface.role,
        surface.kind === 'text' ? surface.multiline : undefined,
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
        const selectionStamps = [...surfaces.values()]
            .filter((state) => state.surface.kind === 'selection')
            .map((state) => {
                let id = this.serials.get(state.stamp.surface);
                if (id === undefined) {
                    id = ++this.serial;
                    this.serials.set(state.stamp.surface, id);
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
        const projection = { source, field, stamp, surfaces, page };
        this.current = projection;
        return Object.freeze({
            identity: stamp,
            context: Object.freeze({
                ...source,
                observe: (observation: EditorObservation) => {
                    this.refresh();
                    return this.observe(projection, observation);
                },
            }),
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
