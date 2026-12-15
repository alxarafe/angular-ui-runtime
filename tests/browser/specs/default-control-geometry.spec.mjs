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
    expect((await geometry(text)).height).toBe(before.height);
    expect((await geometry(select)).height).toBe(before.height);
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
    // A native DATE edit is a raw draft, even if its text equals the original value.
    const dateInput = async () =>
        JSON.parse(await page.getByTestId('editor-snapshot').textContent()).properties.date.input;
    await expect.poll(dateInput).toEqual({ kind: 'raw', text: '2024-02-29' });
    await expect(date).toHaveAttribute('data-aur-dirty', 'true');
    await expect(page.getByTestId('editor-dirty')).toHaveText('true');
    await page.getByRole('button', { name: 'Discard', exact: true }).click();
    await page.getByRole('button', { name: 'Confirm discard', exact: true }).click();
    await expect.poll(dateInput).toEqual({ kind: 'value', value: '2024-02-29' });
    await expect(page.getByTestId('editor-dirty')).toHaveText('false');
    await expect(date).not.toHaveAttribute('data-aur-dirty', 'true');
    expect(await geometry(date)).toEqual(before);
});

test('Alternative retains Default editor geometry and dirty indication in dark mode', async ({
    page,
}) => {
    await page.goto('/default-theme/?scenario=editor');
    const date = page.getByLabel('Document date date selection', { exact: true });
    const text = page.getByLabel('Title', { exact: true });
    const select = page.getByRole('combobox', { name: 'Status', exact: true });
    const read = (control) =>
        control.evaluate((element) => {
            const style = getComputedStyle(element);
            return {
                height: element.getBoundingClientRect().height,
                color: style.color,
                background: style.backgroundColor,
                border: style.borderTopColor,
                shadow: style.boxShadow,
                scheme: style.colorScheme,
            };
        });
    await expect(date).toBeVisible();
    const before = await Promise.all([date, text, select].map(read));
    await page.getByRole('button', { name: 'alternative', exact: true }).click();
    await expect(date).toHaveCSS('color-scheme', 'dark');
    const dark = await Promise.all([date, text, select].map(read));
    for (const control of dark) {
        expect(control.height).toBe(dark[0].height);
    }
    for (const [index, control] of dark.entries()) {
        expect(Math.abs(control.height - before[index].height)).toBeLessThan(1);
        expect(control.scheme).toBe('dark');
        expect(control.color).not.toBe(before[index].color);
        expect(control.background).not.toBe(before[index].background);
    }
    await date.fill('2024-03-01');
    await expect(date).toHaveAttribute('data-aur-dirty', 'true');
    await date.evaluate((element) => element.blur());
    const modified = await read(date);
    expect(modified.border).not.toBe(dark[0].border);
    expect(modified.shadow).not.toBe(dark[0].shadow);
    expect(modified.height).toBe(dark[0].height);
    expect(modified.background).toBe(dark[0].background);
    await date.focus();
    expect((await read(date)).shadow).toBe(dark[0].shadow);
    await page.getByRole('button', { name: 'default', exact: true }).click();
    await expect(date).toHaveValue('2024-03-01');
    await expect(date).not.toHaveCSS('color-scheme', 'dark');
    await expect(date).toHaveAttribute('data-aur-dirty', 'true');
});
