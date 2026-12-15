/** SPDX-License-Identifier: Apache-2.0 */
import { Component, inject } from '@angular/core';
import { ThemeService } from '../theme/theme-runtime.js';

/** A manual page can use the active theme without a page shell or a new injector. */
@Component({
    selector: 'aur-theme-scope',
    template: `<div [class]="'aur-theme-scope ' + theme.current().cssClass"><ng-content /></div>`,
    styles: [
        `
            :host {
                display: block;
                min-width: 0;
            }
            .aur-theme-scope {
                display: block;
                min-width: 0;
                background: var(--aur-background, var(--theme-background, transparent));
                color: var(--aur-text, var(--theme-text, inherit));
            }
        `,
    ],
})
export class ThemeScope {
    protected readonly theme = inject(ThemeService);
}
