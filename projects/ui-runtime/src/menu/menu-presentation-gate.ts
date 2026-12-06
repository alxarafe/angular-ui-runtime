/** SPDX-License-Identifier: Apache-2.0 */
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
    readonly path: string;
    readonly activationKey: string;
    readonly activation: object;
    readonly disclosure?: object;
}
interface MenuProjection {
    readonly binding: object;
    readonly mount: object;
    readonly items: ReadonlyMap<string, ItemEpoch>;
    readonly context: MenuPresentationContext;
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
    ) {}

    update(
        source: MenuDefinition,
        implementation: unknown,
        link?: MenuLinkActivationHandler,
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
        const expanded = new Set<object>();
        const project = (
            children: readonly MenuItem[],
            ancestors: readonly string[],
            blocked: boolean,
        ): readonly MenuPresentationItem[] =>
            Object.freeze(
                children.map((item) => {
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
                    if (disclosure && this.expanded.has(disclosure)) expanded.add(disclosure);
                    items.set(item.id, {
                        item,
                        disabled,
                        path,
                        activationKey,
                        activation,
                        disclosure,
                    });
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
                        children: project(item.children ?? [], [...ancestors, item.id], disabled),
                    });
                }),
            );
        const tree = project(menu.items, [], false);
        this.expanded = expanded;
        const context: MenuPresentationContext = Object.freeze({
            id: menu.id,
            kind: menu.kind,
            label: menu.label,
            items: tree,
            request: (intent: MenuPresentationIntent) => this.request(origin, intent),
        });
        const origin: MenuProjection = { binding, mount, items, context };
        this.implementation = implementation;
        this.current = origin;
        this.link = link;
        return origin;
    }
    private link?: MenuLinkActivationHandler;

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
                const changed = this.expanded.has(now.disclosure) !== intent.expanded;
                if (intent.expanded) this.expanded.add(now.disclosure);
                else this.expanded.delete(now.disclosure);
                if (changed) this.changed();
                admitted = true;
                return true;
            }
            if (now.disabled || now.activation !== before.activation) return false;
            if (intent.kind === 'select' && now.item.action) {
                this.selected(Object.freeze({ menuId: current.context.id, itemId: now.item.id }));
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
