/** SPDX-License-Identifier: Apache-2.0; Modified for AUR; see NOTICE for provenance and changes. */
import { Component, inject, input, output } from '@angular/core';
import {
    AurActionFace,
    AurI18n,
    activateThemeLink,
    type ThemeLinkActivationHandler,
    type ThemeNavigationComponent,
    type ThemeNavigationItem,
    type ThemeNavigationSelection,
} from '@alxarafe/ui-runtime';

@Component({
    selector: 'aur-vintage-navigation-tree',
    imports: [AurActionFace, VintageNavigationTree],
    templateUrl: './navigation-tree.html',
})
class VintageNavigationTree {
    readonly items = input<readonly ThemeNavigationItem[]>([]);
    readonly top = input(false);
    readonly linkActivation = input<ThemeLinkActivationHandler>();
    readonly selected = output<ThemeNavigationSelection>();
    protected readonly activateLink = activateThemeLink;

    protected closeBranch(event: Event): void {
        const branch = event.currentTarget as HTMLDetailsElement;
        if (!branch.open || event.defaultPrevented) return;
        event.preventDefault();
        event.stopPropagation();
        branch.open = false;
        branch.querySelector<HTMLElement>(':scope > summary')?.focus();
    }
}

@Component({
    selector: 'aur-vintage-navigation',
    imports: [VintageNavigationTree],
    template: `
        <nav [attr.aria-label]="i18n.translate({ id: 'aur.theme.default.navigation' })">
            <aur-vintage-navigation-tree
                [items]="items()"
                [top]="true"
                [linkActivation]="linkActivation()"
                (selected)="selected.emit($event)"
            />
        </nav>
    `,
})
export class VintageNavigation implements ThemeNavigationComponent {
    protected readonly i18n = inject(AurI18n);
    readonly items = input<readonly ThemeNavigationItem[]>([]);
    readonly selected = output<ThemeNavigationSelection>();
    readonly linkActivation = input<ThemeLinkActivationHandler>();
}
