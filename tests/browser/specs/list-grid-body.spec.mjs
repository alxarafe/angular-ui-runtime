import { test, expect } from '@playwright/test';

test('neutral body navigates row, selection and activation focus by ordered opaque keys', async ({
    page,
}) => {
    const faults = [];
    page.on('pageerror', (error) => faults.push(error.message));
    page.on('console', (message) => {
        if (message.type() === 'error') faults.push(message.text());
    });
    await page.goto('/default-theme/?scenario=list-ports');
    const host = page.locator('aur-list-grid').first();
    const button = (name) => page.getByRole('button', { name, exact: true });
    const events = async () => JSON.parse(await page.getByTestId('list-events').textContent());
    await button('Supply range rows').click();
    const table = host.getByRole('table', { name: 'Controlled list', exact: true });
    const rows = table.locator('tbody tr');
    const checks = table.getByRole('checkbox');
    const actions = table.getByRole('button', { name: /^Select Repeated/ });
    await expect(rows).toHaveCount(3);
    const original = await rows.elementHandles();
    // Non-range keys and unmodified arrows must not issue an intent.
    await rows.first().focus();
    const beforeKeys = await events();
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('Shift+Space');
    expect(await events()).toEqual(beforeKeys);
    for (const controls of [rows, checks, actions]) {
        await controls.first().focus();
        const before = await events();
        await page.keyboard.press('Shift+ArrowUp');
        await expect(controls.first()).toBeFocused();
        expect(await events()).toEqual(before);
        await page.keyboard.press('Shift+ArrowDown');
        await expect(controls.nth(1)).toBeFocused();
        await expect
            .poll(async () => (await events()).ranges.at(-1))
            .toEqual({
                anchorKey: 'a /?#',
                targetKey: 'b',
                keys: ['a /?#', 'b'],
                selected: true,
            });
        await page.keyboard.press('Shift+ArrowDown');
        await expect(controls.last()).toBeFocused();
        await expect
            .poll(async () => (await events()).ranges.length)
            .toBe(before.ranges.length + 2);
        expect((await events()).selection).toEqual(before.selection);
        expect((await events()).single).toEqual(before.single);
    }
    await button('Reverse rows').click();
    await expect
        .poll(() =>
            rows.evaluateAll((nodes, old) => nodes.map((node) => old.indexOf(node)), original),
        )
        .toEqual([2, 1, 0]);
    await expect(table.locator('[data-selection-anchor]')).toHaveCount(0);
    await actions.first().focus();
    await page.keyboard.press('Shift+ArrowDown');
    await expect(actions.nth(1)).toBeFocused();
    await expect
        .poll(async () => (await events()).ranges.at(-1))
        .toEqual({
            anchorKey: 'c',
            targetKey: 'b',
            keys: ['c', 'b'],
            selected: true,
        });
    expect((await events()).selection).toEqual([]);
    expect((await events()).single).toEqual([]);
    expect(faults).toEqual([]);
});
