import { visualScopeStyles, visualControlStyles } from '../theme/visual-styles.js';
/** SPDX-License-Identifier: Apache-2.0 */
import { Component, input } from '@angular/core';
import type { FormPresentation, FormPresentationContext } from './form-definition.js';
@Component({
    selector: 'aur-default-form-presentation',
    template:
        '<div class="aur-form-surface aur-surface-frame aur-surface-raised"><ng-content /></div>',
    styles: [
        ':host { display: block; min-width: 0; }',
        '@layer aur-surface-fallback { .aur-surface-frame { padding: var(--aur-space-4, 1rem); border: var(--aur-border-width,var(--_aur-theme-border-width,1px)) solid var(--aur-border,var(--theme-border,currentColor)); border-radius: var(--aur-radius,.5rem); box-shadow:var(--aur-surface-shadow,none); background:var(--aur-surface,var(--theme-surface,transparent)); color:var(--aur-text,var(--theme-text,inherit)); } }',
        visualScopeStyles,
        visualControlStyles,
    ],
})
export class DefaultFormPresentation implements FormPresentation {
    readonly context = input.required<FormPresentationContext>();
}
