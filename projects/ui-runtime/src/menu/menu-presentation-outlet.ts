/** SPDX-License-Identifier: Apache-2.0 */
import {
    Component,
    DestroyRef,
    ElementRef,
    Injector,
    InjectionToken,
    ViewContainerRef,
    afterNextRender,
    computed,
    effect,
    inject,
    input,
    inputBinding,
    output,
    signal,
    viewChild,
    type ComponentRef,
} from '@angular/core';
import { retainedFocusWithin, revealFocusAncestors } from '../structure/retained-focus.js';
import type {
    NavigationInteractionMode,
    NavigationInteractionPolicy,
} from '../theme/theme-definition.js';
import { ThemeResolver } from '../theme/theme-runtime.js';
import type {
    MenuDefinition,
    MenuLinkActivationHandler,
    MenuSelection,
} from './menu-definition.js';
import {
    MenuPresentationGate,
    menuDismissalFocus,
    menuFocusEpoch,
} from './menu-presentation-gate.js';
import { dismissEnclosingNavigation, observeNavigationPointer } from './navigation-container.js';
import type { MenuFocusTarget, MenuPresentation } from './menu-presentation.js';

/** Internal authority for retained shell-owned menus. Standalone outlets use their inputs. */
export type MenuPresentationSource = () =>
    | { readonly menu: MenuDefinition; readonly linkActivation?: MenuLinkActivationHandler }
    | undefined;
export const MENU_PRESENTATION_SOURCE = new InjectionToken<MenuPresentationSource>(
    'AUR shell menu source',
);

/** A composed path includes top-layer descendants and explicitly owned popup roots. */
export function menuInteractionInside(
    path: readonly EventTarget[],
    root: EventTarget,
    presentation?: Pick<MenuPresentation, 'interactionRoots'>,
): boolean {
    return (
        path.includes(root) ||
        (presentation?.interactionRoots?.().some((owned) => path.includes(owned)) ?? false)
    );
}

/** Focus ownership uses the same live roots as pointer ownership. */
export function menuInteractionOwnsFocus(
    node: Node,
    root: Node,
    presentation?: Pick<MenuPresentation, 'interactionRoots'>,
): boolean {
    return (
        root.contains(node) ||
        (presentation
            ?.interactionRoots?.()
            .some(
                (owned) =>
                    typeof (owned as Node).contains === 'function' &&
                    (owned as Node).contains(node),
            ) ??
            false)
    );
}

/** Controlled presentation of one menu. Placement and overflow stay outside this outlet. */
@Component({
    selector: 'aur-menu-presentation-outlet',
    standalone: true,
    template: '<ng-container #target />',
    styles: [':host{display:block;min-width:0}'],
    host: {
        '(focusin)': 'captureFocus()',
        '(focusout)': 'leaveFocus($event)',
        '(keydown.escape)': 'escape($event)',
    },
})
export class AurMenuPresentationOutlet {
    readonly menu = input.required<MenuDefinition>();
    readonly linkActivation = input<MenuLinkActivationHandler>();
    readonly interactionMode = input<NavigationInteractionMode>();
    readonly interactionPolicy = input<Partial<NavigationInteractionPolicy>>();
    readonly selected = output<MenuSelection>();
    private readonly resolver = inject(ThemeResolver);
    private readonly source = inject(MENU_PRESENTATION_SOURCE, { optional: true, host: true });
    private readonly owner = inject(DestroyRef);
    private readonly root = inject<ElementRef<HTMLElement>>(ElementRef);
    private readonly injector = inject(Injector);
    private readonly target = viewChild('target', { read: ViewContainerRef });
    private readonly revision = signal(0);
    private readonly gate: MenuPresentationGate = new MenuPresentationGate(
        (selection) => this.selected.emit(selection),
        () => this.revision.update((value) => value + 1),
        () => this.reconcile(),
        () => {
            this.projection();
        },
        () => this.restoreDismissedFocus(),
        (mount, reason): boolean => this.dismissContainer(mount, reason),
        () => dismissEnclosingNavigation(this.root.nativeElement),
    );
    private readonly projection = computed(() => {
        this.revision();
        const source = this.source
            ? this.source()
            : { menu: this.menu(), linkActivation: this.linkActivation() };
        if (!source) {
            this.gate.retire();
            return undefined;
        }
        const implementation = this.resolver.resolveComponent('menu');
        const mode =
            this.interactionMode() ?? implementation.defaultInteractionModes?.[source.menu.kind];
        const policy = mode
            ? this.resolver.resolveNavigationPolicy(mode, this.interactionPolicy())
            : undefined;
        return {
            implementation,
            ...this.gate.update(
                source.menu,
                implementation,
                source.linkActivation,
                implementation.exclusiveExpansion?.includes(source.menu.kind) ?? false,
                policy,
                (scope) => this.resolver.resolveNavigationPolicy(scope, this.interactionPolicy()),
            ),
        };
    });
    private component?: ComponentRef<MenuPresentation>;
    private rendered?: ReturnType<typeof this.projection>;
    private containerDismissalEpoch = 0;
    private captured?: { node: Element; target: MenuFocusTarget };
    constructor() {
        const root = this.root.nativeElement;
        const document = root.ownerDocument;
        const outside = (event: PointerEvent): void => {
            const path = event.composedPath();
            const current = this.projection();
            if (!current || this.rendered?.mount !== current.mount) return;
            const presentation = this.component?.instance;
            if (!menuInteractionInside(path, root, presentation)) {
                this.gate.dismissOutside(current.mount);
                return;
            }
            const itemId = presentation?.interactionItem?.(path);
            if (itemId !== undefined) this.gate.dismissOutsideScope(current.mount, itemId);
        };
        observeNavigationPointer(document, outside, this.owner);
        this.owner.onDestroy(() => this.gate.destroy());
        effect(() => {
            const container = this.target();
            if (!container) return;
            const next = this.projection();
            const previous = this.rendered;
            this.rendered = next;
            if (!next) {
                this.captured = undefined;
                this.component = undefined;
                container.clear();
                return;
            }
            if (previous?.mount === next.mount) return;
            const root = this.root.nativeElement;
            const document = root.ownerDocument;
            const retained =
                document.activeElement === document.body ? retainedFocusWithin(root) : undefined;
            const focused = root.contains(document.activeElement) || !!retained;
            const target =
                focused && previous?.binding === next.binding
                    ? (this.component?.instance.activeTarget() ??
                      (retained && this.captured?.node === retained
                          ? this.captured.target
                          : undefined))
                    : undefined;
            const epoch = previous && target ? menuFocusEpoch(previous, target) : undefined;
            const mount = next.mount;
            let retiringContext = next.context;
            this.captured = undefined;
            container.clear();
            this.component = container.createComponent(next.implementation, {
                bindings: [
                    inputBinding('context', () => {
                        const projection = this.projection();
                        if (projection?.mount === mount) retiringContext = projection.context;
                        return retiringContext;
                    }),
                ],
            });
            if (target && epoch && menuFocusEpoch(next, target) === epoch) {
                afterNextRender(
                    () => {
                        if (this.owner.destroyed) return;
                        const current = this.projection();
                        if (
                            current?.mount === mount &&
                            this.rendered?.mount === mount &&
                            root.isConnected &&
                            document.activeElement === document.body &&
                            menuFocusEpoch(current, target) === epoch
                        )
                            this.focus(target);
                    },
                    { injector: this.injector },
                );
            }
        });
    }
    protected escape(event: Event): void {
        if (!(event instanceof KeyboardEvent) || event.defaultPrevented || this.owner.destroyed)
            return;
        const current = this.projection();
        const presentation = this.component?.instance;
        const root = this.root.nativeElement;
        const node = root.ownerDocument.activeElement;
        const target = presentation?.activeTarget();
        if (
            !current ||
            this.rendered?.mount !== current.mount ||
            !node ||
            !menuInteractionOwnsFocus(node, root, presentation) ||
            !target ||
            !this.gate.dismissFocusedBranch(current.mount, target)
        )
            return;
        event.preventDefault();
        event.stopPropagation();
    }

    protected leaveFocus(event: FocusEvent): void {
        const current = this.projection();
        const root = this.root.nativeElement;
        const destination = event.relatedTarget;
        if (
            !current ||
            this.rendered?.mount !== current.mount ||
            !(destination instanceof Node) ||
            menuInteractionOwnsFocus(destination, root, this.component?.instance)
        )
            return;
        this.gate.dismissOutside(current.mount);
    }

    protected captureFocus(): void {
        const node = this.root.nativeElement.ownerDocument.activeElement;
        const target = this.component?.instance.activeTarget();
        this.captured = node && target ? { node, target: { ...target } } : undefined;
    }
    focus(target: MenuFocusTarget): boolean {
        if (this.owner.destroyed) return false;
        const projection = this.projection();
        if (
            !projection ||
            this.rendered?.mount !== projection.mount ||
            !menuFocusEpoch(projection, target) ||
            !this.component
        )
            return false;
        revealFocusAncestors(this.root.nativeElement);
        return this.component.instance.focus(target);
    }
    private dismissContainer(mount: object, reason: 'outside' | 'terminal' | 'escape'): boolean {
        if (
            this.owner.destroyed ||
            this.rendered?.mount !== mount ||
            this.projection()?.mount !== mount
        )
            return false;
        const presentation = this.component?.instance;
        const root = this.root.nativeElement;
        const document = root.ownerDocument;
        const node = document.activeElement;
        const fallback = reason !== 'escape' ? presentation?.containerFocusFallback?.() : undefined;
        if (!presentation?.dismissContainer?.(reason)) return false;
        const epoch = ++this.containerDismissalEpoch;
        if (fallback)
            afterNextRender(
                () => {
                    if (
                        this.owner.destroyed ||
                        !root.isConnected ||
                        epoch !== this.containerDismissalEpoch ||
                        this.rendered?.mount !== mount ||
                        this.projection()?.mount !== mount ||
                        this.component?.instance !== presentation ||
                        (document.activeElement !== document.body &&
                            document.activeElement !== node)
                    )
                        return;
                    fallback();
                },
                { injector: this.injector },
            );
        return true;
    }
    private restoreDismissedFocus(): void {
        const epoch = this.containerDismissalEpoch;
        const before = this.projection();
        const root = this.root.nativeElement;
        const document = root.ownerDocument;
        const node = document.activeElement;
        const target = this.component?.instance.activeTarget();
        if (
            !before ||
            !node ||
            !menuInteractionOwnsFocus(node, root, this.component?.instance) ||
            !target ||
            this.rendered?.mount !== before.mount
        )
            return;
        afterNextRender(
            () => {
                if (
                    this.owner.destroyed ||
                    !root.isConnected ||
                    epoch !== this.containerDismissalEpoch
                )
                    return;
                const after = this.projection();
                if (
                    !after ||
                    this.rendered?.mount !== after.mount ||
                    (document.activeElement !== document.body && document.activeElement !== node)
                )
                    return;
                const fallback = menuDismissalFocus(before, after, target);
                if (fallback) this.focus(fallback);
            },
            { injector: this.injector },
        );
    }
    private reconcile(): void {
        const mount = this.rendered?.mount;
        afterNextRender(
            () => {
                if (
                    !this.owner.destroyed &&
                    this.rendered?.mount === mount &&
                    this.projection()?.mount === mount
                )
                    this.component?.instance.reconcile();
            },
            { injector: this.injector },
        );
    }
}
