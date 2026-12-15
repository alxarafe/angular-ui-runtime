/** SPDX-License-Identifier: Apache-2.0; Modified for AUR; see NOTICE for provenance and changes. */
import {
    afterEveryRender,
    Component,
    computed,
    effect,
    ElementRef,
    inject,
    input,
    output,
} from '@angular/core';
import {
    AurActionFace,
    AurIcon,
    AurI18n,
    activateThemeLink,
    type ThemeLinkActivationHandler,
    type ThemeNavigationComponent,
    type ThemeNavigationItem,
    type ThemeNavigationSelection,
} from '@alxarafe/ui-runtime';

// Presentation only: disabled branches cannot supply the active module.
function containsCurrent(item: ThemeNavigationItem): boolean {
    return !item.disabled && (!!item.current || !!item.children?.some(containsCurrent));
}

/** The first enabled current path supplied by the consumer, not local routing state. */
export function currentNavigationPath(items: readonly ThemeNavigationItem[]): string | null {
    for (const item of items) {
        if (item.disabled) continue;
        if (item.current) return JSON.stringify([item.id]);
        const child = currentNavigationPath(item.children ?? []);
        if (child !== null) return JSON.stringify([item.id, child]);
    }
    return null;
}

@Component({
    selector: 'aur-cyberpunk-navigation-tree',
    imports: [AurActionFace, CyberpunkNavigationTree, AurIcon],
    templateUrl: './navigation-tree.html',
})
class CyberpunkNavigationTree {
    readonly items = input<readonly ThemeNavigationItem[]>([]);
    readonly top = input(false);
    readonly linkActivation = input<ThemeLinkActivationHandler>();
    readonly selected = output<ThemeNavigationSelection>();
    protected readonly activateLink = activateThemeLink;
    protected readonly containsCurrent = containsCurrent;
}

@Component({
    selector: 'aur-cyberpunk-navigation',
    imports: [CyberpunkNavigationTree],
    template: `
        <nav [attr.aria-label]="i18n.translate({ id: 'aur.theme.default.navigation' })">
            <aur-cyberpunk-navigation-tree
                [items]="ordered()"
                [top]="true"
                [linkActivation]="linkActivation()"
                (selected)="selected.emit($event)"
            />
        </nav>
    `,
})
export class CyberpunkNavigation implements ThemeNavigationComponent {
    protected readonly i18n = inject(AurI18n);
    readonly items = input<readonly ThemeNavigationItem[]>([]);
    readonly selected = output<ThemeNavigationSelection>();
    readonly linkActivation = input<ThemeLinkActivationHandler>();
    protected readonly ordered = computed(() => {
        const items = this.items();
        const index = items.findIndex(containsCurrent);
        return index > 0 ? [...items.slice(index), ...items.slice(0, index)] : items;
    });
    constructor() {
        installRotationAnimation(inject<ElementRef<HTMLElement>>(ElementRef).nativeElement, () =>
            this.ordered(),
        );
    }
}

/** Presentation-local FLIP for the committed order of either navigation port. */
export function installRotationAnimation(host: HTMLElement, observe: () => unknown): void {
    const entries = () =>
        Array.from(host.querySelectorAll<HTMLElement>('.aur-cyberpunk-nav-rail > li'));
    const id = (entry: HTMLElement) => entry.dataset['navId'] ?? entry.dataset['aurMenuItem'] ?? '';
    let before:
        { order: string[]; boxes: Map<string, DOMRect>; focused: HTMLElement | null } | undefined;
    effect(() => {
        observe();
        const nodes = entries();
        const active = host.ownerDocument.activeElement;
        before = {
            order: nodes.map(id),
            boxes: new Map(nodes.map((entry) => [id(entry), entry.getBoundingClientRect()])),
            focused: active instanceof HTMLElement && host.contains(active) ? active : null,
        };
    });
    afterEveryRender(() => {
        const previous = before;
        before = undefined;
        if (!previous?.order.length) return;
        const nodes = entries();
        const order = nodes.map(id);
        if (
            order.length === previous.order.length &&
            order.every((key, i) => key === previous.order[i])
        )
            return;
        const doc = host.ownerDocument;
        if (
            previous.focused?.isConnected &&
            doc.activeElement === doc.body &&
            previous.focused.getClientRects().length
        )
            previous.focused.focus({ preventScroll: true });
        if (order.length !== previous.order.length || order.some((key) => !previous.boxes.has(key)))
            return;
        const faces = nodes.map((entry) =>
            entry.querySelector<HTMLElement>(
                ':scope > .aur-cyberpunk-nav-face, :scope > details > summary > .aur-cyberpunk-nav-face',
            ),
        );
        faces.forEach((face) => face?.getAnimations().forEach((animation) => animation.cancel()));
        if (
            doc.defaultView?.matchMedia('(prefers-reduced-motion: reduce), (forced-colors: active)')
                .matches ||
            nodes.some((entry) => !entry.getClientRects().length)
        )
            return;
        const first = previous.order.indexOf(order[0]);
        for (const [index, entry] of nodes.entries()) {
            const oldBox = previous.boxes.get(order[index]);
            const face = faces[index];
            if (!oldBox || !face) continue;
            const next = entry.getBoundingClientRect();
            const wrapped = first > 0 && previous.order.indexOf(order[index]) < first;
            const dx = oldBox.left - next.left;
            const dy = Math.max(-24, Math.min(24, oldBox.top - next.top));
            face.animate(
                [
                    { transform: `translate(${wrapped ? 12 : dx}px, ${dy}px)`, opacity: 0.35 },
                    { transform: 'translate(0, 0)', opacity: 1 },
                ],
                { duration: 280, easing: 'cubic-bezier(.2,.8,.2,1)' },
            );
        }
    });
}
