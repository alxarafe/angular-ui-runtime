/** SPDX-License-Identifier: Apache-2.0 */
import {
    afterNextRender,
    DestroyRef,
    Directive,
    ElementRef,
    Injector,
    inject,
    input,
    output,
} from '@angular/core';
import { ThemeResolver } from '../theme/theme-runtime.js';
import type { NavigationInteractionPolicy } from '../theme/theme-definition.js';

type DismissReason = 'outside' | 'terminal' | 'escape';
const containers = new WeakMap<Node, (reason: DismissReason) => boolean>();
const pointerObservers = new WeakMap<
    Document,
    { callbacks: Set<(event: PointerEvent) => void>; dispatch: (event: PointerEvent) => void }
>();

/** Internal shared document interaction dispatch for navigation surfaces. */
export function observeNavigationPointer(
    document: Document,
    observer: (event: PointerEvent) => void,
    owner: DestroyRef,
): void {
    let group = pointerObservers.get(document);
    if (!group) {
        const callbacks = new Set<(event: PointerEvent) => void>();
        const dispatch = (event: PointerEvent): void => {
            for (const callback of [...callbacks]) if (callbacks.has(callback)) callback(event);
        };
        group = { callbacks, dispatch };
        pointerObservers.set(document, group);
        document.addEventListener('pointerdown', dispatch, true);
    }
    const registered = group;
    registered.callbacks.add(observer);
    owner.onDestroy(() => {
        registered.callbacks.delete(observer);
        if (!registered.callbacks.size) {
            document.removeEventListener('pointerdown', registered.dispatch, true);
            pointerObservers.delete(document);
        }
    });
}

/** Notify live enclosing containers after an admitted terminal menu activation. */
export function dismissEnclosingNavigation(root: Node): void {
    const enclosing: ((reason: DismissReason) => boolean)[] = [];
    for (let node = root.parentNode; node; node = node.parentNode) {
        const container = containers.get(node);
        if (container) enclosing.push(container);
    }
    for (const container of enclosing) container('terminal');
}

/** Opt-in coordination for a presentation-owned transient navigation surface. */
@Directive({
    selector: '[aurNavigationContainer]',
    standalone: true,
    host: { '(keydown.escape)': 'escape($event)' },
})
export class AurNavigationContainer {
    readonly opened = input.required<boolean>({ alias: 'aurNavigationContainer' });
    readonly toggle = input.required<HTMLElement>({ alias: 'aurNavigationToggle' });
    readonly policy = input<Partial<NavigationInteractionPolicy>>(
        {},
        {
            alias: 'aurNavigationPolicy',
        },
    );
    readonly dismissed = output<'outside' | 'terminal' | 'escape'>({
        alias: 'aurNavigationDismissed',
    });
    private readonly root = inject(ElementRef<HTMLElement>).nativeElement;
    private readonly owner = inject(DestroyRef);
    private readonly resolver = inject(ThemeResolver);

    private readonly injector = inject(Injector);
    private dismissalEpoch = 0;

    constructor() {
        containers.set(this.root, (reason) => this.dismiss(reason));
        const document = this.root.ownerDocument;
        const outside = (event: PointerEvent): void => {
            const path = event.composedPath();
            if (!path.includes(this.root) && !path.includes(this.toggle())) this.dismiss('outside');
        };
        observeNavigationPointer(document, outside, this.owner);
        this.owner.onDestroy(() => containers.delete(this.root));
    }

    private dismiss(reason: DismissReason): boolean {
        if (this.owner.destroyed || !this.root.isConnected || !this.opened()) return false;
        const policy = this.resolver.resolveNavigationPolicy('transient', this.policy());
        if (reason === 'outside' && !policy.closeOnOutsideInteraction) return false;
        if (reason === 'terminal' && !policy.closeOnTerminalActivation) return false;
        const document = this.root.ownerDocument;
        const focused = document.activeElement;
        const toggle = this.toggle();
        const epoch = ++this.dismissalEpoch;
        this.dismissed.emit(reason);
        if (reason === 'escape' && !this.owner.destroyed)
            afterNextRender(
                () => {
                    if (
                        this.owner.destroyed ||
                        epoch !== this.dismissalEpoch ||
                        !this.root.isConnected ||
                        this.opened() ||
                        this.toggle() !== toggle ||
                        !toggle.isConnected ||
                        (document.activeElement !== document.body &&
                            document.activeElement !== focused)
                    )
                        return;
                    toggle.focus();
                },
                { injector: this.injector },
            );
        return true;
    }

    protected escape(event: Event): void {
        if (!(event instanceof KeyboardEvent) || event.defaultPrevented || !this.dismiss('escape'))
            return;
        event.preventDefault();
        event.stopPropagation();
    }
}
