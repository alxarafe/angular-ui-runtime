/** SPDX-License-Identifier: Apache-2.0 */
import {
    Component,
    DestroyRef,
    ViewContainerRef,
    computed,
    inject,
    input,
    output,
    viewChild,
} from '@angular/core';
import type { FieldRendererContext, FieldValue } from '../field-types/renderer-context.js';
import type { FormFieldDefinition } from '../form/form-definition.js';
import { resolveFormFieldRenderer } from '../form/form-field-renderer.js';
import { ThemeRegistry, ThemeResolver } from '../theme/theme-runtime.js';
import { AurEditorPresentationOutlet } from './editor-presentation-outlet.js';
import {
    DocumentPresentationIdentities,
    editorAccess,
    attachFieldRenderer,
} from './document-presentation.js';
import { editorSurfaceKey } from './editor-lifecycle.js';
import { fieldEditsBlocked } from './input-behavior.js';
import type { EditorPresentationContext, EditorKey, EditorSurface } from './editor-presentation.js';

/** Scalar compatibility route: preserve artifact/control resolution and one outward channel. */
@Component({
    selector: 'aur-scalar-editor',
    imports: [AurEditorPresentationOutlet],
    template:
        '<aur-editor-presentation-outlet [context]="presentation()" [fieldFrameOwned]="true" [frameId]="context().id" />',
    styles: [':host{display:contents}'],
})
export class ScalarEditor {
    readonly field = input.required<FormFieldDefinition>();
    readonly context = input.required<FieldRendererContext>();
    readonly valueChange = output<FieldValue>();
    private readonly outlet = viewChild(AurEditorPresentationOutlet);
    focus(): boolean {
        return this.outlet()?.focus() ?? false;
    }
    private readonly registry = inject(ThemeRegistry);
    private readonly resolver = inject(ThemeResolver);
    private readonly owner = inject(DestroyRef);
    private synchronousRenderer = false;
    private readonly identities = new DocumentPresentationIdentities();
    private readonly binding = computed(() =>
        resolveFormFieldRenderer(this.field(), this.context(), this.registry, this.resolver),
    );
    protected readonly presentation = computed(() => {
        const { component, context } = this.binding();
        const binding = this.identities.binding(context);
        const surface: EditorSurface = {
            kind: 'renderer',
            role: 'value',
            access: editorAccess(context),
            identity: this.identities.surface(
                'renderer',
                component,
                editorSurfaceKey(context),
                this.synchronousRenderer,
            ),
        };
        return {
            key:
                this.field().kind === 'control'
                    ? 'optional-control'
                    : (this.field().artifact as EditorKey),
            binding,
            channel: 'scalar',
            surfaces: [surface],
            observe: () => ({ admitted: false, reconcile: 'surface' }),
            attachRenderer: (target: ViewContainerRef) => {
                const protocol = editorSurfaceKey(this.binding().context);
                return attachFieldRenderer(
                    target,
                    component,
                    () => this.binding().context,
                    (value) => {
                        const domain = this.binding().context.control?.domain.values;
                        if (!domain || domain.includes(value)) this.valueChange.emit(value);
                    },
                    (synchronous) =>
                        !this.owner.destroyed &&
                        !fieldEditsBlocked(this.context()) &&
                        this.identities.binding(this.context()) === binding &&
                        this.binding().component === component &&
                        (synchronous || editorSurfaceKey(this.binding().context) === protocol),
                    (synchronous) => {
                        this.synchronousRenderer = synchronous;
                    },
                );
            },
        } satisfies EditorPresentationContext;
    });
}
