import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const read = (file) => readFileSync(file, 'utf8');

test('native navigation captions share the existing passive action face, not another renderer or event gate', () => {
    // These are the official structural implementations. Omission must not add
    // a DOM wrapper, and a theme-specific caption must not replace the trigger.
    const owners = {
        'projects/ui-runtime/src/form/form-tabs-presentation.ts': 1,
        'projects/ui-runtime/src/menu/menu-presentation.ts': 3,
        'projects/ui-runtime/src/menu/menu-overflow-presentation.ts': 2,
        'packages/themes/default/src/structure.ts': 2,
        'packages/themes/cyberpunk/src/menu.ts': 3,
        'packages/themes/cyberpunk/src/menu-tree.html': 1,
        'packages/themes/cyberpunk/src/navigation-tree.html': 2,
        'packages/themes/vintage/src/menu.ts': 3,
        'packages/themes/vintage/src/navigation-tree.html': 3,
        'packages/themes/vintage/src/menu-overflow.ts': 2,
    };
    for (const [path, count] of Object.entries(owners)) {
        const source = read(path);
        assert.equal([...source.matchAll(/\*aurActionFace=/g)].length, count, path);
        assert.equal([...source.matchAll(/;\s*navigation:\s*true/g)].length, count, path);
        const controls = [...source.matchAll(/<(button|a|summary)\b[^>]*>[\s\S]*?<\/\1\s*>/g)];
        assert.equal(
            controls.filter(([control]) => control.includes('*aurActionFace=')).length,
            count,
            path,
        );
    }
    const directive = read('projects/ui-runtime/src/theme/action-face.ts');
    assert.match(
        directive,
        /this\.navigation\(\)\s*\?\s*\['navigationFace', 'actionFace'\]\s*:\s*'actionFace'/,
    );
    assert.equal([...directive.matchAll(/resolvePresentationSlot\(/g)].length, 1);
    assert.equal([...directive.matchAll(/createComponent\(/g)].length, 1);
    assert(!directive.includes('new InjectionToken'));
    assert(!directive.includes('providers:'));
    for (const theme of ['default', 'alternative', 'cyberpunk', 'vintage', 'high-contrast']) {
        const source = read(`packages/themes/${theme}/src/public-api.ts`);
        assert(!source.includes('navigationFace:'));
    }
});

test('typed navigation uses exact owner and role identities; legacy and overflow do not invent owners', () => {
    const menu = read('projects/ui-runtime/src/menu/menu-presentation.ts');
    assert.match(menu, /\[\s*'menu-activation',\s*context\(\)\.id,\s*item\(\)\.id\]/);
    assert.match(menu, /\[\s*'menu-disclosure',\s*context\(\)\.id,\s*item\.id\]/);
    const tabs = read('projects/ui-runtime/src/form/form-tabs-presentation.ts');
    assert.match(tabs, /\[\s*'tab',\s*context\(\)\.id,\s*tab\.id\]/);
    const overflow = read('projects/ui-runtime/src/menu/menu-overflow-presentation.ts');
    assert.match(overflow, /\[\s*'menu-overflow',\s*undefined,\s*'toggle'\]/);
    assert.match(overflow, /\[\s*'menu-overflow',\s*undefined,\s*'close'\]/);
    for (const path of [
        'packages/themes/default/src/structure.ts',
        'packages/themes/cyberpunk/src/navigation-tree.html',
        'packages/themes/vintage/src/navigation-tree.html',
    ])
        assert.match(read(path), /\[\s*'navigation-activation',\s*undefined,\s*item\.id\]/);
});

test('standalone legacy navigation explicitly opts into the existing controlled outlet', () => {
    const source = read('projects/ui-runtime/src/structure/theme-outlets.ts');
    const outlet = source.slice(
        source.indexOf("selector: 'aur-theme-navigation'"),
        source.indexOf('/** Projected views belong'),
    );
    assert.match(outlet, /@if \(controlledMenu\(\); as menu\)/);
    assert.match(outlet, /<aur-menu-presentation-outlet/);
    assert.match(outlet, /\[interactionMode\]="interactionMode\(\)"/);
    assert.match(outlet, /\[linkActivation\]="linkActivation\(\)"/);
    assert.match(outlet, /legacyNavigationMenu\(\s*'legacy-navigation'/);
    assert.match(outlet, /this\.selected\.emit\(Object\.freeze\(\{ itemId: value\.itemId \}\)\)/);
    assert.match(outlet, /this\.resolver\.resolve\(ThemeArtifact\.Navigation\)/);
    assert.match(outlet, /this\.rendered = undefined/);
});

test('shell legacy opt-in reuses typed composition and preserves legacy event routing', () => {
    const source = read('projects/ui-runtime/src/structure/theme-outlets.ts');
    const shell = source.slice(
        source.indexOf('export class ThemeShellOutlet'),
        source.indexOf("selector: 'aur-theme-navigation'"),
    );
    assert.match(
        shell,
        /this\.menus\(\) === undefined && this\.navigationPlacement\(\) !== undefined/,
    );
    assert.match(shell, /legacyNavigationMenu\(\s*'legacy-navigation'/);
    assert.match(shell, /composeMenus\(/);
    assert.match(shell, /menuId: 'legacy-navigation', \.\.\.this\.navigationPlacement\(\)!/);
    assert.match(
        shell,
        /this\.controlledLegacy\(\) \? this\.linkActivation\(\) : this\.menuLinkActivation\(\)/,
    );
    assert.match(
        shell,
        /this\.navigationSelected\.emit\(\s*Object\.freeze\(\s*\{\s*itemId:\s*value\.itemId\s*,?\s*\}\s*,?\s*\)\s*,?\s*\)/,
    );
    assert.match(
        shell,
        /this\.menus\(\) === undefined && !this\.controlledLegacy\(\) \? this\.navigation\(\) : \[\]/,
    );
});

test('specialized typed menus identify interaction items from their own markup', () => {
    for (const theme of ['cyberpunk', 'vintage']) {
        const source = read(`packages/themes/${theme}/src/menu.ts`);
        const markup =
            theme === 'cyberpunk' ? read('packages/themes/cyberpunk/src/menu-tree.html') : source;
        assert.match(markup, /\[attr\.data-aur-menu-item\]="item\.id"/);
        assert.match(source, /interactionItem\(path: readonly EventTarget\[\]\)/);
        assert.match(source, /if \(target === root\) break/);
        assert.match(source, /!root\.contains\(element\)/);
        assert.match(source, /element\.getAttribute\('data-aur-menu-item'\)/);
    }
});

test('Cyberpunk compact panel retires its cached identity on removal and destruction', () => {
    const source = read('packages/themes/cyberpunk/src/menu.ts');
    assert.match(
        source,
        /if \(!panel\) \{\s*this\.previousPanel = undefined;\s*this\.compact = false;\s*return;/,
    );
    assert.match(source, /panel !== this\.previousPanel/);
    assert.match(source, /const render = afterEveryRender\(update\)/);
    assert.match(
        source,
        /onDestroy\(\(\) => \{[\s\S]*?removeEventListener\('change', update\);\s*render\.destroy\(\);\s*this\.previousPanel = undefined;\s*this\.compact = false;/,
    );
});

test('Cyberpunk implements controlled container dismissal only for its live compact panel', () => {
    const source = read('packages/themes/cyberpunk/src/menu.ts');
    const method = source.slice(
        source.indexOf('    dismissContainer('),
        source.indexOf('    protected closePrimary('),
    );
    assert.match(
        method,
        /dismissContainer\(reason: 'outside' \| 'terminal' \| 'escape'\): boolean/,
    );
    assert.match(
        method,
        /if \(!this\.compact \|\| !panel\?\.open \|\| panel !== this\.previousPanel\) return false/,
    );
    assert.match(method, /panel\.open = false;[\s\S]*?return true;/);
    assert.match(
        method,
        /if \(reason === 'escape'\)\s*panel\.querySelector<HTMLElement>\(':scope > summary'\)\?\.focus/,
    );
    assert.doesNotMatch(method, /\.request\(|addEventListener/);
});

test('wrapper closure supersedes branch focus and preserves external focus', () => {
    const outlet = read('projects/ui-runtime/src/menu/menu-presentation-outlet.ts');
    const theme = read('packages/themes/cyberpunk/src/menu.ts');
    assert.match(outlet, /containerFocusFallback\?\.\(\)/);
    assert.match(outlet, /if \(!presentation\?\.dismissContainer\?\.\(reason\)\) return false/);
    assert.match(outlet, /\+\+this\.containerDismissalEpoch/);
    assert.match(outlet, /epoch !== this\.containerDismissalEpoch/);
    assert.match(
        outlet,
        /document\.activeElement !== document\.body && document\.activeElement !== node/,
    );
    assert.match(theme, /!panel\.contains\(node\)/);
    assert.match(theme, /panel\.open\s*\|\|\s*panel !== this\.previousPanel/);
    assert.match(theme, /toggle\.focus\(\{ preventScroll: true \}\)/);
});
