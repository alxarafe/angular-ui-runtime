import {
    afterNextRender,
    type AfterRenderRef,
    type Injector,
    type ViewContainerRef,
} from '@angular/core';

// Shell and nested panel replacements can retain the same application-owned node.
// Keep only one pending restoration for that node, without extending its lifetime.
const pending = new WeakMap<HTMLElement, AfterRenderRef>();

/** A parent may already have detached an owned view before a nested renderer is replaced. */
export function retainedFocusWithin(root: HTMLElement): HTMLElement | undefined {
    return [root, ...root.querySelectorAll<HTMLElement>('*')].find((node) => pending.has(node));
}

/** Opt-in native presentation disclosure: reveal an ancestor before restoring focus. */
export function revealFocusAncestors(node: HTMLElement): void {
    let disclosure = node.closest<HTMLDetailsElement>('details[data-aur-focus-reveal]');
    while (disclosure) {
        disclosure.open = true;
        disclosure =
            disclosure.parentElement?.closest<HTMLDetailsElement>(
                'details[data-aur-focus-reveal]',
            ) ?? null;
    }
}

/** Internal native-node policy; never maps focus to a replacement control. */
export function captureRetainedFocus(
    target: ViewContainerRef,
    roots: readonly Node[],
    injector: Injector,
): () => void {
    const document = target.element.nativeElement.ownerDocument as Document | undefined;
    const focused = document?.activeElement as HTMLElement | null;
    if (!focused || !roots.some((root) => root.contains(focused))) return () => {};
    return () => {
        pending.get(focused)?.destroy();
        const ref = afterNextRender(
            () => {
                pending.delete(focused);
                const active = document?.activeElement;
                if (
                    focused.isConnected &&
                    typeof focused.focus === 'function' &&
                    (!active || active === document?.body)
                ) {
                    revealFocusAncestors(focused);
                    focused.focus({ preventScroll: true });
                }
            },
            { injector },
        );
        pending.set(focused, ref);
    };
}
