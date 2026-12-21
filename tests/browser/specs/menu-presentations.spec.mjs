import { test, expect } from '@playwright/test';

const open = (page) => page.goto('/default-theme/?scenario=menus');
const theme = (page, id) => page.getByRole('button', { name: id, exact: true });
const toggle = (page) => page.getByRole('button', { name: 'More menus', exact: true });
const first = (page) => page.locator('[data-aur-menu="primary0"]');
const action = (page) => first(page).getByRole('button', { name: 'Repeated action', exact: true });
const switchWithoutTakingFocus = (page, id) => theme(page, id).evaluate((node) => node.click());

test('external menu replaces only the menu presentation and preserves expansion and logical focus', async ({
    page,
}) => {
    await open(page);
    await toggle(page).click();
    await first(page).locator('summary').click();
    await action(page).focus();
    const oldAction = await action(page).elementHandle();
    const oldToggle = await toggle(page).elementHandle();
    await switchWithoutTakingFocus(page, 'menu-external');
    await expect(first(page)).toHaveAttribute('data-testid', 'external-menu');
    await expect(
        first(page).getByRole('button', { name: 'Repeated group', exact: true }),
    ).toHaveAttribute('aria-expanded', 'true');
    await expect(action(page)).toBeFocused();
    expect(await oldAction.evaluate((node) => node.isConnected)).toBe(false);
    expect(await toggle(page).evaluate((node, previous) => node === previous, oldToggle)).toBe(
        true,
    );
    await action(page).click();
    await expect(page.getByTestId('menu-intent')).toHaveText('primary0/action');
    await expect(first(page).getByRole('button', { name: 'Disabled action' })).toBeDisabled();
    await first(page).getByRole('link', { name: 'Native link' }).click();
    await expect(page.getByTestId('menu-links')).toHaveText('1');
    await expect(page.getByTestId('menu-intent')).toHaveText('primary0/native');
    await action(page).focus();
    await switchWithoutTakingFocus(page, 'default');
    await expect(first(page).locator('details')).toHaveAttribute('open', '');
    await expect(action(page)).toBeFocused();
});

test('external overflow retains menu nodes, draft, expansion and focus', async ({ page }) => {
    await open(page);
    await toggle(page).click();
    await first(page).locator('summary').click();
    await page.getByLabel('Owned draft').fill('Still owned');
    await action(page).focus();
    const original = await action(page).elementHandle();
    await switchWithoutTakingFocus(page, 'overflow-external');
    await expect(page.getByTestId('external-overflow')).toBeVisible();
    await expect(action(page)).toBeFocused();
    expect(await action(page).evaluate((node, previous) => node === previous, original)).toBe(true);
    await expect(page.getByLabel('Owned draft')).toHaveValue('Still owned');
    await expect(page.locator('[data-aur-menu]')).toHaveCount(6);
    const disclosure = first(page).locator('summary');
    await page.keyboard.press('Escape');
    await expect(first(page).locator('details')).not.toHaveAttribute('open', '');
    await expect(disclosure).toBeFocused();
    await expect(toggle(page)).toHaveAttribute('aria-expanded', 'true');
    await page.keyboard.press('Escape');
    await expect(toggle(page)).toHaveAttribute('aria-expanded', 'false');
    await expect(toggle(page)).toBeFocused();
    await expect(action(page)).toBeHidden();
    await toggle(page).press('Enter');
    await expect(disclosure).toBeVisible();
    await expect(action(page)).toBeHidden();
    await disclosure.press('Enter');
    await expect(action(page)).toBeVisible();
    expect(await action(page).evaluate((node, previous) => node === previous, original)).toBe(true);
    await expect(page.getByLabel('Owned draft')).toHaveValue('Still owned');
    await page.getByRole('button', { name: 'Close menus', exact: true }).click();
    await expect(toggle(page)).toBeFocused();
});

test('combined external shell, menu and overflow retain placement and controlled expansion', async ({
    page,
}) => {
    await open(page);
    await toggle(page).click();
    await first(page).locator('summary').click();
    await action(page).focus();
    await switchWithoutTakingFocus(page, 'menus-external-both');
    await expect(
        page.locator('[aria-label="Special menu region"] [data-aur-menu="primary0"]'),
    ).toBeVisible();
    await expect(page.getByTestId('external-menu')).toHaveCount(6);
    await expect(page.getByTestId('external-overflow').locator('[data-aur-menu]')).toHaveCount(5);
    await expect(page.locator('[data-aur-menu-item]')).toHaveCount(24);
    await expect(action(page)).toBeFocused();
    await switchWithoutTakingFocus(page, 'default');
    await expect(
        page.getByRole('region', { name: 'More menus', exact: true }).locator('[data-aur-menu]'),
    ).toHaveCount(6);
    await expect(action(page)).toBeFocused();
});

test('retired external menu and overflow callbacks cannot affect current state', async ({
    page,
}) => {
    await open(page);
    await theme(page, 'menus-external-both').click();
    await toggle(page).click();
    await first(page).getByRole('button', { name: 'Capture external menu', exact: true }).click();
    await page.getByRole('button', { name: 'Capture external overflow', exact: true }).click();
    await theme(page, 'default').click();
    await expect(page.getByTestId('external-menu')).toHaveCount(0);
    await expect(page.getByTestId('external-overflow')).toHaveCount(0);
    await page.getByRole('button', { name: 'Replay external menu', exact: true }).click();
    await expect(page.getByTestId('external-replay')).toHaveText('false');
    await expect(page.getByTestId('menu-intent')).toHaveText('');
    await expect(toggle(page)).toHaveAttribute('aria-expanded', 'true');
    await page.getByRole('button', { name: 'Replay external overflow', exact: true }).click();
    await expect(page.getByTestId('external-replay')).toHaveText('false');
    await expect(toggle(page)).toHaveAttribute('aria-expanded', 'true');
    await theme(page, 'overflow-external').click();
    await page.getByRole('button', { name: 'Capture external overflow', exact: true }).click();
    await page.getByRole('button', { name: 'Zero menus', exact: true }).click();
    await expect(page.getByTestId('external-overflow')).toHaveCount(0);
    await page.getByRole('button', { name: 'Many menus', exact: true }).click();
    await expect(page.getByTestId('external-overflow')).toBeVisible();
    await page.getByRole('button', { name: 'Replay external overflow', exact: true }).click();
    await expect(page.getByTestId('external-replay')).toHaveText('false');
});
