/** SPDX-License-Identifier: Apache-2.0 */
// Cancellation epochs for explicit reveal/theme activation, never field or document state.
const navigation = new WeakMap<object, number>();
export const focusNavigationVersion = (owner: object): number => navigation.get(owner) ?? 0;
export function beginFocusNavigation(owner: object): void {
    navigation.set(owner, focusNavigationVersion(owner) + 1);
}

/** Only native pointer/Tab departures qualify. Programmatic focus/blur alone never does. */
export function observeUserBlur(root: HTMLElement, capture: () => () => void): () => void {
    const document = root.ownerDocument;
    let origin: EventTarget | null = null;
    let pointerDeparture = false;
    let pending: (() => void) | undefined;
    const pointer = (event: PointerEvent) => {
        pending = undefined;
        pointerDeparture = true;
        origin =
            event.isTrusted &&
            !root.contains(event.target as Node) &&
            root.contains(document.activeElement)
                ? document.activeElement
                : null;
    };
    const key = (event: KeyboardEvent) => {
        pending = undefined;
        pointerDeparture = false;
        origin =
            event.isTrusted && event.key === 'Tab' && root.contains(event.target as Node)
                ? event.target
                : null;
    };
    const clear = () => {
        origin = null;
    };
    const click = (event: MouseEvent) => {
        const commit = pending;
        pending = undefined;
        clear();
        if (event.isTrusted) commit?.();
    };
    const cancel = () => {
        clear();
        pending = undefined;
    };
    const blur = (event: FocusEvent) => {
        const userLeft =
            event.isTrusted &&
            event.target === origin &&
            !root.contains(event.relatedTarget as Node | null);
        clear();
        if (userLeft) {
            const commit = capture();
            // Let the completed pointer action identify a theme/refresh/reveal before
            // committing its blur. Holding a pointer down must not commit prematurely.
            if (pointerDeparture) pending = commit;
            else commit();
        }
    };
    document.addEventListener('pointerdown', pointer, true);
    document.addEventListener('pointercancel', cancel, true);
    document.addEventListener('keydown', key, true);
    document.addEventListener('keyup', clear, true);
    document.addEventListener('click', click, true);
    root.addEventListener('focusout', blur);
    return () => {
        document.removeEventListener('pointerdown', pointer, true);
        document.removeEventListener('pointercancel', cancel, true);
        document.removeEventListener('keydown', key, true);
        document.removeEventListener('keyup', clear, true);
        document.removeEventListener('click', click, true);
        root.removeEventListener('focusout', blur);
    };
}
