/** SPDX-License-Identifier: Apache-2.0; Modified for AUR; see NOTICE for provenance and changes. */
import { Component, input, output } from '@angular/core';
import {
    ThemeArtifact,
    ThemeNavigationOutlet,
    ThemePanelOutlet,
    type ThemeDefinition,
    type ThemeShellComponent,
    type ThemeNavigationItem,
    type ThemeNavigationSelection,
    type ThemeLinkActivationHandler,
} from '@alxarafe/ui-runtime';
import { VintageNavigation } from './navigation.js';
import { VINTAGE_ICONS } from './icons.js';
import { VintageMenuPresentation } from './menu.js';
import { VintageMenuOverflowPresentation } from './menu-overflow.js';

export { VintageIcon, VINTAGE_ICONS } from './icons.js';

export { VintageNavigation } from './navigation.js';
export { VintageMenuPresentation } from './menu.js';
export { VintageMenuOverflowPresentation } from './menu-overflow.js';

@Component({
    selector: 'aur-vintage-panel',
    template: '<div class="aur-vintage-panel"><ng-content /></div>',
})
export class VintagePanel {}

@Component({
    selector: 'aur-vintage-shell',
    imports: [ThemeNavigationOutlet, ThemePanelOutlet],
    templateUrl: './shell.html',
    styles: [
        '.aur-vintage-title{display:flex;align-items:center;gap:var(--aur-space-1,0.25rem)}',
        '.aur-vintage-emblem{display:block;width:1.25em;height:1.25em;flex:none}',
    ],
})
export class VintageShell implements ThemeShellComponent {
    readonly navigation = input<readonly ThemeNavigationItem[]>([]);
    readonly linkActivation = input<ThemeLinkActivationHandler>();
    readonly navigationSelected = output<ThemeNavigationSelection>();
}

export const VINTAGE_THEME: ThemeDefinition = Object.freeze({
    id: 'vintage',
    cssClass: 'theme-vintage',
    icons: VINTAGE_ICONS,
    components: Object.freeze({
        menu: VintageMenuPresentation,
        menuOverflow: VintageMenuOverflowPresentation,
    }),
    overrides: Object.freeze({
        [ThemeArtifact.Shell]: VintageShell,
        [ThemeArtifact.Navigation]: VintageNavigation,
        [ThemeArtifact.Panel]: VintagePanel,
    }),
});
