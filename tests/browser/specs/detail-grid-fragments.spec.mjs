import { test, expect } from '@playwright/test';
const errors = new WeakMap();
const grid = (page) => page.getByRole('table', { name: 'First rows', exact: true });
const button = (page, name) => page.getByRole('button', { name, exact: true });
const field = (page, label) => grid(page).getByLabel(label, { exact: true });
const event = async (page) =>
    JSON.parse((await page.getByTestId('grid-event').textContent()) || 'null');

test.beforeEach(async ({ page }) => {
    const faults = [];
    errors.set(page, faults);
    page.on('pageerror', (error) => faults.push(error.message));
    page.on('console', (message) => {
        if (message.type() === 'error') faults.push(message.text());
    });
    await page.goto('/default-theme/?scenario=grid');
    await expect(grid(page)).toBeVisible();
});
test.afterEach(async ({ page }) => expect(errors.get(page)).toEqual([]));

test('host-owned detail fragments preserve real exact editors, optional controls and caret on a label refresh', async ({
    page,
}) => {
    const amount = field(page, 'Amount — Row b');
    const score = field(page, 'Score — Row b');
    const exact = '9223372036854775808.000000001e-';
    await amount.fill(exact);
    await expect
        .poll(() => event(page))
        .toMatchObject({ kind: 'cell', key: 'b', field: 'amount', value: exact });
    const previous = await event(page);
    const amountNode = await amount.elementHandle(),
        scoreNode = await score.elementHandle();
    await amount.evaluate((node) => node.setSelectionRange(3, 10, 'backward'));
    await button(page, 'Use repeated row labels').evaluate((node) => node.click());
    const renamed = field(page, 'Amount — Repeated row (row 2)');
    await expect(renamed).toHaveValue(exact);
    await expect(renamed).toBeFocused();
    expect(await renamed.evaluate((node, old) => node === old, amountNode)).toBe(true);
    expect(
        await renamed.evaluate((node) => [
            node.selectionStart,
            node.selectionEnd,
            node.selectionDirection,
        ]),
    ).toEqual([3, 10, 'backward']);
    expect(
        await field(page, 'Score — Repeated row (row 2)').evaluate(
            (node, old) => node === old,
            scoreNode,
        ),
    ).toBe(true);
    await expect(field(page, 'Locked — Repeated row (row 2)')).toBeDisabled();
    expect(await event(page)).toEqual(previous);
    await button(page, 'grid-frame').evaluate((node) => node.click());
    await expect(button(page, 'grid-frame')).toHaveAttribute('aria-pressed', 'true');
    await expect(renamed).toBeFocused();
    await expect(renamed).toHaveValue(exact);
    expect(await renamed.evaluate((node, old) => node === old, amountNode)).toBe(true);
    expect(await event(page)).toEqual(previous);
});

test('removed detail fragments retire while a surviving keyed row retains its editors across key reuse and reorder', async ({
    page,
}) => {
    await button(page, 'Use colliding row labels').click();
    const a = field(page, 'Amount — Repeated (row 1) (row 1)');
    const b = field(page, 'Amount — Repeated (row 2)');
    await expect(a).toBeVisible();
    await expect(b).toBeVisible();
    const retired = await a.elementHandle(),
        survivor = await b.elementHandle();
    await grid(page)
        .getByRole('button', { name: 'Remove Repeated (row 1) (row 1)', exact: true })
        .click();
    await expect.poll(() => event(page)).toMatchObject({ kind: 'remove-row', key: 'private-a' });
    await expect(a).toHaveCount(0);
    expect(await retired.evaluate((node) => node.isConnected)).toBe(false);
    expect(
        await field(page, 'Amount — Repeated').evaluate((node, old) => node === old, survivor),
    ).toBe(true);
    await button(page, 'Use colliding row labels').click();
    await expect(a).toBeVisible();
    expect(await a.evaluate((node, old) => node === old, retired)).toBe(false);
    expect(await b.evaluate((node, old) => node === old, survivor)).toBe(true);
    await grid(page).getByRole('button', { name: 'Move up Repeated (row 2)', exact: true }).click();
    await expect
        .poll(() => event(page))
        .toMatchObject({ kind: 'move-row', key: 'private-b', before: 'private-a' });
    await expect.poll(() => a.evaluate((node, old) => node === old, survivor)).toBe(true);
    await a.fill('1e-');
    await expect
        .poll(() => event(page))
        .toMatchObject({ kind: 'cell', key: 'private-b', field: 'amount', value: '1e-' });
    await expect(a).toHaveValue('1e-');
});
