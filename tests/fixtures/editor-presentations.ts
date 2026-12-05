import { Component, input } from '@angular/core';
import {
    type EditorPresentation,
    type EditorPresentationContext,
    type EditorRole,
    type EditorSurfaceIdentity,
    createEditorSurfaceIdentity,
    createEditorBindingIdentity,
    type ThemeDefinition,
    type EditorPresentations,
} from '../../projects/ui-runtime/src/public-api.js';

@Component({ selector: 'qa-editor-probe', template: '' })
export class EditorProbe implements EditorPresentation {
    readonly context = input.required<EditorPresentationContext>();
    focus(_role: EditorRole): boolean {
        return false;
    }
    reconcile(_surface: EditorSurfaceIdentity): void {}
}
@Component({ selector: 'qa-alternate-editor-probe', template: '' })
export class AlternateEditorProbe extends EditorProbe {}
@Component({ selector: 'qa-invalid-editor-probe', template: '' })
export class InvalidEditorProbe {
    readonly context = input.required<EditorPresentationContext>();
}
export const EDITOR_PROBE_CONTEXT: EditorPresentationContext = {
    key: 'field.DECIMAL',
    binding: createEditorBindingIdentity(),
    channel: 'lossless',
    surfaces: [
        {
            kind: 'text',
            identity: createEditorSurfaceIdentity(),
            role: 'value',
            access: {
                id: 'exact-editor',
                label: 'Exact',
                describedBy: [],
                invalid: false,
                disabled: false,
                readOnly: false,
            },
            text: '9007199254740993.000000001e-',
            multiline: false,
        },
    ],
    observe: () => ({ admitted: true, reconcile: 'none' }),
};
const theme: ThemeDefinition = {
    id: 'external',
    cssClass: 'theme-external',
    editors: { 'field.DECIMAL': EditorProbe },
};
// @ts-expect-error No independent catalog keys for machine numeric widths.
const badKey: EditorPresentations = { 'field.INT64': EditorProbe };
const numeric: EditorPresentationContext['surfaces'][number] = {
    ...EDITOR_PROBE_CONTEXT.surfaces[0],
    // @ts-expect-error Numbers must not enter exact textual surfaces.
    text: 9007199254740993,
};
void [theme, badKey, numeric];
