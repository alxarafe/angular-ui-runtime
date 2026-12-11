import { test, expect } from '@playwright/test';

const activate = (page, id) => page.getByRole('button', { name: id, exact: true });

test('HAL NR/1 owns projected typed menus and preserves application selection and order', async ({
    page,
}) => {
    await page.goto('/default-theme/?scenario=integrated&placedMenus=1');
    await activate(page, 'vintage').click();
    const shell = page.locator('aur-vintage-shell');
    const primary = shell
        .locator('.aur-vintage-navigation aur-vintage-menu')
        .getByRole('navigation', { name: 'Workspace views', exact: true });
    const bar = primary.locator('.aur-vintage-typed-bar');
    await expect(bar).toHaveCSS('display', 'flex');
    await expect(bar).toHaveCSS('flex-wrap', 'wrap');
    await expect(bar.locator(':scope > li')).toHaveCount(3);
    const order = () =>
        bar
            .locator(':scope > li')
            .evaluateAll((nodes) => nodes.map((node) => node.dataset.aurMenuItem));
    await expect.poll(order).toEqual(['editor', 'list', 'blocked']);
    const list = primary.getByRole('button', { name: 'Open list', exact: true });
    await list.focus();
    await page.keyboard.press('Enter');
    await expect(list).toBeFocused();
    await expect(list).toHaveAttribute('aria-current', 'page');
    await expect(list).toHaveCSS('background-color', 'rgb(0, 0, 128)');
    await expect(page.getByTestId('integrated-list')).toBeVisible();
    await expect.poll(order).toEqual(['editor', 'list', 'blocked']);
    const blocked = primary.getByRole('button', { name: 'Unavailable view', exact: true });
    await expect(blocked).toBeDisabled();
    const before = await page.getByTestId('integration-navigation').textContent();
    await blocked.dispatchEvent('click');
    await expect(page.getByTestId('integration-navigation')).toHaveText(before);
    await expect(
        shell
            .locator('aur-vintage-menu')
            .getByRole('button', { name: 'Review status', exact: true }),
    ).toBeVisible();
    await expect(page.locator('aur-menu-presentation')).toHaveCount(0);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
        true,
    );
    await page.emulateMedia({ forcedColors: 'active' });
    await expect(list).toHaveCSS('box-shadow', 'none');
    await activate(page, 'default').click();
    await expect(page.locator('aur-vintage-menu')).toHaveCount(0);
    await expect(page.getByTestId('integrated-list')).toBeVisible();
});

test('HAL NR/1 typed disclosures and overflow retain controlled state and logical focus', async ({
    page,
}) => {
    await page.goto('/default-theme/?scenario=menus');
    const toggle = page.getByRole('button', { name: 'More menus', exact: true });
    await toggle.click();
    const first = page.locator('[data-aur-menu="primary0"]');
    const summary = first.locator('summary');
    const action = first.getByRole('button', { name: 'Repeated action', exact: true });
    await summary.click();
    await page.getByLabel('Owned draft').fill('Still owned');
    await action.focus();
    await activate(page, 'vintage').evaluate((node) => node.click());
    await expect(page.locator('aur-vintage-menu')).toHaveCount(6);
    await expect(page.locator('aur-vintage-menu-overflow')).toHaveCount(1);
    await expect(first.locator('details')).toHaveAttribute('open', '');
    await expect(action).toBeFocused();
    await action.click();
    await expect(page.getByTestId('menu-intent')).toHaveText('primary0/action');
    await expect(first.getByRole('button', { name: 'Disabled action' })).toBeDisabled();
    await first.getByRole('link', { name: 'Native link' }).click();
    await expect(page.getByTestId('menu-links')).toHaveText('1');
    await expect(page.getByTestId('menu-intent')).toHaveText('primary0/native');
    await action.focus();
    await page.keyboard.press('Escape');
    await expect(summary).toBeFocused();
    await expect(first.locator('details')).not.toHaveAttribute('open', '');
    await page.keyboard.press('Escape');
    await expect(toggle).toHaveAttribute('aria-expanded', 'false');
    await expect(toggle).toBeFocused();
    await toggle.press('Enter');
    await summary.press('Enter');
    await expect(action).toBeVisible();
    await expect(page.getByLabel('Owned draft')).toHaveValue('Still owned');
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
        true,
    );
});
