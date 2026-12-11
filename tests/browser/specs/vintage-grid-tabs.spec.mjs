import { test, expect } from '@playwright/test';

const activate = (page, id) => page.getByRole('button', { name: id, exact: true }).click();
const noPageOverflow = async (page) => {
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
        true,
    );
};

test('HAL NR/1 list grid shows raised headers and semantic selection without changing row ownership', async ({
    page,
}) => {
    await page.goto('/default-theme/?scenario=list-ports');
    const grid = page.locator('aur-list-grid').first();
    const header = grid.locator('aur-list-grid-body thead th').first();
    const selected = grid.locator('aur-list-grid-body tbody tr[aria-selected="true"]');
    const initial = await header.evaluate((el) => getComputedStyle(el).boxShadow);
    await activate(page, 'vintage');
    await expect(grid).toHaveClass(/theme-vintage/);
    await expect(header).toHaveCSS('background-color', 'rgb(192, 192, 192)');
    await expect(header).toHaveCSS('box-shadow', /inset/);
    await expect(selected).toHaveCount(1);
    await expect(selected).toHaveCSS('background-color', 'rgb(0, 0, 128)');
    await expect(selected).toHaveCSS('color', 'rgb(255, 255, 255)');
    await expect(selected.locator('td').first()).toHaveCSS('color', 'rgb(255, 255, 255)');
    await expect(selected.locator('td').first()).toHaveCSS('border-inline-end-style', 'solid');
    await grid.evaluate((el) => {
        el.style.setProperty('--aur-surface-secondary', '#c8d2dc');
        el.style.setProperty('--aur-selected-surface', '#14283c');
        el.style.setProperty('--aur-selected-text', '#f0f5fa');
        el.style.setProperty('--aur-grid-min-width', '1600px');
    });
    await expect(header).toHaveCSS('background-color', 'rgb(200, 210, 220)');
    await expect(selected).toHaveCSS('background-color', 'rgb(20, 40, 60)');
    await expect(selected).toHaveCSS('color', 'rgb(240, 245, 250)');
    await expect(grid.locator('aur-list-grid-body table')).toHaveCSS('min-width', '1600px');
    await noPageOverflow(page);
    await grid.evaluate((el) => el.style.removeProperty('--aur-grid-min-width'));
    await page.getByRole('button', { name: 'Toggle selection acceptance', exact: true }).click();
    const second = grid.getByRole('checkbox').nth(1);
    await expect(second).not.toBeChecked();
    await second.click();
    await expect(second).toBeChecked();
    await expect(selected).toHaveCount(2);
    await expect
        .poll(async () => JSON.parse(await page.getByTestId('list-events').textContent()).selection)
        .toEqual([{ key: 'b', selected: true }]);
    await expect
        .poll(async () => JSON.parse(await page.getByTestId('list-state').textContent()).selected)
        .toEqual(['outside', 'a /?#', 'b']);
    await page.emulateMedia({ forcedColors: 'active' });
    await expect(header).toHaveCSS('box-shadow', 'none');
    await page.emulateMedia({ forcedColors: 'none' });
    await grid.evaluate((el) => {
        for (const token of [
            '--aur-surface-secondary',
            '--aur-selected-surface',
            '--aur-selected-text',
        ])
            el.style.removeProperty(token);
    });
    await activate(page, 'default');
    await expect(header).toHaveCSS('box-shadow', initial);
    await expect(grid.getByRole('checkbox').nth(1)).toBeChecked();
});

test('HAL NR/1 detail grid keeps exact editors and classic cell boundaries', async ({ page }) => {
    await page.goto('/default-theme/?scenario=grid');
    const table = page.getByRole('table', { name: 'First rows', exact: true });
    const quantity = table.getByLabel('Quantity — Row a', { exact: true });
    await activate(page, 'vintage');
    await expect(table.locator('thead th').first()).toHaveCSS('box-shadow', /inset/);
    await expect(table.locator('thead th').first()).toHaveCSS(
        'background-color',
        'rgb(192, 192, 192)',
    );
    await expect(table.locator('tbody td').first()).toHaveCSS('border-inline-end-style', 'solid');
    await quantity.fill('18446744073709551616');
    await expect(page.getByTestId('grid-event')).toContainText('18446744073709551616');
    await expect(table.getByLabel('Locked — Row a', { exact: true })).toBeDisabled();
    await noPageOverflow(page);
    await activate(page, 'default');
    await expect(quantity).toHaveValue('18446744073709551616');
});

test('HAL NR/1 tabs retain roving focus and selected token precedence', async ({ page }) => {
    await page.goto('/default-theme/?scenario=form');
    await page.getByRole('button', { name: 'Use ordered layout', exact: true }).click();
    const form = page.getByRole('form', { name: 'Composition example', exact: true });
    const general = form.getByRole('tab', { name: 'General', exact: true });
    const details = form.getByRole('tab', { name: 'Details', exact: true });
    const initial = await general.evaluate((el) => getComputedStyle(el).boxShadow);
    await activate(page, 'vintage');
    await expect(general).toHaveAttribute('aria-selected', 'true');
    await expect(general).toHaveCSS('background-color', 'rgb(0, 0, 128)');
    await expect(details).toHaveCSS('background-color', 'rgb(192, 192, 192)');
    await expect(details).toHaveCSS('box-shadow', /inset/);
    await general.focus();
    await general.press('ArrowRight');
    await expect(details).toBeFocused();
    await expect(details).toHaveAttribute('aria-selected', 'true');
    await details.evaluate((el) => {
        el.style.setProperty('--aur-selected-surface', '#14283c');
        el.style.setProperty('--aur-selected-text', '#f0f5fa');
        el.style.setProperty('--aur-radius', '7px');
    });
    await expect(details).toHaveCSS('background-color', 'rgb(20, 40, 60)');
    await expect(details).toHaveCSS('color', 'rgb(240, 245, 250)');
    await expect(details).toHaveCSS('border-radius', '7px');
    await page.emulateMedia({ forcedColors: 'active' });
    await expect(details).toHaveCSS('box-shadow', 'none');
    await page.emulateMedia({ forcedColors: 'none' });
    await details.press('Home');
    await expect(general).toBeFocused();
    await expect(page.getByTestId('form-event')).toHaveText('');
    await noPageOverflow(page);
    await activate(page, 'default');
    await expect(general).toHaveCSS('box-shadow', initial);
});
