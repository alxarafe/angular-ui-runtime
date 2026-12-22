import { test, expect } from '@playwright/test';
import { mkdirSync } from 'node:fs';

const themes = ['default', 'alternative', 'cyberpunk', 'vintage', 'high-contrast'];
const choose = (page, id) => page.getByRole('button', { name: id, exact: true });
const start = async (page, id) => {
    await page.goto('/default-theme/?scenario=menus&popupReview=1');
    if (id !== 'default') await choose(page, id).click();
    await expect(page.locator('aur-theme-shell')).toHaveClass(`theme-${id}`);
};
const branch = (menu, id) => menu.locator(`details[data-aur-menu-disclosure="${id}"]`);
const summary = (menu, id) => branch(menu, id).locator(':scope > summary');
const revealPrimary = async (page, id) => {
    const toggle = page.locator(
        id === 'cyberpunk' ? '.aur-cyberpunk-primary-toggle' : '.aur-default-navigation-toggle',
    );
    if (await toggle.isVisible()) {
        if (!(await toggle.locator('..').evaluate((node) => node.open))) await toggle.click();
    }
};
for (const id of themes) {
    test(`${id}: expansion policy belongs to the presentation, with independent nested siblings`, async ({
        page,
    }, info) => {
        await start(page, id);
        const menu = page.locator('[data-aur-menu="popup-primary"]');
        await revealPrimary(page, id);
        const exclusive = id === 'cyberpunk' || id === 'vintage';
        await summary(menu, 'first').click();
        await expect(branch(menu, 'first')).toHaveJSProperty('open', true);
        await summary(menu, 'nested-a').click();
        await summary(menu, 'nested-b').click();
        await expect(branch(menu, 'nested-a')).toHaveJSProperty('open', !exclusive);
        await expect(branch(menu, 'nested-b')).toHaveJSProperty('open', true);
        await expect(branch(menu, 'first')).toHaveJSProperty('open', true);
        await summary(menu, 'second').click();
        await expect(branch(menu, 'first')).toHaveJSProperty('open', !exclusive);
        await expect(branch(menu, 'second')).toHaveJSProperty('open', true);
        await expect(page.getByTestId('menu-intent')).toHaveText('');
        const directory = `/artifacts/testbed/menu-popup-review/${info.project.name}`;
        mkdirSync(directory, { recursive: true });
        await page.screenshot({ path: `${directory}/${id}-primary.png` });
        if (exclusive) {
            await summary(menu, 'second').press('Escape');
            await expect(branch(menu, 'second')).toHaveJSProperty('open', false);
            await expect(summary(menu, 'second')).toBeFocused();
        }
        await expect(page.getByLabel('Owned draft')).toHaveValue('Unsaved');
    });
}

test('switching a multiple tree to a dropdown keeps its most recently opened sibling', async ({
    page,
}) => {
    await start(page, 'default');
    const menu = page.locator('[data-aur-menu="popup-primary"]');
    await revealPrimary(page, 'default');
    await summary(menu, 'second').click();
    await summary(menu, 'first').click();
    await expect(branch(menu, 'second')).toHaveJSProperty('open', true);
    await choose(page, 'cyberpunk').click();
    await expect(page.locator('aur-theme-shell')).toHaveClass('theme-cyberpunk');
    await expect(branch(menu, 'first')).toHaveJSProperty('open', true);
    await expect(branch(menu, 'second')).toHaveJSProperty('open', false);
    await expect(page.getByTestId('menu-intent')).toHaveText('');
});

for (const id of ['default', 'alternative', 'cyberpunk', 'high-contrast']) {
    test(`${id}: compact account popup uses inherited colors and fits at either end of the workspace`, async ({
        page,
    }, info) => {
        await start(page, id);
        const account = page.locator('[data-aur-menu="popup-account"]');
        const trigger = summary(account, 'account');
        const popup = branch(account, 'account').locator(':scope > aur-menu-presentation-items');
        const action = account.getByRole('button', { name: 'Account profile and preferences' });
        await trigger.click();
        await expect(popup).toHaveAttribute('popover', 'manual');
        await expect.poll(() => popup.evaluate((el) => el.matches(':popover-open'))).toBe(true);
        await expect(action).toBeVisible();
        const contained = () =>
            popup.evaluate((el) => {
                const rect = el.getBoundingClientRect();
                const root = document.documentElement;
                return (
                    rect.width > 0 &&
                    rect.height > 0 &&
                    rect.left >= 0 &&
                    rect.top >= 0 &&
                    rect.right <= root.clientWidth + 0.5 &&
                    rect.bottom <= root.clientHeight + 0.5
                );
            });
        await expect.poll(contained).toBe(true);
        const palette = await popup.evaluate((el) => {
            const probe = document.createElement('span');
            probe.style.backgroundColor = 'var(--aur-surface, var(--theme-surface, Canvas))';
            el.append(probe);
            const expected = getComputedStyle(probe).backgroundColor;
            const actual = getComputedStyle(el).backgroundColor;
            probe.remove();
            return { actual, expected };
        });
        expect(palette.actual).toBe(palette.expected);
        if (id === 'cyberpunk') expect(palette.actual).toBe('rgb(7, 21, 40)');
        const dir = `/artifacts/testbed/menu-popup-review/${info.project.name}`;
        mkdirSync(dir, { recursive: true });
        await page.screenshot({ path: `${dir}/${id}.png` });
        await action.focus();
        await action.press('Escape');
        await expect(branch(account, 'account')).toHaveJSProperty('open', false);
        await expect(trigger).toBeFocused();
        await expect(popup).not.toHaveAttribute('popover', 'manual');
        await trigger.click();
        await expect(action).toBeVisible();
        await expect(
            account.getByRole('button', { name: 'Unavailable account operation' }),
        ).toBeDisabled();
        await page.mouse.click(1, 1);
        await expect(branch(account, 'account')).toHaveJSProperty('open', false);
        await trigger.click();
        await expect(action).toBeVisible();
        await action.click();
        await expect(page.getByTestId('menu-intent')).toHaveText('popup-account/profile');
        await page.mouse.click(1, 1);
        await expect(branch(account, 'account')).toHaveJSProperty('open', false);
        await page.getByLabel('Owned draft').click();
        await expect(page.getByLabel('Owned draft')).toBeFocused();
        await expect
            .poll(() =>
                page.evaluate(
                    () =>
                        document.documentElement.scrollWidth <=
                        document.documentElement.clientWidth,
                ),
            )
            .toBe(true);
    });
}

test('Cyberpunk: transient primary dismissal preserves native focus ownership', async ({
    page,
}, info) => {
    await page.goto('/default-theme/?scenario=menus&popupReview=1&dismissalReview=1');
    await choose(page, 'cyberpunk').click();
    await expect(page.locator('aur-theme-shell')).toHaveClass('theme-cyberpunk');
    const menu = page.locator('[data-aur-menu="popup-primary"]');
    const panel = menu.locator('.aur-cyberpunk-primary-panel');
    const toggle = panel.locator(':scope > summary');
    const draft = page.getByLabel('Owned draft');
    const compact = info.project.name === 'mobile';
    const open = async () => {
        if (compact) await toggle.click();
        await expect(panel).toHaveJSProperty('open', true);
        await summary(menu, 'first').click();
        await summary(menu, 'nested-a').click();
        await expect(menu.getByRole('button', { name: 'Action A', exact: true })).toBeVisible();
    };
    await open();
    await draft.click();
    await expect(draft).toBeFocused();
    await expect(branch(menu, 'first')).toHaveJSProperty('open', false);
    await expect(panel).toHaveJSProperty('open', !compact);
    await open();
    await menu.getByRole('button', { name: 'Action A', exact: true }).click();
    await expect(page.getByTestId('menu-intent')).toHaveText('popup-primary/a');
    await expect(branch(menu, 'first')).toHaveJSProperty('open', false);
    await expect(panel).toHaveJSProperty('open', !compact);
    if (compact) await expect(toggle).toBeFocused();
    await open();
    await menu.getByRole('button', { name: 'Action A', exact: true }).press('Escape');
    await expect(branch(menu, 'nested-a')).toHaveJSProperty('open', false);
    await expect(summary(menu, 'nested-a')).toBeFocused();
    await expect(branch(menu, 'first')).toHaveJSProperty('open', true);
    await page.keyboard.press('Escape');
    await expect(branch(menu, 'first')).toHaveJSProperty('open', false);
    await expect(summary(menu, 'first')).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(panel).toHaveJSProperty('open', !compact);
    if (compact) await expect(toggle).toBeFocused();
    await expect(draft).toHaveValue('Unsaved');
});

for (const id of themes) {
    test(`${id}: explicit root scopes isolate pointer and terminal dismissal`, async ({ page }) => {
        await page.goto('/default-theme/?scenario=menus&popupReview=1&mixedReview=1');
        if (id !== 'default') await choose(page, id).click();
        await expect(page.locator('aur-theme-shell')).toHaveClass(`theme-${id}`);
        const menu = page.locator('[data-aur-menu="popup-primary"]');
        const draft = page.getByLabel('Owned draft');
        await draft.fill('Mixed scope draft');
        await revealPrimary(page, id);
        await summary(menu, 'first').click();
        await summary(menu, 'second').click();
        await expect(branch(menu, 'first')).toHaveJSProperty('open', true);
        await expect(branch(menu, 'second')).toHaveJSProperty('open', true);
        await summary(menu, 'nested-a').click();
        await expect(branch(menu, 'second')).toHaveJSProperty('open', false);
        await expect(branch(menu, 'nested-a')).toHaveJSProperty('open', true);
        await summary(menu, 'second').click();
        await menu.getByRole('button', { name: 'Action C', exact: true }).click();
        await expect(page.getByTestId('menu-intent')).toHaveText('popup-primary/c');
        await expect(branch(menu, 'second')).toHaveJSProperty('open', false);
        await expect(branch(menu, 'first')).toHaveJSProperty('open', true);
        await expect(branch(menu, 'nested-a')).toHaveJSProperty('open', true);
        await menu.getByRole('button', { name: 'Action A', exact: true }).click();
        await expect(page.getByTestId('menu-intent')).toHaveText('popup-primary/a');
        await expect(branch(menu, 'nested-a')).toHaveJSProperty('open', true);
        await summary(menu, 'second').click();
        await draft.click();
        await expect(draft).toBeFocused();
        await expect(branch(menu, 'second')).toHaveJSProperty('open', false);
        await expect(branch(menu, 'first')).toHaveJSProperty('open', true);
        await expect(branch(menu, 'nested-a')).toHaveJSProperty('open', true);
        await expect(draft).toHaveValue('Mixed scope draft');
    });
}

for (const id of themes) {
    test(`${id}: legacy opt-ins retain selection and link contracts`, async ({ page }) => {
        await page.goto('/default-theme/?scenario=menus&legacyReview=1');
        if (id !== 'default') await choose(page, id).click();
        await expect(page.locator('aur-theme-shell')).toHaveClass(`theme-${id}`);
        const standalone = page.getByTestId('standalone-legacy');
        const shell = page.locator('aur-theme-shell');
        const draft = page.getByLabel('Owned draft');
        const intent = page.getByTestId('menu-intent');
        const toggle = choose(page, 'Toggle legacy opt-in');
        await draft.fill('Legacy draft');
        await expect(standalone.locator('[data-aur-menu="legacy-navigation"]')).toHaveCount(0);
        await expect(shell.locator('[data-aur-menu="legacy-navigation"]')).toHaveCount(0);
        await toggle.click();
        for (const [host, owner] of [
            [standalone, 'standalone'],
            [shell, 'shell'],
        ]) {
            const menu = host.locator('[data-aur-menu="legacy-navigation"]');
            await expect(menu).toHaveCount(1);
            const reveal = async () => {
                const panel = host.locator(
                    '.aur-cyberpunk-primary-toggle, .aur-default-navigation-toggle',
                );
                if (await panel.isVisible()) {
                    if (!(await panel.locator('..').evaluate((node) => node.open)))
                        await panel.click();
                }
                await summary(menu, 'legacy-group').click();
            };
            await reveal();
            await menu.getByRole('button', { name: 'Legacy action', exact: true }).click();
            await expect(intent).toHaveText(`${owner}/legacy-action`);
            await expect(branch(menu, 'legacy-group')).toHaveJSProperty('open', false);
            await reveal();
            await menu.getByRole('link', { name: 'Legacy link', exact: true }).click();
            await expect(intent).toHaveText('link/legacy-link');
            expect(new URL(page.url()).hash).toBe('');
            // Cancelled native navigation must not dismiss the active branch.
            await expect(branch(menu, 'legacy-group')).toHaveJSProperty('open', true);
        }
        await choose(page, 'Toggle typed precedence').click();
        await expect(shell.locator('[data-aur-menu="legacy-navigation"]')).toHaveCount(0);
        await expect(standalone.locator('[data-aur-menu="legacy-navigation"]')).toHaveCount(1);
        await choose(page, 'Toggle typed precedence').click();
        await expect(shell.locator('[data-aur-menu="legacy-navigation"]')).toHaveCount(1);
        await toggle.click();
        await expect(page.locator('[data-aur-menu="legacy-navigation"]')).toHaveCount(0);
        await expect(draft).toHaveValue('Legacy draft');
    });
}

for (const id of themes) {
    test(`${id}: theme transitions retain compatible navigation and focus`, async ({ page }) => {
        await page.goto('/default-theme/?scenario=menus&popupReview=1&transitionReview=1');
        const source = id === 'default' ? 'vintage' : 'default';
        if (source !== 'default') await choose(page, source).click();
        const shell = page.locator('aur-theme-shell');
        await expect(shell).toHaveClass(`theme-${source}`);
        const account = page.locator('[data-aur-menu="popup-account"]');
        const trigger = summary(account, 'account');
        const action = account.getByRole('button', {
            name: 'Account profile and preferences',
            exact: true,
        });
        const draft = page.getByLabel('Owned draft');
        const count = page.getByTestId('menu-selection-count');
        await draft.fill('Transition draft');
        await trigger.click();
        await action.focus();
        await expect(action).toBeFocused();
        // Change theme without moving pointer or focus outside the active menu.
        await choose(page, id).evaluate((node) => node.click());
        await expect(shell).toHaveClass(`theme-${id}`);
        await expect(branch(account, 'account')).toHaveJSProperty('open', true);
        await expect(action).toBeFocused();
        await expect(count).toHaveText('0');
        await expect(page.getByTestId('menu-intent')).toHaveText('');
        await action.press('Escape');
        await expect(branch(account, 'account')).toHaveJSProperty('open', false);
        await expect(trigger).toBeFocused();
        await trigger.click();
        await action.click();
        await expect(count).toHaveText('1');
        await expect(page.getByTestId('menu-intent')).toHaveText('popup-account/profile');
        await expect(branch(account, 'account')).toHaveJSProperty('open', false);
        await trigger.click();
        await choose(page, source).click();
        await expect(shell).toHaveClass(`theme-${source}`);
        await expect(branch(account, 'account')).toHaveJSProperty('open', false);
        await expect(choose(page, source)).toBeFocused();
        await expect(count).toHaveText('1');
        await expect(draft).toHaveValue('Transition draft');
    });
}

for (const id of ['default', 'alternative']) {
    test(`${id}: AAA-G09 permanent nested Escape restores branch focus`, async ({ page }, info) => {
        test.skip(info.project.name !== 'desktop', 'Desktop permanent navigation only');
        await page.goto('/default-theme/?scenario=menus&popupReview=1&mixedReview=1');
        if (id !== 'default') await choose(page, id).click();
        await expect(page.locator('aur-theme-shell')).toHaveClass(`theme-${id}`);
        const menu = page.locator('[data-aur-menu="popup-primary"]');
        const outer = summary(menu, 'first');
        const inner = summary(menu, 'nested-a');
        const action = menu.getByRole('button', { name: 'Action A', exact: true });
        await outer.focus();
        await page.keyboard.press('Enter');
        await expect(branch(menu, 'first')).toHaveJSProperty('open', true);
        await inner.focus();
        await page.keyboard.press('Space');
        await expect(branch(menu, 'nested-a')).toHaveJSProperty('open', true);
        await action.focus();
        await expect(action).toBeFocused();
        await page.keyboard.press('Escape');
        await expect(branch(menu, 'nested-a')).toHaveJSProperty('open', false);
        await expect(action).toBeHidden();
        await expect(inner).toBeFocused();
        await expect(branch(menu, 'first')).toHaveJSProperty('open', true);
        await page.keyboard.press('Escape');
        await expect(branch(menu, 'first')).toHaveJSProperty('open', false);
        await expect(outer).toBeFocused();
        await expect(menu).toBeVisible();
        await expect(page.getByTestId('menu-intent')).toHaveText('');
    });
}

for (const reason of ['outside', 'terminal', 'escape']) {
    test(`AAA-G08 external shell container closes on ${reason}`, async ({ page }) => {
        await page.goto('/default-theme/?scenario=menus&popupReview=1');
        await choose(page, 'menu-adaptive').click();
        const toggle = page.getByRole('button', { name: 'External navigation', exact: true });
        const container = page.getByTestId('external-navigation');
        const menu = container.locator('[data-aur-menu="popup-primary"]');
        await toggle.click();
        await expect(menu).toBeVisible();
        if (reason === 'outside') {
            await page.getByLabel('Owned draft').click();
        } else if (reason === 'terminal') {
            await summary(menu, 'first').click();
            await summary(menu, 'nested-a').click();
            await menu.getByRole('button', { name: 'Action A', exact: true }).click();
            await expect(page.getByTestId('menu-intent')).toHaveText('popup-primary/a');
        } else {
            await summary(menu, 'first').focus();
            await page.keyboard.press('Escape');
        }
        await expect(toggle).toHaveAttribute('aria-expanded', 'false');
        await expect(container).toBeHidden();
        if (reason === 'escape') await expect(toggle).toBeFocused();
        if (reason === 'outside') await expect(page.getByLabel('Owned draft')).toBeFocused();
    });
}

for (const scenario of [
    'nested Escape',
    'inside parent',
    'outside policy',
    'rejected Escape',
    'remount',
]) {
    test(`AAA-G08 external shell ${scenario}`, async ({ page }) => {
        await page.goto('/default-theme/?scenario=menus&popupReview=1');
        await choose(page, 'menu-adaptive').click();
        const toggle = page.getByRole('button', { name: 'External navigation', exact: true });
        const outer = page.getByTestId('external-navigation');
        const inner = page.getByTestId('inner-navigation');
        const innerToggle = outer.getByRole('button', { name: 'Inner navigation', exact: true });
        await toggle.click();
        if (scenario === 'remount') {
            await choose(page, 'default').click();
            await expect(outer).toHaveCount(0);
            await choose(page, 'menu-adaptive').click();
            await toggle.click();
            await page.getByLabel('Owned draft').click();
            await expect(outer).toBeHidden();
            await expect(page.getByLabel('Owned draft')).toBeFocused();
            return;
        }
        if (scenario === 'rejected Escape') {
            const reject = outer.getByRole('button', { name: 'Reject outer dismissal' });
            await reject.click();
            await reject.press('Escape');
            await expect(outer).toBeVisible();
            await expect(reject).toBeFocused();
            return;
        }
        if (scenario === 'outside policy')
            await outer.getByRole('button', { name: 'Keep inner open' }).click();
        await innerToggle.click();
        const target = inner.getByRole('button', { name: 'Inner target' });
        await expect(target).toBeVisible();
        if (scenario === 'nested Escape') {
            await target.press('Escape');
            await expect(inner).toBeHidden();
            await expect(innerToggle).toBeFocused();
            await expect(outer).toBeVisible();
            await innerToggle.press('Escape');
            await expect(outer).toBeHidden();
            await expect(toggle).toBeFocused();
        } else {
            const sibling = outer.getByRole('button', { name: 'Reject outer dismissal' });
            await sibling.click();
            if (scenario === 'outside policy') await expect(inner).toBeVisible();
            else await expect(inner).toBeHidden();
            await expect(outer).toBeVisible();
            await expect(sibling).toBeFocused();
        }
    });
}

test('AAA-G08 external shell remount emits one dismissal', async ({ page }) => {
    await page.goto('/default-theme/?scenario=menus&popupReview=1');
    const toggle = page.getByRole('button', { name: 'External navigation', exact: true });
    const count = page.getByTestId('adaptive-dismissals');
    for (let cycle = 0; cycle < 3; cycle++) {
        await choose(page, 'menu-adaptive').click();
        await expect(count).toHaveText(String(cycle));
        await toggle.click();
        await page.getByLabel('Owned draft').click();
        await expect(count).toHaveText(String(cycle + 1));
        await expect(toggle).toHaveAttribute('aria-expanded', 'false');
        await choose(page, 'default').click();
        await expect(toggle).toHaveCount(0);
    }
});

for (const keep of ['outer', 'probe']) {
    test(`AAA-G08 external shell terminal policy keeps ${keep}`, async ({ page }) => {
        await page.goto('/default-theme/?scenario=menus&popupReview=1');
        await choose(page, 'menu-adaptive').click();
        const toggle = page.getByRole('button', { name: 'External navigation', exact: true });
        await toggle.click();
        await page.getByRole('button', { name: `Keep ${keep} on terminal` }).click();
        await page.getByRole('button', { name: 'Enable terminal probe' }).click();
        const menu = page
            .getByTestId('external-navigation')
            .locator('[data-aur-menu="popup-primary"]');
        await summary(menu, 'first').click();
        await summary(menu, 'nested-a').click();
        await menu.getByRole('button', { name: 'Action A', exact: true }).click();
        await expect(page.getByTestId('menu-intent')).toHaveText('popup-primary/a');
        await expect(page.getByTestId('probe-dismissals')).toHaveText(keep === 'probe' ? '0' : '1');
        await expect(page.getByTestId('adaptive-dismissals')).toHaveText(
            keep === 'outer' ? '0' : '1',
        );
        await expect(toggle).toHaveAttribute('aria-expanded', keep === 'outer' ? 'true' : 'false');
    });
}

for (const reason of ['pointer', 'focus', 'terminal']) {
    test(`Vintage: primary dropdown dismisses on ${reason}`, async ({ page }, info) => {
        test.skip(info.project.name !== 'desktop', 'Desktop dropdown presentation');
        await start(page, 'vintage');
        const menu = page.locator('[data-aur-menu="popup-primary"]');
        const draft = page.getByLabel('Owned draft');
        await summary(menu, 'first').click();
        await summary(menu, 'nested-a').click();
        const action = menu.getByRole('button', { name: 'Action A', exact: true });
        await expect(action).toBeVisible();
        await action.focus();
        if (reason === 'terminal') {
            await action.click();
            await expect(page.getByTestId('menu-intent')).toHaveText('popup-primary/a');
        } else {
            if (reason === 'pointer') await draft.click();
            else await draft.focus();
            await expect(draft).toBeFocused();
            await expect(page.getByTestId('menu-intent')).toHaveText('');
        }
        await expect(branch(menu, 'first')).toHaveJSProperty('open', false);
        await expect(action).toBeHidden();
        await expect(draft).toHaveValue('Unsaved');
    });
}

test('projected typed navigation does not render an empty legacy landmark', async ({ page }) => {
    await start(page, 'default');
    await choose(page, 'menu-adaptive').click();
    await choose(page, 'External navigation').click();
    const container = page.getByTestId('external-navigation');
    await expect(container.locator('[data-aur-menu="popup-primary"]')).toBeVisible();
    await expect(container.locator('aur-theme-navigation nav')).toHaveCount(0);
});

test('controlled legacy navigation uses the localized landmark label', async ({ page }) => {
    await page.goto('/default-theme/?scenario=menus&legacyReview=1');
    await choose(page, 'Toggle legacy opt-in').click();
    for (const host of [page.getByTestId('standalone-legacy'), page.locator('aur-theme-shell')]) {
        const menu = host.locator('[data-aur-menu="legacy-navigation"]');
        await expect(menu).toHaveAttribute('aria-label', 'Application sections');
    }
});

for (const controlled of [false, true]) {
    test(`standalone navigation follows empty items (controlled=${controlled})`, async ({
        page,
    }) => {
        await page.goto('/default-theme/?scenario=menus&legacyReview=1');
        if (controlled) await choose(page, 'Toggle legacy opt-in').click();
        const host = page.getByTestId('standalone-legacy');
        const nav = host.locator('nav');
        await expect(nav).toHaveCount(1);
        await choose(page, 'Toggle standalone items').click();
        await expect(nav).toHaveCount(0);
        await choose(page, 'Toggle standalone items').click();
        await expect(nav).toHaveCount(1);
        await expect(nav).toHaveAttribute('aria-label', 'Application sections');
    });
}

for (const controlled of [false, true]) {
    test(`standalone navigation activates after remount (controlled=${controlled})`, async ({
        page,
    }) => {
        await page.goto('/default-theme/?scenario=menus&legacyReview=1');
        if (controlled) await choose(page, 'Toggle legacy opt-in').click();
        const host = page.getByTestId('standalone-legacy');
        const nav = host.locator('nav');
        const intent = page.getByTestId('menu-intent');
        const draft = page.getByLabel('Owned draft');
        await draft.fill('Remount draft');
        await expect(nav).toHaveCount(1);
        await choose(page, 'Toggle standalone items').click();
        await expect(nav).toHaveCount(0);
        await choose(page, 'Toggle standalone items').click();
        await expect(nav).toHaveCount(1);
        if (controlled) await summary(nav, 'legacy-group').click();
        await nav.getByRole('button', { name: 'Legacy action', exact: true }).click();
        await expect(intent).toHaveText('standalone/legacy-action');
        if (controlled) await summary(nav, 'legacy-group').click();
        await nav.getByRole('link', { name: 'Legacy link', exact: true }).click();
        await expect(intent).toHaveText('link/legacy-link');
        expect(new URL(page.url()).hash).toBe('');
        await expect(draft).toHaveValue('Remount draft');
    });
}

test('controlled legacy navigation updates localized labels reactively', async ({ page }) => {
    await page.goto('/default-theme/?scenario=menus&legacyReview=1');
    await choose(page, 'Toggle legacy opt-in').click();
    const menus = page.locator('[data-aur-menu="legacy-navigation"]');
    await expect(menus).toHaveCount(2);
    for (const [button, label] of [
        ['Spanish navigation labels', 'Secciones de la aplicación'],
        ['English navigation labels', 'Application sections'],
    ]) {
        await choose(page, button).click();
        await expect(menus.nth(0)).toHaveAttribute('aria-label', label);
        await expect(menus.nth(1)).toHaveAttribute('aria-label', label);
    }
});

test('Cyberpunk: rhomboid disclosure follows keyboard focus geometry', async ({ page }) => {
    await start(page, 'cyberpunk');
    await revealPrimary(page, 'cyberpunk');
    const menu = page.locator('[data-aur-menu="popup-primary"]');
    const first = summary(menu, 'first');
    const second = summary(menu, 'second');
    const shape = second.locator('svg.aur-cyberpunk-tab-shape');
    await first.focus();
    await page.keyboard.press('Tab');
    await expect(second).toBeFocused();
    await expect(shape).toBeVisible();
    await expect(second).toHaveCSS('outline-style', 'none');
    await expect(shape.locator('path')).toHaveCSS('stroke-dasharray', '8px, 3px');
    await page.emulateMedia({ forcedColors: 'active' });
    await expect(second).toBeFocused();
    await expect(shape).toBeHidden();
    await expect(second).toHaveCSS('outline-style', 'solid');
});

test('Cyberpunk: terminal controls retain keyboard focus indicators', async ({ page }, info) => {
    await page.goto('/default-theme/?scenario=menus&placedMenus=1');
    await choose(page, 'cyberpunk').click();
    await expect(page.locator('aur-theme-shell')).toHaveClass('theme-cyberpunk');
    const menu = page.locator('[data-aur-menu="primary0"]');
    await expect(menu).toHaveCount(1);
    const panel = menu.locator(':scope > details.aur-cyberpunk-primary-panel');
    const toggle = panel.locator(':scope > summary.aur-cyberpunk-primary-toggle');
    await expect(panel).toHaveCount(1);
    if (info.project.name === 'mobile') {
        await expect(panel).toHaveClass(/\bis-compact\b/);
        await expect(toggle).toBeVisible();
        if (!(await panel.evaluate((node) => node.open))) await toggle.click();
    } else {
        await expect(toggle).toBeHidden();
    }
    await expect(panel).toHaveJSProperty('open', true);
    const link = menu.getByRole('link', { name: 'Native link', exact: true });
    await expect(link).toBeVisible();
    const shape = link.locator('xpath=../..').locator('svg.aur-cyberpunk-tab-shape');
    await page.keyboard.press('Tab');
    await link.focus();
    await expect(link).toBeFocused();
    await expect(link).toHaveCSS('outline-style', 'none');
    await expect(shape.locator('path')).toHaveCSS('stroke-dasharray', '8px, 3px');
    await page.emulateMedia({ forcedColors: 'active' });
    await expect(link).toBeFocused();
    await expect(link).toHaveCSS('outline-style', 'solid');
    await expect(shape).toBeHidden();
    await page.emulateMedia({ forcedColors: 'none' });
    if (!(await branch(menu, 'group').evaluate((node) => node.open)))
        await summary(menu, 'group').click();
    const action = menu.getByRole('button', { name: 'Repeated action', exact: true });
    await action.press('Tab');
    await action.focus();
    await expect(action).toBeFocused();
    await expect(action).toHaveCSS('outline-style', 'solid');
});
