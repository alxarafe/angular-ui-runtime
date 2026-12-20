/** SPDX-License-Identifier: Apache-2.0 */
import type {
    NavigationInteractionMode,
    NavigationInteractionPolicy,
} from '../theme/theme-definition.js';
import { activateThemeLink } from '../structure/link-activation.js';
import {
    snapshotMenus,
    type MenuDefinition,
    type MenuItem,
    type MenuLinkActivationHandler,
    type MenuSelection,
} from './menu-definition.js';
import type {
    MenuFocusTarget,
    MenuPresentationContext,
    MenuPresentationIntent,
    MenuPresentationItem,
} from './menu-presentation.js';

const token = () => Object.freeze({});
interface ItemEpoch {
    readonly item: MenuItem;
    readonly disabled: boolean;
    readonly scope: string;
    readonly policy?: NavigationInteractionPolicy;
    readonly path: string;
    readonly parent: string;
    readonly activationKey: string;
    readonly activation: object;
    readonly disclosure?: object;
}
interface MenuProjection {
    readonly binding: object;
    readonly mount: object;
    readonly items: ReadonlyMap<string, ItemEpoch>;
    readonly context: MenuPresentationContext;
    readonly exclusive: boolean;
    readonly policy?: NavigationInteractionPolicy;
}

/** Logical focus is independent of the mounted presentation and its private DOM. */
export function menuFocusEpoch(
    projection: MenuProjection,
    target: MenuFocusTarget,
): object | undefined {
    const item = projection.items.get(target.itemId);
    if (!item) return undefined;
    if (target.role === 'disclosure') return item.disclosure;
    if (target.role === 'activation' && !item.disabled && (item.item.action || item.item.href))
        return item.activation;
    return undefined;
}

/** First closed ancestor whose disclosure remains reachable after dismissal. */
export function menuDismissalFocus(
    before: MenuProjection,
    after: MenuProjection,
    target: MenuFocusTarget,
): MenuFocusTarget | undefined {
    if (
        before.mount !== after.mount ||
        !menuFocusEpoch(before, target) ||
        menuFocusEpoch(before, target) !== menuFocusEpoch(after, target)
    )
        return undefined;
    const item = after.items.get(target.itemId);
    if (!item) return undefined;
    const ancestors: string[] = JSON.parse(item.parent);
    let previous = before.context.items;
    let current = after.context.items;
    for (const id of ancestors) {
        const old = previous.find((entry) => entry.id === id);
        const next = current.find((entry) => entry.id === id);
        if (!old || !next || !old.expanded) return undefined;
        if (!next.expanded) {
            const disclosure: MenuFocusTarget = { itemId: id, role: 'disclosure' };
            const epoch = menuFocusEpoch(before, disclosure);
            return epoch && epoch === menuFocusEpoch(after, disclosure) ? disclosure : undefined;
        }
        previous = old.children;
        current = next.children;
    }
    return undefined;
}

/** One owner per typed menu; no routing, authorization or application state. */
export class MenuPresentationGate {
    private current?: MenuProjection;
    private implementation?: unknown;
    private source?: MenuDefinition;
    private snapshot?: MenuDefinition;
    private expanded = new Set<object>();
    private destroyed = false;
    private readonly usedClicks = new WeakSet<MouseEvent>();
    constructor(
        private readonly selected: (selection: MenuSelection) => void,
        private readonly changed: () => void,
        private readonly reconcile: () => void,
        private readonly refresh: () => void = () => {},
        private readonly beforeDismiss: () => void = () => {},
        private readonly dismissContainer: (
            mount: object,
            reason: 'outside' | 'terminal' | 'escape',
        ) => boolean = () => false,
        private readonly terminal: () => void = () => {},
    ) {}

    update(
        source: MenuDefinition,
        implementation: unknown,
        link?: MenuLinkActivationHandler,
        exclusive = false,
        policy?: NavigationInteractionPolicy,
        resolveScope?: (mode: NavigationInteractionMode) => NavigationInteractionPolicy,
    ): MenuProjection {
        if (this.destroyed) throw new Error('Destroyed menu presentation');
        if (this.source !== source) {
            this.snapshot = snapshotMenus([source])[0]!;
            this.source = source;
        }
        const menu = this.snapshot!;
        const previous = this.current;
        const sameBinding = previous?.context.id === menu.id && previous.context.kind === menu.kind;
        const binding = sameBinding ? previous.binding : token();
        const mount =
            sameBinding && this.implementation === implementation ? previous.mount : token();
        const items = new Map<string, ItemEpoch>();
        const collect = (
            children: readonly MenuItem[],
            ancestors: readonly string[],
            blocked: boolean,
            scope = '',
            scopePolicy = policy,
        ): void => {
            for (const item of children) {
                const ownScope = item.interactionMode ? item.id : scope;
                const ownPolicy = item.interactionMode
                    ? (resolveScope?.(item.interactionMode) ?? scopePolicy)
                    : scopePolicy;
                const path = JSON.stringify([...ancestors, item.id]);
                const disabled = blocked || !!item.disabled;
                const old = sameBinding ? previous.items.get(item.id) : undefined;
                const samePath = old?.path === path;
                const disclosure = item.children?.length
                    ? samePath
                        ? (old.disclosure ?? token())
                        : token()
                    : undefined;
                const activationKey = JSON.stringify([
                    disabled,
                    item.action,
                    item.href,
                    item.target,
                    item.download,
                ]);
                const activation =
                    samePath && old.activationKey === activationKey ? old.activation : token();
                items.set(item.id, {
                    item,
                    disabled,
                    scope: ownScope,
                    policy: ownPolicy,
                    path,
                    parent: JSON.stringify(ancestors),
                    activationKey,
                    activation,
                    disclosure,
                });
                collect(
                    item.children ?? [],
                    [...ancestors, item.id],
                    disabled,
                    ownScope,
                    ownPolicy,
                );
            }
        };
        collect(menu.items, [], false);
        const live = new Map(
            [...items.values()]
                .filter((item) => item.disclosure)
                .map((item) => [item.disclosure!, item] as const),
        );
        // The Set retains opening order. A presentation switch keeps the most
        // recently opened surviving sibling, independently of menu order.
        const expanded = new Set([...this.expanded].filter((id) => live.has(id)));
        exclusive = policy?.exclusiveExpansion ?? exclusive;
        {
            const latest = new Map<string, object>();
            for (const id of expanded) {
                const entry = live.get(id)!;
                if (!(entry.policy?.exclusiveExpansion ?? exclusive)) continue;
                const parent = JSON.stringify([entry.scope, entry.parent]);
                const previous = latest.get(parent);
                if (previous) expanded.delete(previous);
                latest.set(parent, id);
            }
        }
        const project = (children: readonly MenuItem[]): readonly MenuPresentationItem[] =>
            Object.freeze(
                children.map((item) => {
                    const { disabled, disclosure } = items.get(item.id)!;
                    return Object.freeze({
                        id: item.id,
                        label: item.label,
                        disabled,
                        current: !!item.current,
                        expanded: !!disclosure && expanded.has(disclosure),
                        ...(item.action
                            ? { activation: Object.freeze({ kind: 'action' as const }) }
                            : item.href
                              ? {
                                    activation: Object.freeze({
                                        kind: 'link' as const,
                                        href: item.href,
                                        target: item.target,
                                        download: item.download,
                                    }),
                                }
                              : {}),
                        children: project(item.children ?? []),
                    });
                }),
            );
        const tree = project(menu.items);
        this.expanded = expanded;
        const context: MenuPresentationContext = Object.freeze({
            id: menu.id,
            kind: menu.kind,
            label: menu.label,
            items: tree,
            controlledDismissal:
                policy !== undefined ||
                [...items.values()].some((item) => item.policy !== undefined),
            dismissContainerOnEscape: () => this.dismissEscape(mount),
            request: (intent: MenuPresentationIntent) => this.request(origin, intent),
        });
        const origin: MenuProjection = { binding, mount, items, context, exclusive, policy };
        this.implementation = implementation;
        this.current = origin;
        this.link = link;
        return origin;
    }
    private link?: MenuLinkActivationHandler;

    /** Dismiss only the current mount, never a replacement created by a callback. */
    dismissOutside(mount: object): boolean {
        this.refresh();
        const current = this.current;
        return (
            !!current &&
            current.mount === mount &&
            this.dismiss(
                current,
                (item) => !!item.policy?.closeOnOutsideInteraction,
                current.policy?.closeOnOutsideInteraction ? 'outside' : undefined,
            )
        );
    }

    /** Escape is an accessibility guarantee, independent of optional policies. */
    private dismissEscape(mount: object): boolean {
        this.refresh();
        return (
            !this.destroyed &&
            this.current?.mount === mount &&
            this.dismissContainer(mount, 'escape')
        );
    }

    /** Close the deepest reachable branch containing the current logical focus. */
    dismissFocusedBranch(mount: object, target: MenuFocusTarget): boolean {
        this.refresh();
        const current = this.current;
        if (!current || current.mount !== mount || !menuFocusEpoch(current, target)) return false;
        const item = current.items.get(target.itemId)!;
        const path: string[] = JSON.parse(item.path);
        let children = current.context.items;
        let branch: ItemEpoch | undefined;
        for (const id of path) {
            const entry = children.find((child) => child.id === id);
            if (!entry) return false;
            if (entry.children.length && entry.expanded) branch = current.items.get(id);
            else if (id !== target.itemId) return false;
            children = entry.children;
        }
        return !!branch && this.dismiss(current, (entry) => entry === branch);
    }

    /** A recognized item protects its own scope, not other transient scopes. */
    dismissOutsideScope(mount: object, itemId: string): boolean {
        this.refresh();
        const current = this.current;
        const target = current?.items.get(itemId);
        return (
            !!current &&
            current.mount === mount &&
            !!target &&
            this.dismiss(
                current,
                (item) => item.scope !== target.scope && !!item.policy?.closeOnOutsideInteraction,
            )
        );
    }

    private dismiss(
        origin: MenuProjection,
        matches: (item: ItemEpoch) => boolean,
        containerReason?: 'outside' | 'terminal',
    ): boolean {
        if (this.destroyed || this.current?.mount !== origin.mount) return false;
        const closing = [...origin.items.values()].filter(
            (item) => item.disclosure && this.expanded.has(item.disclosure) && matches(item),
        );
        if (!closing.length && !containerReason) return false;
        this.beforeDismiss();
        for (const item of closing) this.expanded.delete(item.disclosure!);
        if (closing.length) this.changed();
        const containerClosed =
            !!containerReason &&
            this.current?.mount === origin.mount &&
            this.dismissContainer(origin.mount, containerReason);
        return closing.length > 0 || containerClosed;
    }

    private dismissTerminal(origin: MenuProjection, item: ItemEpoch): void {
        this.refresh();
        const current = this.current;
        const live = current?.items.get(item.item.id);
        if (
            current?.mount === origin.mount &&
            live &&
            live.activation === item.activation &&
            !live.disclosure
        ) {
            if (live.policy?.closeOnTerminalActivation)
                this.dismiss(
                    current,
                    (entry) => entry.scope === live.scope,
                    live.scope === '' && current.policy?.closeOnTerminalActivation
                        ? 'terminal'
                        : undefined,
                );
            this.terminal();
        }
    }

    private request(origin: MenuProjection, intent: MenuPresentationIntent): boolean {
        let admitted = false;
        try {
            if (this.destroyed) return false;
            this.refresh();
            const current = this.current;
            if (!current || current.mount !== origin.mount) return false;
            const before = origin.items.get(intent?.itemId);
            const now = current.items.get(intent?.itemId);
            if (!before || !now) return false;
            if (intent.kind === 'expand') {
                if (
                    !now.disclosure ||
                    now.disclosure !== before.disclosure ||
                    typeof intent.expanded !== 'boolean'
                )
                    return false;
                let changed = this.expanded.has(now.disclosure) !== intent.expanded;
                if (intent.expanded) {
                    if (now.policy?.exclusiveExpansion ?? current.exclusive) {
                        for (const sibling of current.items.values()) {
                            if (
                                sibling !== now &&
                                sibling.parent === now.parent &&
                                sibling.scope === now.scope &&
                                sibling.disclosure
                            )
                                changed = this.expanded.delete(sibling.disclosure) || changed;
                        }
                    }
                    this.expanded.add(now.disclosure);
                } else this.expanded.delete(now.disclosure);
                if (changed) this.changed();
                admitted = true;
                return true;
            }
            if (now.disabled || now.activation !== before.activation) return false;
            if (intent.kind === 'select' && now.item.action) {
                this.selected(Object.freeze({ menuId: current.context.id, itemId: now.item.id }));
                this.dismissTerminal(current, now);
                admitted = true;
                return true;
            }
            if (intent.kind !== 'link' || !now.item.href) return false;
            const event = intent.event;
            const anchor = event?.currentTarget as HTMLAnchorElement | null;
            // Only a live, cancelable anchor click matching the current link can be admitted.
            if (
                !event ||
                event.type !== 'click' ||
                event.eventPhase === 0 ||
                !event.cancelable ||
                anchor?.tagName !== 'A' ||
                anchor.getAttribute('href') !== now.item.href ||
                anchor.getAttribute('target') !== (now.item.target ?? null) ||
                anchor.getAttribute('download') !== (now.item.download ?? null) ||
                this.usedClicks.has(event)
            )
                return false;
            this.usedClicks.add(event);
            const handler = this.link;
            activateThemeLink(
                now.item,
                event,
                handler &&
                    ((activation) =>
                        handler(
                            Object.freeze({
                                menuId: current.context.id,
                                itemId: activation.itemId,
                                href: activation.href,
                                get defaultPrevented() {
                                    return activation.defaultPrevented;
                                },
                                preventDefault: () => activation.preventDefault(),
                            }),
                        )),
            );
            const target =
                anchor.getAttribute('target') ||
                anchor.ownerDocument.querySelector('base[target]')?.getAttribute('target');
            if (
                !event.defaultPrevented &&
                event.button === 0 &&
                !event.ctrlKey &&
                !event.metaKey &&
                !event.shiftKey &&
                !event.altKey &&
                !anchor.hasAttribute('download') &&
                (!target || target.toLowerCase() === '_self')
            )
                this.dismissTerminal(current, now);
            admitted = true;
            return true;
        } finally {
            if (!admitted) {
                if (intent?.kind === 'link') intent.event?.preventDefault();
                if (!this.destroyed && this.current?.mount === origin.mount) this.reconcile();
            }
        }
    }
    /** Revoke an observed missing menu before its retained view is destroyed. */
    retire(): void {
        this.current = undefined;
        this.implementation = undefined;
        this.expanded.clear();
        this.source = undefined;
        this.snapshot = undefined;
        this.link = undefined;
    }
    destroy(): void {
        this.destroyed = true;
        this.retire();
    }
}
