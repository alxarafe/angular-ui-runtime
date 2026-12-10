import { test, expect } from '@playwright/test';

test('Default marks modified fields without changing their layout or focus', async ({ page }) => {
    await page.goto('/default-theme/?scenario=editor');
    const select = page.getByRole('combobox', { name: 'Status', exact: true });
    const border = () => select.evaluate((element) => getComputedStyle(element).borderTopColor);
    const before = await border();
    const height = await select.evaluate((element) => element.getBoundingClientRect().height);
    await expect(select).not.toHaveAttribute('data-aur-dirty', 'true');
    await select.selectOption({ value: 'Not set' });
    await expect(select).toHaveAttribute('data-aur-dirty', 'true');
    await select.evaluate((element) => element.blur());
    await expect.poll(border).not.toBe(before);
    expect(await select.evaluate((element) => element.getBoundingClientRect().height)).toBe(height);
    await select.selectOption({ value: 'OPEN' });
    await select.evaluate((element) => element.blur());
    await expect(select).not.toHaveAttribute('data-aur-dirty', 'true');
    await expect.poll(border).toBe(before);
    await expect(page.getByTestId('editor-dirty')).toHaveText('false');
});
