/** SPDX-License-Identifier: Apache-2.0 */
import type { FieldRendererContext } from '../field-types/renderer-context.js';
import { EditorLifecycle, type EditorObservationIdentity } from './editor-lifecycle.js';
import type {
    PresenceAction,
    PresenceActionPresentation,
    PresencePresentationContext,
} from './presence-presentation.js';

const states = ['absent', 'null', 'draft', 'present', 'unknown'];
const actions = ['unset', 'set-null', 'empty-text'];
// Host-only provenance: scalar/lossless changes retire requests without changing
// the shared document binding or the resolved presentation implementation.
export const presenceHostChannels = new WeakMap<
    PresencePresentationContext,
    'scalar' | 'lossless'
>();

/** Snapshot display data, preserving only opaque identity and host callback references. */
export function snapshotPresenceContext(
    source: PresencePresentationContext,
): PresencePresentationContext {
    const access = source?.access;
    if (
        !source ||
        !source.binding ||
        typeof source.binding !== 'object' ||
        !access ||
        typeof access.id !== 'string' ||
        typeof access.label !== 'string' ||
        (access.compactLabel !== undefined && typeof access.compactLabel !== 'boolean') ||
        typeof access.invalid !== 'boolean' ||
        typeof access.disabled !== 'boolean' ||
        typeof access.readOnly !== 'boolean' ||
        !Array.isArray(access.describedBy) ||
        [...access.describedBy].some((id) => typeof id !== 'string') ||
        !states.includes(source.state) ||
        typeof source.stateLabel !== 'string' ||
        (source.compact !== undefined && typeof source.compact !== 'boolean') ||
        !Array.isArray(source.actions) ||
        (source.compact === true && source.actions.length > 1) ||
        typeof source.request !== 'function'
    )
        throw new Error('Invalid presence presentation context');
    const seen = new Set<PresenceAction>();
    const entries = Array.from(source.actions, (action: PresenceActionPresentation) => {
        if (
            !action ||
            !actions.includes(action.id) ||
            seen.has(action.id) ||
            typeof action.label !== 'string' ||
            typeof action.accessibleLabel !== 'string' ||
            typeof action.disabled !== 'boolean'
        )
            throw new Error('Invalid presence action');
        seen.add(action.id);
        return Object.freeze({
            id: action.id,
            label: action.label,
            accessibleLabel: action.accessibleLabel,
            disabled: action.disabled,
        });
    });
    return Object.freeze({
        binding: source.binding,
        access: Object.freeze({
            id: access.id,
            label: access.label,
            ...(access.compactLabel !== undefined ? { compactLabel: access.compactLabel } : {}),
            describedBy: Object.freeze([...access.describedBy]),
            invalid: access.invalid,
            disabled: access.disabled,
            readOnly: access.readOnly,
        }),
        state: source.state,
        stateLabel: source.stateLabel,
        ...(source.compact !== undefined ? { compact: source.compact } : {}),
        actions: Object.freeze(entries),
        request: source.request,
    });
}

interface ActionEpoch {
    readonly lifecycle: EditorLifecycle;
    readonly stamp: EditorObservationIdentity;
}
interface Projection {
    readonly source: PresencePresentationContext;
    readonly field: FieldRendererContext;
    readonly identity: EditorObservationIdentity;
    readonly epochs: ReadonlyMap<PresenceAction, ActionEpoch>;
}

/** Private guard for action observations only; never owns slots or validates values. */
export class PresencePresentationGate {
    private readonly lifecycle = new EditorLifecycle();
    private current?: Projection;
    private destroyed = false;
    constructor(
        private readonly reconcile: () => void,
        private readonly refresh: () => void = () => {},
    ) {}

    update(context: PresencePresentationContext, implementation: unknown) {
        const source = snapshotPresenceContext(context);
        const field: FieldRendererContext = {
            id: source.access.id,
            label: source.access.label,
            value: '',
            editingIdentity: source.binding,
        };
        const identity = this.lifecycle.update(
            field,
            field.id,
            implementation,
            presenceHostChannels.get(context) ?? 'presence',
        );
        const epochs = new Map<PresenceAction, ActionEpoch>();
        for (const action of source.actions) {
            const lifecycle =
                this.current?.epochs.get(action.id)?.lifecycle ?? new EditorLifecycle();
            const blocked = action.disabled || source.access.disabled || source.access.readOnly;
            epochs.set(action.id, {
                lifecycle,
                stamp: lifecycle.update(field, field.id, implementation, String(blocked)),
            });
        }
        for (const [action, epoch] of this.current?.epochs ?? [])
            if (!epochs.has(action)) epoch.lifecycle.destroy();
        const origin: Projection = { source, field, identity, epochs };
        this.current = origin;
        const exposed: PresencePresentationContext = Object.freeze({
            ...source,
            request: (action: PresenceAction) => {
                if (this.destroyed) return false;
                this.refresh();
                return this.request(origin, action);
            },
        });
        return Object.freeze({ identity, context: exposed });
    }

    private request(origin: Projection, action: PresenceAction): boolean {
        const current = this.current;
        if (
            this.destroyed ||
            !current ||
            !this.lifecycle.accepts(origin.identity, current.identity, current.field)
        )
            return false;
        const old = origin.epochs.get(action);
        const now = current.epochs.get(action);
        const available = current.source.actions.find((entry) => entry.id === action);
        if (
            !old ||
            !now ||
            !available ||
            !now.lifecycle.accepts(old.stamp, now.stamp, current.field) ||
            available.disabled ||
            current.source.access.disabled ||
            current.source.access.readOnly
        ) {
            this.reconcile();
            return false;
        }
        const admitted = current.source.request(action);
        if (typeof admitted !== 'boolean') throw new Error('Invalid presence request result');
        if (!admitted) this.reconcile();
        return admitted;
    }

    destroy(): void {
        this.destroyed = true;
        this.lifecycle.destroy();
        for (const epoch of this.current?.epochs.values() ?? []) epoch.lifecycle.destroy();
        this.current = undefined;
    }
}
