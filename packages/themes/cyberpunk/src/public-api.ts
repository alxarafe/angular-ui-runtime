import { AurI18n } from '@alxarafe/ui-runtime';
/** SPDX-License-Identifier: Apache-2.0; Modified for AUR; see NOTICE for provenance and changes. */
import {
    inject,
    Component,
    input,
    output,
    signal,
    effect,
    viewChild,
    ElementRef,
    DestroyRef,
} from '@angular/core';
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
import { CyberpunkNavigation, currentNavigationPath } from './navigation.js';
export { CyberpunkNavigation } from './navigation.js';
import { CyberpunkMenuPresentation } from './menu.js';
export { CyberpunkMenuPresentation } from './menu.js';

@Component({
    selector: 'aur-cyberpunk-panel',
    template:
        '<div class="aur-cyberpunk-panel"><div class="aur-cyberpunk-panel-content"><ng-content /></div></div>',
})
export class CyberpunkPanel {}

@Component({
    selector: 'aur-cyberpunk-shell',
    imports: [ThemeNavigationOutlet, ThemePanelOutlet],
    templateUrl: './shell.html',
})
export class CyberpunkShell implements ThemeShellComponent {
    protected readonly i18n = inject(AurI18n);
    private readonly navigationPanel = viewChild<ElementRef<HTMLDetailsElement>>('navigationPanel');
    private compactOpen = false;
    private previousCurrent: string | null | undefined;
    private wasCompact = false;
    private readonly viewport =
        inject<ElementRef<HTMLElement>>(
            ElementRef,
        ).nativeElement.ownerDocument.defaultView?.matchMedia('(max-width: 600px)');
    protected readonly compact = signal(this.viewport?.matches ?? false);
    constructor() {
        const update = (event: MediaQueryListEvent) => this.compact.set(event.matches);
        this.viewport?.addEventListener('change', update);
        inject(DestroyRef).onDestroy(() => this.viewport?.removeEventListener('change', update));
        effect(() => {
            const panel = this.navigationPanel()?.nativeElement;
            const compact = this.compact();
            if (!panel) return;
            if (this.wasCompact && !compact) this.compactOpen = panel.open;
            if (compact !== this.wasCompact || !compact) panel.open = !compact || this.compactOpen;
            this.wasCompact = compact;
        });
        effect(() => {
            const current = currentNavigationPath(this.navigation());
            const previous = this.previousCurrent;
            this.previousCurrent = current;
            const panel = this.navigationPanel()?.nativeElement;
            if (
                previous === undefined ||
                previous === current ||
                current === null ||
                !this.compact() ||
                !panel?.open ||
                !panel.contains(panel.ownerDocument.activeElement)
            )
                return;
            // Close only after the application has committed a different selection.
            // Do not infer selection from action buttons or rejected navigation.
            panel.open = false;
            this.compactOpen = false;
            panel.querySelector<HTMLElement>('summary')?.focus({ preventScroll: true });
        });
    }
    protected closeNavigation(event: Event, panel: HTMLDetailsElement, toggle: HTMLElement): void {
        if (!this.compact() || !panel.open || event.defaultPrevented) return;
        event.preventDefault();
        event.stopPropagation();
        panel.open = false;
        toggle.focus();
    }
    readonly navigation = input<readonly ThemeNavigationItem[]>([]);
    readonly linkActivation = input<ThemeLinkActivationHandler>();
    readonly navigationSelected = output<ThemeNavigationSelection>();
}

export const CYBERPUNK_THEME: ThemeDefinition = Object.freeze({
    id: 'cyberpunk',
    cssClass: 'theme-cyberpunk',
    components: Object.freeze({ menu: CyberpunkMenuPresentation }),
    overrides: Object.freeze({
        [ThemeArtifact.Shell]: CyberpunkShell,
        [ThemeArtifact.Navigation]: CyberpunkNavigation,
        [ThemeArtifact.Panel]: CyberpunkPanel,
    }),
});
