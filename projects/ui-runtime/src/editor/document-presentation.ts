/** SPDX-License-Identifier: Apache-2.0 */
import {
    inputBinding,
    outputBinding,
    signal,
    type Type,
    type ViewContainerRef,
} from '@angular/core';
import type {
    FieldRenderer,
    FieldRendererContext,
    FieldValue,
} from '../field-types/renderer-context.js';
import { captureEditorRendererAdmission } from './editor-presentation-gate.js';
import { createEditorBindingIdentity } from './editor-identity.js';
import {
    createEditorSurfaceIdentity,
    type EditorAccess,
    type EditorSurface,
    type EditorRendererAttachment,
} from './editor-presentation.js';

/** Host-local identities survive value revisions, but never a target or protocol replacement. */
export class DocumentPresentationIdentities {
    private source?: object;
    private id?: string;
    private token = createEditorBindingIdentity();
    private readonly surfaces = new Map<
        string,
        {
            implementation?: unknown;
            protocol?: string;
            identity: ReturnType<typeof createEditorSurfaceIdentity>;
        }
    >();
    binding(context: FieldRendererContext, target = context.id) {
        if (context.editingIdentity !== this.source || target !== this.id) {
            this.source = context.editingIdentity;
            this.id = target;
            this.token = createEditorBindingIdentity();
            this.surfaces.clear();
        }
        return context.editingIdentity ?? this.token;
    }
    surface(
        key: string,
        implementation?: Type<FieldRenderer>,
        protocol?: string,
        continuous = false,
    ) {
        const previous = this.surfaces.get(key);
        if (
            !previous ||
            previous.implementation !== implementation ||
            (previous.protocol !== protocol && !continuous)
        ) {
            this.surfaces.set(key, {
                implementation,
                protocol,
                identity: createEditorSurfaceIdentity(),
            });
        }
        return this.surfaces.get(key)!.identity;
    }
    retain(surfaces: readonly EditorSurface[]) {
        for (const [key, state] of this.surfaces)
            if (!surfaces.some((s) => s.identity === state.identity)) this.surfaces.delete(key);
    }
}
export function editorAccess(context: FieldRendererContext): EditorAccess {
    return {
        id: context.id,
        label: context.label,
        ...(context.compactLabel !== undefined ? { compactLabel: context.compactLabel } : {}),
        ...(context.dirty !== undefined ? { dirty: context.dirty } : {}),
        describedBy: context.describedBy ?? [],
        invalid: !!context.invalid,
        disabled: !!context.disabled,
        readOnly: !!context.readOnly || !!context.selector?.busy,
    };
}
/** An admitted legacy renderer remains host-owned; presentations only choose its placement. */
export function attachFieldRenderer(
    target: ViewContainerRef,
    component: Type<FieldRenderer>,
    context: () => FieldRendererContext,
    emit: (value: FieldValue) => void,
    current: (synchronous: boolean) => boolean,
    continuity: (synchronous: boolean) => void = () => {},
): EditorRendererAttachment {
    let destroyed = false;
    let synchronous = false;
    const admitted = captureEditorRendererAdmission(target);
    const projection = signal(context());
    const ref = target.createComponent(component, {
        bindings: [
            inputBinding('context', projection),
            outputBinding<FieldValue>('valueChange', (value) => {
                if (!destroyed && admitted() && current(synchronous)) emit(value);
            }),
        ],
    });
    synchronous = ref.instance.synchronousEdits === true;
    continuity(synchronous);
    const nodes = () => [
        ...(ref.location.nativeElement as HTMLElement).querySelectorAll<HTMLElement>(
            'input,select,textarea,button,[tabindex]',
        ),
    ];
    return {
        update: () => {
            if (!destroyed) projection.set(context());
        },
        focus: () => {
            if (destroyed) return false;
            const node = nodes().find(
                (node) =>
                    !(node as HTMLInputElement).disabled &&
                    (node.tagName !== 'BUTTON' || node.id === context().id),
            );
            node?.focus({ preventScroll: true });
            return !!node && node.ownerDocument.activeElement === node;
        },
        active: () =>
            !destroyed &&
            (ref.location.nativeElement as HTMLElement).contains(
                (ref.location.nativeElement as HTMLElement).ownerDocument.activeElement,
            ),
        reconcile: () => {
            if (destroyed) return;
            projection.set({ ...context() });
            ref.changeDetectorRef.detectChanges();
        },
        destroy: () => {
            if (!destroyed) {
                destroyed = true;
                ref.destroy();
            }
        },
    };
}
