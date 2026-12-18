/** SPDX-License-Identifier: Apache-2.0 */
import type { ThemeNavigationItem } from './theme-ports.js';
import { snapshotMenus, type MenuDefinition, type MenuItem } from '../menu/menu-definition.js';

/** Internal bridge: legacy leaf selections are opaque actions, not routes. */
export function legacyNavigationMenu(
    ownerId: string,
    label: string,
    items: readonly ThemeNavigationItem[],
): MenuDefinition {
    const ancestors = new Set<ThemeNavigationItem>();
    function convert(item: ThemeNavigationItem, depth: number): MenuItem {
        if (depth > 128 || ancestors.has(item)) throw new Error('Invalid legacy navigation');
        ancestors.add(item);
        const children = item.children?.map((child) => convert(child, depth + 1));
        ancestors.delete(item);
        return {
            id: item.id,
            label: item.label,
            ...(item.href
                ? { href: item.href, target: item.target, download: item.download }
                : !children?.length
                  ? { action: item.id }
                  : {}),
            disabled: item.disabled,
            current: item.current,
            ...(children === undefined ? {} : { children }),
        };
    }
    return snapshotMenus([
        { id: ownerId, kind: 'primary', label, items: items.map((item) => convert(item, 0)) },
    ])[0];
}
