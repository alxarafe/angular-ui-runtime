/** SPDX-License-Identifier: Apache-2.0 */
import assert from 'node:assert/strict';
import test from 'node:test';
import { reflectComponentType } from '@angular/core';
import { AurMenuPresentationOutlet } from '../out-tsc/tests/projects/ui-runtime/src/public-api.js';
import {
    MenuPresentationGate,
    menuFocusEpoch,
    menuDismissalFocus,
} from '../out-tsc/tests/projects/ui-runtime/src/menu/menu-presentation-gate.js';

const menu = (group = {}, child = {}) => ({
    id: 'ops',
    kind: 'primary',
    label: 'Operations',
    items: [
        {
            id: 'group',
            label: 'Group',
            action: 'open-group',
            ...group,
            children: [{ id: 'child', label: 'Child', action: 'opaque', ...child }],
        },
        { id: 'link', label: 'Link', href: '#native' },
    ],
});
const select = (itemId) => ({ kind: 'select', itemId });
const expand = (expanded) => ({ kind: 'expand', itemId: 'group', expanded });
const focus = (itemId, role = 'activation') => ({ itemId, role });
function probe(source = menu()) {
    const selections = [];
    const links = [];
    let changed = 0;
    let reconciled = 0;
    let implementation = {};
    let exclusive = false;
    let policy;
    let handler = (event) => links.push(event);
    const update = () => {
        if (!source) {
            gate.retire();
            return undefined;
        }
        return gate.update(source, implementation, handler, exclusive, policy);
    };
    const gate = new MenuPresentationGate(
        (value) => selections.push(value),
        () => changed++,
        () => reconciled++,
        update,
    );
    return {
        gate,
        update,
        selections,
        links,
        setMenu: (value) => {
            source = value;
        },
        replace: () => {
            implementation = {};
        },
        setPolicy: (value) => {
            policy = value;
        },
        setExclusive: (value) => {
            exclusive = value;
        },
        setHandler: (value) => {
            handler = value;
        },
        changes: () => changed,
        reconciliations: () => reconciled,
    };
}

// A structural event seam; real anchor clicks, native modifiers and keyboard behavior
// are verified through the installed APF browser consumer in the integration units.
function click(attributes = { href: '#native' }, flags = {}) {
    const anchor = {
        tagName: 'A',
        getAttribute: (name) => attributes[name] ?? null,
        hasAttribute: (name) => Object.hasOwn(attributes, name),
        ownerDocument: { querySelector: () => null },
    };
    return {
        type: 'click',
        currentTarget: anchor,
        eventPhase: 2,
        cancelable: true,
        defaultPrevented: false,
        button: 0,
        ...flags,
        preventDefault() {
            this.defaultPrevented = true;
        },
    };
}
const link = (event) => ({ kind: 'link', itemId: 'link', event });

test('menu projection is immutable, preserves order and hides opaque action references', () => {
    const source = menu();
    const h = probe(source);
    const p = h.update();
    assert.deepEqual(
        p.context.items.map((item) => item.id),
        ['group', 'link'],
    );
    assert.deepEqual(p.context.items[0].activation, { kind: 'action' });
    assert.equal(p.context.items[0].children[0].activation.action, undefined);
    assert(Object.isFrozen(p.context));
    assert(Object.isFrozen(p.context.items));
    assert(Object.isFrozen(p.context.items[0].children));
    assert(Object.isFrozen(p.context.items[0].children[0].activation));
    source.items[0].label = 'Changed in place';
    assert.equal(h.update().context.items[0].label, 'Group');
    assert.deepEqual(h.selections, []);
    assert.equal(h.changes(), 0);
});

test('expansion is explicit and independent of activation, permissions and theme mounts', () => {
    const h = probe();
    const first = h.update();
    assert.equal(first.context.request(expand(true)), true);
    assert.equal(first.context.request(expand(true)), true);
    assert.equal(h.changes(), 1);
    assert.equal(h.update().context.items[0].expanded, true);
    assert.deepEqual(h.selections, []);
    h.setMenu(menu({ disabled: true }));
    const blocked = h.update();
    assert.equal(blocked.context.items[0].children[0].disabled, true);
    assert.equal(blocked.context.request(select('group')), false);
    assert.equal(blocked.context.request(select('child')), false);
    assert.equal(first.context.request(expand(false)), true);
    assert.equal(blocked.context.request(expand(true)), true);
    h.replace();
    const next = h.update();
    assert.notEqual(next.mount, first.mount);
    assert.equal(next.binding, first.binding);
    assert.equal(next.context.items[0].expanded, true);
    assert.equal(blocked.context.request(expand(false)), false);
    assert.equal(
        menuFocusEpoch(next, focus('group', 'disclosure')),
        menuFocusEpoch(first, focus('group', 'disclosure')),
    );
    assert.equal(menuFocusEpoch(next, focus('group')), undefined);
});

test('activation epochs survive labels and reorder but retire on permissions, destination and removal', () => {
    const h = probe();
    const first = h.update();
    const renamed = menu({ label: 'Renamed' }, { current: true });
    renamed.items.reverse();
    h.setMenu(renamed);
    assert.equal(first.context.request(select('child')), true);
    h.setMenu(menu({ disabled: true }));
    assert.equal(first.context.request(select('child')), false);
    h.setMenu(menu());
    const enabled = h.update();
    assert.equal(first.context.request(select('child')), false);
    assert.equal(enabled.context.request(select('child')), true);
    h.setMenu(menu({}, { action: 'replacement' }));
    assert.equal(enabled.context.request(select('child')), false);
    const replacement = h.update();
    h.setMenu({ ...menu(), items: [menu().items[1]] });
    assert.equal(replacement.context.request(select('child')), false);
    h.setMenu(menu({}, { action: 'replacement' }));
    assert.equal(replacement.context.request(select('child')), false);
    assert.equal(h.update().context.request(select('child')), true);
    assert.deepEqual(
        h.selections,
        Array.from({ length: 3 }, () => ({ menuId: 'ops', itemId: 'child' })),
    );
});

test('group lifetime and reparenting retire disclosure and focus without reviving old requests', () => {
    const h = probe();
    const original = h.update();
    original.context.request(expand(true));
    const leaf = menu();
    leaf.items[0] = { id: 'group', label: 'Group', action: 'open-group' };
    h.setMenu(leaf);
    assert.equal(original.context.request(expand(false)), false);
    h.setMenu(menu());
    const again = h.update();
    assert.equal(again.context.items[0].expanded, false);
    assert.notEqual(
        menuFocusEpoch(again, focus('group', 'disclosure')),
        menuFocusEpoch(original, focus('group', 'disclosure')),
    );
    const moved = menu();
    moved.items.push(moved.items[0].children[0]);
    moved.items[0].children = [];
    h.setMenu(moved);
    assert.equal(again.context.request(select('child')), false);
    const reparented = h.update();
    assert.equal(reparented.context.request(select('child')), true);
    h.setMenu({ ...moved, id: 'other' });
    assert.equal(reparented.context.request(select('child')), false);
    assert.notEqual(h.update().binding, reparented.binding);
});

test('link admission preserves synchronous cancellation and native modifiers without action output', () => {
    const h = probe();
    const p = h.update();
    const ordinary = click();
    assert.equal(p.context.request(link(ordinary)), true);
    assert.equal(h.links.length, 1);
    assert.equal(h.links[0].menuId, 'ops');
    assert.equal(h.links[0].itemId, 'link');
    h.links[0].preventDefault();
    assert.equal(ordinary.defaultPrevented, false);
    const cancelled = click();
    h.setHandler((event) => event.preventDefault());
    assert.equal(p.context.request(link(cancelled)), true);
    assert.equal(cancelled.defaultPrevented, true);
    h.setHandler((event) => h.links.push(event));
    const modified = click(undefined, { ctrlKey: true });
    assert.equal(p.context.request(link(modified)), true);
    assert.equal(modified.defaultPrevented, false);
    assert.equal(h.links.length, 1);
    assert.deepEqual(h.selections, []);
});

test('stale, blocked, mismatched, replayed and destroyed link requests cancel the originating event', () => {
    const h = probe();
    const p = h.update();
    for (const event of [click({ href: '#wrong' }), click(undefined, { eventPhase: 0 })]) {
        assert.equal(p.context.request(link(event)), false);
        assert.equal(event.defaultPrevented, true);
    }
    const used = click();
    assert.equal(p.context.request(link(used)), true);
    assert.equal(p.context.request(link(used)), false);
    assert.equal(used.defaultPrevented, true);
    const changed = menu();
    changed.items[1].href = '#new';
    h.setMenu(changed);
    const stale = click();
    assert.equal(p.context.request(link(stale)), false);
    assert.equal(stale.defaultPrevented, true);
    const next = h.update();
    changed.items[1].disabled = true;
    h.setMenu({ ...changed });
    const blocked = click({ href: '#new' });
    assert.equal(next.context.request(link(blocked)), false);
    assert.equal(blocked.defaultPrevented, true);
    h.gate.destroy();
    const destroyed = click({ href: '#new' });
    assert.equal(next.context.request(link(destroyed)), false);
    assert.equal(destroyed.defaultPrevented, true);
    assert.equal(h.links.length, 1);
});

test('invalid projections reject atomically and invalid intents reconcile only the current mount', () => {
    const h = probe();
    const p = h.update();
    h.setMenu({ ...menu(), items: [menu().items[0], menu().items[0]] });
    assert.throws(h.update, /Invalid menu/);
    h.setMenu(menu());
    assert.equal(p.context.request(select('missing')), false);
    assert.equal(p.context.request({ kind: 'expand', itemId: 'link', expanded: true }), false);
    assert.equal(p.context.request({ kind: 'unknown', itemId: 'group' }), false);
    assert.equal(h.reconciliations(), 3);
    h.replace();
    assert.equal(p.context.request(select('group')), false);
    assert.equal(h.reconciliations(), 3);
    assert.equal(reflectComponentType(AurMenuPresentationOutlet).isStandalone, true);
});

test('an authoritative removal retires the whole binding before view destruction', () => {
    const h = probe();
    const original = h.update();
    original.context.request(expand(true));
    h.setMenu(undefined);
    assert.equal(original.context.request(select('child')), false);
    const event = click();
    assert.equal(original.context.request(link(event)), false);
    assert.equal(event.defaultPrevented, true);
    h.setMenu(menu());
    const replacement = h.update();
    assert.notEqual(replacement.binding, original.binding);
    assert.equal(replacement.context.items[0].expanded, false);
    assert.equal(original.context.request(expand(true)), false);
    assert.equal(replacement.context.request(select('child')), true);
    assert.equal(h.selections.length, 1);
});

test('exclusive presentation closes only siblings atomically and preserves independent nested state', () => {
    const group = (id, children) => ({ id, label: id, children });
    const leaf = (id) => ({ id, label: id, action: id });
    const source = {
        id: 'ops',
        kind: 'primary',
        label: 'Operations',
        items: [
            group('a', [group('a1', [leaf('a-leaf')]), group('a2', [leaf('a-leaf2')])]),
            group('b', [leaf('b-leaf')]),
        ],
    };
    const h = probe(source);
    h.setExclusive(true);
    const p = h.update();
    const set = (itemId, expanded = true) =>
        p.context.request({ kind: 'expand', itemId, expanded });
    const open = () => {
        const result = [];
        const visit = (items) => {
            for (const item of items) {
                if (item.expanded) result.push(item.id);
                visit(item.children);
            }
        };
        visit(h.update().context.items);
        return result;
    };
    assert.equal(set('a'), true);
    assert.equal(set('a1'), true);
    assert.deepEqual(open(), ['a', 'a1']);
    assert.equal(set('a2'), true);
    assert.deepEqual(open(), ['a', 'a2']);
    const before = h.changes();
    assert.equal(set('b'), true);
    assert.equal(h.changes(), before + 1);
    assert.deepEqual(open(), ['a2', 'b']);
    assert.equal(set('a'), true);
    assert.deepEqual(open(), ['a', 'a2']);
    assert.deepEqual(h.selections, []);
});

test('switching from multiple to exclusive keeps the last opened sibling, not the first in tree order', () => {
    const source = menu();
    source.items.push({
        id: 'later',
        label: 'Later',
        children: [{ id: 'later-child', label: 'Later child', action: 'later' }],
    });
    const h = probe(source);
    const first = h.update();
    first.context.request({ kind: 'expand', itemId: 'later', expanded: true });
    h.update();
    first.context.request(expand(true));
    h.update();
    assert.deepEqual(
        h
            .update()
            .context.items.filter((item) => item.expanded)
            .map((item) => item.id),
        ['group', 'later'],
    );
    h.replace();
    h.setExclusive(true);
    const next = h.update();
    assert.deepEqual(
        next.context.items.filter((item) => item.expanded).map((item) => item.id),
        ['group'],
    );
    assert.equal(first.context.request(expand(false)), false);
    assert.deepEqual(h.selections, []);
    h.replace();
    h.setExclusive(false);
    assert.deepEqual(
        h
            .update()
            .context.items.filter((item) => item.expanded)
            .map((item) => item.id),
        ['group'],
    );
});

test('policy dismissal is controlled, mount-scoped and terminal only', () => {
    const h = probe();
    h.setPolicy({
        exclusiveExpansion: true,
        closeOnOutsideInteraction: true,
        closeOnTerminalActivation: true,
    });
    let p = h.update();
    assert.equal(p.context.request(expand(true)), true);
    p = h.update();
    assert.equal(p.context.request(select('group')), true);
    assert.equal(h.update().context.items[0].expanded, true);
    assert.equal(p.context.request(select('child')), true);
    assert.equal(h.update().context.items[0].expanded, false);
    p = h.update();
    p.context.request(expand(true));
    assert.equal(h.gate.dismissOutside({}), false);
    assert.equal(h.gate.dismissOutside(p.mount), true);
    assert.equal(h.update().context.items[0].expanded, false);
});

test('disabled policy preserves expansion and rejected leaf cannot dismiss', () => {
    const h = probe(menu({}, { disabled: true }));
    h.setPolicy({
        exclusiveExpansion: false,
        closeOnOutsideInteraction: false,
        closeOnTerminalActivation: true,
    });
    const p = h.update();
    p.context.request(expand(true));
    assert.equal(p.context.request(select('child')), false);
    assert.equal(h.gate.dismissOutside(p.mount), false);
    assert.equal(h.update().context.items[0].expanded, true);
});

test('dismissal focus resolves the surviving disclosure without restoring a retired mount', () => {
    const h = probe();
    h.setPolicy({
        exclusiveExpansion: true,
        closeOnOutsideInteraction: true,
        closeOnTerminalActivation: true,
    });
    h.update().context.request(expand(true));
    const before = h.update();
    assert.equal(menuDismissalFocus(before, before, focus('child')), undefined);
    assert.equal(h.gate.dismissOutside(before.mount), true);
    const after = h.update();
    assert.deepEqual(
        menuDismissalFocus(before, after, focus('child')),
        focus('group', 'disclosure'),
    );
    assert.equal(menuDismissalFocus(before, after, focus('link')), undefined);
    h.replace();
    assert.equal(menuDismissalFocus(before, h.update(), focus('child')), undefined);
});

test('outside dismissal distinguishes outlet descendants and live presentation-owned popup roots', async () => {
    const { menuInteractionInside } =
        await import('../out-tsc/tests/projects/ui-runtime/src/menu/menu-presentation-outlet.js');
    const root = new EventTarget();
    const popup = new EventTarget();
    const child = new EventTarget();
    const unrelated = new EventTarget();
    let roots = [popup];
    const presentation = { interactionRoots: () => roots };
    assert.equal(menuInteractionInside([child, root], root), true);
    assert.equal(menuInteractionInside([child, popup], root, presentation), true);
    assert.equal(menuInteractionInside([unrelated], root, presentation), false);
    assert.equal(menuInteractionInside([popup], root), false);
    roots = [];
    assert.equal(menuInteractionInside([child, popup], root, presentation), false);
});

test('dismissal focus ownership follows live external popup roots', async () => {
    const { menuInteractionOwnsFocus } =
        await import('../out-tsc/tests/projects/ui-runtime/src/menu/menu-presentation-outlet.js');
    const child = {};
    const other = {};
    const root = { contains: (node) => node === other };
    const popup = { contains: (node) => node === child };
    let roots = [popup, new EventTarget()];
    const presentation = { interactionRoots: () => roots };
    assert.equal(menuInteractionOwnsFocus(other, root, presentation), true);
    assert.equal(menuInteractionOwnsFocus(child, root, presentation), true);
    assert.equal(menuInteractionOwnsFocus({}, root, presentation), false);
    roots = [];
    assert.equal(menuInteractionOwnsFocus(child, root, presentation), false);
});

test('coexisting menu owners resolve dismissal independently', () => {
    const permanent = probe();
    const transient = probe();
    permanent.setPolicy({
        exclusiveExpansion: false,
        closeOnOutsideInteraction: false,
        closeOnTerminalActivation: false,
    });
    transient.setPolicy({
        exclusiveExpansion: true,
        closeOnOutsideInteraction: true,
        closeOnTerminalActivation: true,
    });
    const a = permanent.update();
    const b = transient.update();
    a.context.request(expand(true));
    b.context.request(expand(true));
    assert.equal(permanent.gate.dismissOutside(a.mount), false);
    assert.equal(transient.gate.dismissOutside(b.mount), true);
    assert.equal(permanent.update().context.items[0].expanded, true);
    b.context.request(expand(true));
    assert.equal(b.context.request(select('child')), true);
    assert.equal(transient.update().context.items[0].expanded, false);
    assert.equal(permanent.update().context.items[0].expanded, true);
});

test('explicit root scopes isolate terminal and outside dismissal within one menu', () => {
    const source = menu({ interactionMode: 'permanent' });
    source.items.push({
        id: 'popup',
        label: 'Popup',
        interactionMode: 'transient',
        children: [{ id: 'leaf', label: 'Leaf', action: 'open' }],
    });
    const gate = new MenuPresentationGate(
        () => {},
        () => {},
        () => {},
    );
    const implementation = {};
    const resolve = (mode) => ({
        exclusiveExpansion: mode === 'transient',
        closeOnOutsideInteraction: mode === 'transient',
        closeOnTerminalActivation: mode === 'transient',
    });
    const update = () => gate.update(source, implementation, undefined, false, undefined, resolve);
    const p = update();
    p.context.request(expand(true));
    p.context.request({ kind: 'expand', itemId: 'popup', expanded: true });
    assert.equal(update().context.items[0].expanded, true);
    assert.equal(update().context.items[2].expanded, true);
    assert.equal(p.context.request(select('leaf')), true);
    assert.equal(update().context.items[0].expanded, true);
    assert.equal(update().context.items[2].expanded, false);
    p.context.request({ kind: 'expand', itemId: 'popup', expanded: true });
    assert.equal(gate.dismissOutside(p.mount), true);
    assert.equal(update().context.items[0].expanded, true);
    assert.equal(update().context.items[2].expanded, false);
    assert.throws(
        () => gate.update(menu({}, { interactionMode: 'transient' }), implementation),
        /Invalid menu definition/,
    );
});

test('pointer interaction in another scope dismisses only eligible scopes', () => {
    const source = menu({ interactionMode: 'permanent' });
    source.items.push({
        id: 'popup',
        label: 'Popup',
        interactionMode: 'transient',
        children: [{ id: 'leaf', label: 'Leaf', action: 'open' }],
    });
    const gate = new MenuPresentationGate(
        () => {},
        () => {},
        () => {},
    );
    const implementation = {};
    const resolve = (mode) => ({
        exclusiveExpansion: mode === 'transient',
        closeOnOutsideInteraction: mode === 'transient',
        closeOnTerminalActivation: false,
    });
    const update = () => gate.update(source, implementation, undefined, false, undefined, resolve);
    const p = update();
    p.context.request(expand(true));
    p.context.request({ kind: 'expand', itemId: 'popup', expanded: true });
    assert.equal(gate.dismissOutsideScope(p.mount, 'leaf'), false);
    assert.equal(gate.dismissOutsideScope(p.mount, 'unknown'), false);
    assert.equal(gate.dismissOutsideScope({}, p.context.items[0].id), false);
    assert.equal(gate.dismissOutsideScope(p.mount, p.context.items[0].id), true);
    assert.equal(update().context.items[0].expanded, true);
    assert.equal(update().context.items[2].expanded, false);
});

test('legacy navigation bridge preserves semantic identities and native link metadata', async () => {
    const { legacyNavigationMenu } =
        await import('../out-tsc/tests/projects/ui-runtime/src/structure/legacy-navigation-menu.js');
    const source = [
        {
            id: 'group',
            label: 'Group',
            children: [
                { id: 'leaf', label: 'Leaf' },
                {
                    id: 'link',
                    label: 'Link',
                    href: '#native',
                    target: '_blank',
                    download: '',
                    current: true,
                },
                { id: 'disabled', label: 'Disabled', disabled: true },
            ],
        },
    ];
    const result = legacyNavigationMenu('legacy', 'Navigation', source);
    const group = result.items[0];
    assert.equal(group.action, undefined);
    assert.equal(group.children[0].action, 'leaf');
    assert.equal(group.children[1].href, '#native');
    assert.equal(group.children[1].target, '_blank');
    assert.equal(group.children[1].download, '');
    assert.equal(group.children[1].current, true);
    assert.equal(group.children[1].action, undefined);
    assert.equal(group.children[2].disabled, true);
    assert(Object.isFrozen(group.children));
    assert.throws(() => legacyNavigationMenu('legacy', 'Navigation', [source[0], source[0]]));
    const cycle = { id: 'cycle', label: 'Cycle', children: [] };
    cycle.children.push(cycle);
    assert.throws(() => legacyNavigationMenu('legacy', 'Navigation', [cycle]));
});

test('adapted legacy navigation uses controlled admission and shell placement fallback', async () => {
    const { legacyNavigationMenu } =
        await import('../out-tsc/tests/projects/ui-runtime/src/structure/legacy-navigation-menu.js');
    const { composeMenus } =
        await import('../out-tsc/tests/projects/ui-runtime/src/menu/menu-definition.js');
    const adapted = legacyNavigationMenu('legacy-navigation', 'Navigation', [
        {
            id: 'group',
            label: 'Group',
            children: [
                { id: 'child', label: 'Select' },
                { id: 'blocked', label: 'Blocked', disabled: true },
                { id: 'link', label: 'Link', href: '#native' },
            ],
        },
    ]);
    const placement = { menuId: adapted.id, region: 'sidebar', interactionMode: 'transient' };
    const placed = composeMenus([adapted], [placement], ['sidebar']);
    assert.equal(placed.menus[0].region, 'sidebar');
    assert.equal(placed.menus[0].interactionMode, 'transient');
    const overflow = composeMenus([adapted], [placement], []);
    assert.equal(overflow.menus[0].region, null);
    assert.equal(overflow.menus[0].interactionMode, undefined);
    assert.deepEqual(overflow.diagnostics, [{ code: 'unavailable-region', menuId: adapted.id }]);
    const h = probe(placed.menus[0].menu);
    h.setPolicy({
        exclusiveExpansion: true,
        closeOnOutsideInteraction: true,
        closeOnTerminalActivation: true,
    });
    const p = h.update();
    assert.equal(p.context.request(expand(true)), true);
    assert.equal(p.context.request(select('blocked')), false);
    assert.equal(h.update().context.items[0].expanded, true);
    assert.equal(p.context.request(select('child')), true);
    assert.deepEqual(h.selections, [{ menuId: adapted.id, itemId: 'child' }]);
    assert.equal(h.update().context.items[0].expanded, false);
    h.setHandler((event) => event.preventDefault());
    const native = click();
    assert.equal(h.update().context.request(link(native)), true);
    assert.equal(native.defaultPrevented, true);
    assert.equal(h.selections.length, 1);
});

test('container dismissal follows owner policy even without expanded branches', () => {
    const source = menu();
    const reasons = [];
    let open = true;
    const gate = new MenuPresentationGate(
        () => {},
        () => {},
        () => {},
        () => {},
        () => {},
        (mount, reason) => {
            if (!open) return false;
            open = false;
            reasons.push(reason);
            return true;
        },
    );
    const implementation = {};
    const policy = {
        exclusiveExpansion: true,
        closeOnOutsideInteraction: true,
        closeOnTerminalActivation: true,
    };
    const p = gate.update(source, implementation, undefined, false, policy);
    assert.equal(gate.dismissOutside({}), false);
    assert.equal(gate.dismissOutside(p.mount), true);
    assert.equal(gate.dismissOutside(p.mount), false);
    open = true;
    assert.equal(p.context.request(select('child')), true);
    assert.deepEqual(reasons, ['outside', 'terminal']);
    open = true;
    gate.update(source, implementation, undefined, false, {
        ...policy,
        closeOnOutsideInteraction: false,
        closeOnTerminalActivation: false,
    });
    assert.equal(gate.dismissOutside(p.mount), false);
    assert.equal(p.context.request(select('child')), true);
    assert.equal(open, true);
});

test('wrapper Escape is admitted only for the live mount independently of policy', () => {
    const reasons = [];
    const gate = new MenuPresentationGate(
        () => {},
        () => {},
        () => {},
        () => {},
        () => {},
        (mount, reason) => {
            reasons.push(reason);
            return true;
        },
    );
    const source = menu();
    const p = gate.update(source, {}, undefined, false);
    assert.equal(p.context.dismissContainerOnEscape(), true);
    const next = gate.update(source, {}, undefined, false);
    assert.equal(p.context.dismissContainerOnEscape(), false);
    assert.equal(next.context.dismissContainerOnEscape(), true);
    gate.destroy();
    assert.equal(next.context.dismissContainerOnEscape(), false);
    assert.deepEqual(reasons, ['escape', 'escape']);
});
