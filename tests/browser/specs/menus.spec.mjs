import { test, expect } from '@playwright/test';
const ids = ['primary0', 'primary1', 'secondary0', 'secondary1', 'account0', 'account1'];
test('six independent menus use exactly one ordered placement across all themes and retain owned nodes', async ({
    page,
}) => {
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto('/default-theme/?scenario=menus');
    await page.getByRole('button', { name: 'More menus', exact: true }).click();
    await expect(page.locator('[data-aur-menu]')).toHaveCount(6);
    await expect(page.getByText('Legacy should be suppressed', { exact: true })).toHaveCount(0);
    await expect(page.getByTestId('menu-diagnostics')).toContainText('mixed-navigation');
    await expect(page.getByTestId('menu-diagnostics')).toContainText('conflicting-placement');
    await page.getByLabel('Owned draft').fill('Retained draft');
    await page.locator('[data-aur-menu]').evaluateAll((nodes) => {
        for (const node of nodes) {
            node.qaIdentity = node.getAttribute('data-aur-menu');
            node.closest('aur-menu-view').qaIdentity = node.qaIdentity;
        }
    });
    const firstGroup = page.locator(
        '[data-aur-menu="primary0"] details[data-aur-menu-disclosure="group"]',
    );
    await firstGroup.locator(':scope > summary').focus();
    await page.keyboard.press('Enter');
    await expect(firstGroup).toHaveAttribute('open', '');
    let previousPresentation = 'neutral';
    for (const theme of [
        'menu-regions',
        'default',
        'alternative',
        'cyberpunk',
        'vintage',
        'high-contrast',
        'menu-regions',
    ]) {
        // Isolate configuration changes from outside pointer and focus dismissal.
        await expect(firstGroup, `Before theme ${theme}`).toHaveAttribute('open', '');
        await page.getByRole('button', { name: theme, exact: true }).evaluate((el) => el.click());
        const presentation = ['cyberpunk', 'vintage'].includes(theme) ? theme : 'neutral';
        // Counts and retained values also match the previous theme. Wait for the
        // actual placement, reading every region in one browser task.
        await expect
            .poll(() =>
                page.locator('aur-theme-shell').evaluate((root) => {
                    const menus = [...root.querySelectorAll('[data-aur-menu]')];
                    const read = (selector) =>
                        [...root.querySelectorAll(selector)].map((node) =>
                            node.getAttribute('data-aur-menu'),
                        );
                    return {
                        theme: root.className,
                        menus: read('[data-aur-menu]'),
                        tools: read('[aria-label="Special menu region"] [data-aur-menu]'),
                        overflow: read('section[aria-label="More menus"] [data-aur-menu]'),
                        identities: menus.map((node) => node.closest('aur-menu-view').qaIdentity),
                        navIdentities: menus.map((node) => node.qaIdentity ?? null),
                        // The shell-level compact disclosure is presentation state, not a menu item.
                        expanded: menus.map((node) => {
                            const groups = node.querySelectorAll(
                                'details[data-aur-menu-disclosure]',
                            );
                            return groups.length === 1 &&
                                groups[0].dataset.aurMenuDisclosure === 'group'
                                ? groups[0].open
                                : null;
                        }),
                        items: menus.map((menu) =>
                            [...menu.querySelectorAll('[data-aur-menu-item]')].map((item) =>
                                item.getAttribute('data-aur-menu-item'),
                            ),
                        ),
                    };
                }),
            )
            .toEqual({
                theme: theme === 'menu-regions' ? 'aur-default' : `theme-${theme}`,
                menus: ids,
                tools: theme === 'menu-regions' ? ['primary0'] : [],
                overflow: theme === 'menu-regions' ? ids.slice(1) : ids,
                identities: ids,
                navIdentities: presentation === previousPresentation ? ids : ids.map(() => null),
                expanded: ids.map((id) => id === 'primary0'),
                items: ids.map(() => ['group', 'action', 'disabled', 'native']),
            });
        await expect(page.locator('[data-aur-menu]')).toHaveCount(6);
        await expect(page.locator('[data-aur-menu-item]')).toHaveCount(24);
        await expect(page.getByLabel('Owned draft')).toHaveValue('Retained draft');
        await expect(page.getByRole('region', { name: 'More menus', exact: true })).toBeVisible();
        for (const id of ids) await expect(page.locator(`[data-aur-menu="${id}"]`)).toBeVisible();
        await expect(page.locator('aur-menu-view nav')).toHaveCount(6);
        await page.locator('[data-aur-menu]').evaluateAll((nodes) => {
            for (const node of nodes) node.qaIdentity = node.getAttribute('data-aur-menu');
        });
        previousPresentation = presentation;
    }
    expect(errors).toEqual([]);
    await page.getByRole('button', { name: 'Zero menus', exact: true }).click();
    await expect(page.locator('[data-aur-menu]')).toHaveCount(0);
    await page.getByRole('button', { name: 'One menu', exact: true }).click();
    await expect(page.locator('[data-aur-menu]')).toHaveCount(1);
    await page.getByRole('button', { name: 'Many menus', exact: true }).click();
    await expect(page.locator('[data-aur-menu]')).toHaveCount(6);
});
test('overflow, nested keyboard controls, disabled/current items and native link callback', async ({
    page,
}) => {
    await page.goto('/default-theme/?scenario=menus');
    const toggle = page.getByRole('button', { name: 'More menus', exact: true });
    await toggle.focus();
    await page.keyboard.press('Enter');
    await expect(toggle).toHaveAttribute('aria-expanded', 'true');
    const first = page.locator('[data-aur-menu="primary0"]');
    const summary = first.locator('summary');
    await summary.focus();
    await page.keyboard.press('Enter');
    await expect(first.locator('details')).toHaveAttribute('open', '');
    await expect(summary).toHaveAttribute('aria-current', 'page');
    await page.keyboard.press('Tab');
    await expect(first.getByRole('button', { name: 'Repeated action', exact: true })).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(page.getByTestId('menu-intent')).toHaveText('primary0/action');
    await expect(first.getByRole('button', { name: 'Disabled action' })).toBeDisabled();
    await first.getByRole('button', { name: 'Disabled action' }).dispatchEvent('click');
    await expect(page.getByTestId('menu-intent')).toHaveText('primary0/action');
    const link = first.getByRole('link', { name: 'Native link' });
    await expect(link).toHaveAttribute('href', '#native');
    await expect(link).toHaveAttribute('aria-current', 'page');
    await link.focus();
    await page.keyboard.press('Enter');
    await expect(page.getByTestId('menu-links')).toHaveText('1');
    await expect(page.getByTestId('menu-intent')).toHaveText('primary0/native');
    await page.keyboard.press('Escape');
    await expect(toggle).toHaveAttribute('aria-expanded', 'false');
    await expect(toggle).toBeFocused();
    await toggle.click();
    await page.getByRole('button', { name: 'Close menus', exact: true }).click();
    await expect(toggle).toBeFocused();
});
test('long labels and enlarged high contrast controls remain reachable without horizontal overflow', async ({
    page,
}) => {
    await page.goto('/default-theme/?scenario=menus');
    await page.getByRole('button', { name: 'high-contrast', exact: true }).click();
    await page.locator('aur-theme-shell').evaluate((el) => {
        el.style.fontSize = '24px';
        el.style.setProperty('--aur-font-size', '24px');
    });
    await page.getByRole('button', { name: 'More menus', exact: true }).click();
    const summaries = page.locator('[data-aur-menu] summary');
    await expect(summaries).toHaveCount(ids.length);
    for (const summary of await summaries.all()) {
        await expect(summary).toBeVisible();
        await summary.click();
    }
    await expect(page.getByRole('button', { name: 'Repeated action', exact: true })).toHaveCount(
        ids.length,
    );
    for (const button of await page
        .getByRole('button', { name: 'Repeated action', exact: true })
        .all()) {
        await button.scrollIntoViewIfNeeded();
        await expect(button).toBeVisible();
        await expect(button).toHaveCSS('font-size', '24px');
        const box = await button.boundingBox();
        expect(box.x).toBeGreaterThanOrEqual(0);
        expect(box.x + box.width).toBeLessThanOrEqual(page.viewportSize().width);
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
        true,
    );
});

for (const operation of ['Block', 'Remove']) {
    test(`typed menu ${operation.toLowerCase()} revokes a captured action before retained view updates`, async ({
        page,
    }) => {
        await page.goto('/default-theme/?scenario=menus');
        await page.getByRole('button', { name: 'menu-race', exact: true }).click();
        await page.getByRole('button', { name: 'More menus', exact: true }).click();
        const first = page
            .locator('aur-menu-view')
            .filter({ has: page.locator('[data-aur-menu="primary0"]') });
        await first.getByRole('button', { name: 'Capture menu action' }).click();
        await page
            .getByRole('button', { name: `${operation} menu and replay`, exact: true })
            .click();
        await expect(page.getByTestId('menu-alive-at-replay')).toHaveText('true');
        await expect(page.getByTestId('menu-replay')).toHaveText('false');
        await expect(page.getByTestId('menu-intent')).toHaveText('');
        await page.getByRole('button', { name: 'Many menus', exact: true }).click();
        await expect(first).toHaveCount(1);
        await first.locator('summary').click();
        await first.getByRole('button', { name: 'Repeated action', exact: true }).click();
        await expect(page.getByTestId('menu-intent')).toHaveText('primary0/action');
    });
}
