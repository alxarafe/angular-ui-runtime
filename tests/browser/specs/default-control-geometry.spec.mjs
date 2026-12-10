import { test, expect } from '@playwright/test';

test('Default single-line editors share height and show a distinct dirty border', async ({
    page,
}) => {
    await page.goto('/default-theme/?scenario=editor');
    const date = page.getByLabel('Document date date selection', { exact: true });
    const text = page.getByLabel('Title', { exact: true });
    const select = page.getByRole('combobox', { name: 'Status', exact: true });
    const geometry = (control) =>
        control.evaluate((element) => {
            const style = getComputedStyle(element);
            return {
                height: element.getBoundingClientRect().height,
                border: style.borderTopColor,
                shadow: style.boxShadow,
                background: style.backgroundColor,
            };
        });
    await expect(date).toBeVisible();
    const before = await geometry(date);
    expect(Math.abs(before.height - (await geometry(text)).height)).toBeLessThan(1);
    expect(Math.abs(before.height - (await geometry(select)).height)).toBeLessThan(1);
    await date.fill('2024-03-01');
    await expect(date).toHaveAttribute('data-aur-dirty', 'true');
    await date.evaluate((element) => element.blur());
    const modified = await geometry(date);
    expect(modified.border).not.toBe(before.border);
    expect(modified.shadow).not.toBe(before.shadow);
    expect(modified.background).toBe(before.background);
    expect(modified.height).toBe(before.height);
    await date.focus();
    expect((await geometry(date)).shadow).toBe(before.shadow);
    await date.fill('2024-02-29');
    await date.evaluate((element) => element.blur());
    await expect(date).not.toHaveAttribute('data-aur-dirty', 'true');
    expect(await geometry(date)).toEqual(before);
});
