/** SPDX-License-Identifier: Apache-2.0 */
import { Component, inject, input, output } from '@angular/core';
import type { NavigationInteractionMode } from '../theme/theme-definition.js';
import type {
    MenuDefinition,
    MenuSelection,
    MenuLinkActivationHandler,
} from './menu-definition.js';
import {
    AurMenuPresentationOutlet,
    MENU_PRESENTATION_SOURCE,
    type MenuPresentationSource,
} from './menu-presentation-outlet.js';

/** Retained shell-owned container; the inner presentation has an independent lifetime. */
@Component({
    selector: 'aur-menu-view',
    imports: [AurMenuPresentationOutlet],
    template: `<aur-menu-presentation-outlet
        [menu]="menu()"
        [interactionMode]="interactionMode()"
        [linkActivation]="linkActivation()"
        (selected)="selected.emit($event)"
    />`,
    styles: [':host{display:block;min-width:0;max-width:100%;overflow-wrap:anywhere}'],
    viewProviders: [
        {
            provide: MENU_PRESENTATION_SOURCE,
            useFactory: () => {
                const host = inject(MenuView);
                return () => host.source()();
            },
        },
    ],
})
export class MenuView {
    readonly menu = input.required<MenuDefinition>();
    readonly interactionMode = input<NavigationInteractionMode>();
    readonly selected = output<MenuSelection>();
    readonly linkActivation = input<MenuLinkActivationHandler>();
    readonly source = input.required<MenuPresentationSource>();
}
