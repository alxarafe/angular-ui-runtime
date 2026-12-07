import { test, expect } from '@playwright/test';
const first = (page) =>
    page
        .locator('aur-detail-grid')
        .filter({ has: page.getByRole('table', { name: 'First rows', exact: true }) });
const event = (page) => page.getByTestId('grid-event');
const button = (page, name) => page.getByRole('button', { name, exact: true });
const action = (page, name) => first(page).getByRole('button', { name, exact: true });
const switchTheme = (page, name) => button(page, name).evaluate((node) => node.click());
const external = (page) => first(page).locator('qa-detail-action-list');
const errors = new WeakMap();
test.beforeEach(async ({ page }) => {
    const faults = [];
    errors.set(page, faults);
    page.on('pageerror', (error) => faults.push(error.message));
    page.on('console', (message) => {
        if (message.type() === 'error') faults.push(message.text());
    });
    await page.goto('/default-theme/?scenario=grid');
});
test.afterEach(async ({ page }) => expect(errors.get(page)).toEqual([]));

test('row and collection action presentations are independent and restore logical focus without replacing editors', async ({
    page,
}) => {
    const quantity = first(page).getByLabel('Quantity — Row b', { exact: true });
    const amount = first(page).getByLabel('Amount — Row b', { exact: true });
    const add = action(page, 'Add row to First rows');
    const up = action(page, 'Move up Row b');
    await amount.fill('9223372036854775808.000000001e-');
    await expect(event(page)).toContainText('9223372036854775808.000000001e-');
    const before = await event(page).textContent();
    const quantityNode = await quantity.elementHandle(),
        amountNode = await amount.elementHandle(),
        addNode = await add.elementHandle(),
        upNode = await up.elementHandle();
    await up.focus();
    await switchTheme(page, 'External row actions');
    await expect(external(page)).toHaveCount(2);
    await expect(up).toBeFocused();
    expect(await up.evaluate((node, old) => node === old, upNode)).toBe(false);
    expect(await add.evaluate((node, old) => node === old, addNode)).toBe(true);
    await expect(event(page)).toHaveText(before);
    await expect(amount).toHaveValue('9223372036854775808.000000001e-');
    expect(await amount.evaluate((node, old) => node === old, amountNode)).toBe(true);
    expect(await quantity.evaluate((node, old) => node === old, quantityNode)).toBe(true);
    await up.press('Enter');
    await expect
        .poll(async () => JSON.parse(await event(page).textContent()))
        .toMatchObject({ kind: 'move-row', key: 'b', before: 'a' });
    await expect(up).toBeDisabled();
    await expect(action(page, 'Move down Row b')).toBeEnabled();
    await add.focus();
    const afterMove = await event(page).textContent();
    await switchTheme(page, 'External collection actions');
    await expect(external(page)).toHaveCount(1);
    await expect(
        external(page).getByRole('button', { name: 'Add row to First rows', exact: true }),
    ).toBeVisible();
    await expect(add).toBeFocused();
    expect(await add.evaluate((node, old) => node === old, addNode)).toBe(false);
    await expect(event(page)).toHaveText(afterMove);
    expect(await amount.evaluate((node, old) => node === old, amountNode)).toBe(true);
    await add.press('Enter');
    await expect(action(page, 'Remove Row new-1')).toBeVisible();
    await expect
        .poll(async () => JSON.parse(await event(page).textContent()))
        .toMatchObject({ kind: 'add-row', collectionId: 'first' });
    await action(page, 'Remove Row new-1').click();
    await expect(action(page, 'Remove Row new-1')).toHaveCount(0);
    await expect
        .poll(async () => JSON.parse(await event(page).textContent()))
        .toMatchObject({ kind: 'remove-row', key: 'new-1' });
    await expect(amount).toHaveValue('9223372036854775808.000000001e-');
    expect(await amount.evaluate((node, old) => node === old, amountNode)).toBe(true);
});

test('detail action callbacks retire on reorder, lock, removal and presentation replacement', async ({
    page,
}) => {
    await switchTheme(page, 'External row actions');
    const rowActions = external(page).filter({
        has: page.getByRole('button', { name: 'Remove Row b', exact: true }),
    });
    const capture = (group) =>
        group.getByRole('button', { name: 'Capture action callback', exact: true }).click();
    const request = (id) => page.evaluate((value) => window.__qaDetailAction(value), id);
    await capture(rowActions);
    expect(await request('add')).toBe(false);
    expect(await request('move-up')).toBe(true);
    await expect(action(page, 'Move up Row b')).toBeDisabled();
    await expect
        .poll(async () => JSON.parse(await event(page).textContent()))
        .toMatchObject({ kind: 'move-row', key: 'b', before: 'a' });
    const moved = await event(page).textContent();
    expect(await request('remove')).toBe(false);
    await expect(event(page)).toHaveText(moved);
    await capture(rowActions);
    for (const flag of ['Toggle read-only', 'Toggle disabled']) {
        await button(page, flag).click();
        await expect(action(page, 'Remove Row b')).toBeDisabled();
        expect(await request('remove')).toBe(false);
        await button(page, flag).click();
        await expect(action(page, 'Remove Row b')).toBeEnabled();
        expect(await request('remove')).toBe(false);
        await capture(rowActions);
    }
    expect(await request('remove')).toBe(true);
    await expect(action(page, 'Remove Row b')).toHaveCount(0);
    expect(await request('remove')).toBe(false);
    await switchTheme(page, 'External collection actions');
    await capture(external(page));
    expect(await request('remove')).toBe(false);
    expect(await request('add')).toBe(true);
    await expect(action(page, 'Remove Row new-1')).toBeVisible();
    expect(await request('add')).toBe(false);
    await capture(external(page));
    await switchTheme(page, 'default');
    await expect(external(page)).toHaveCount(0);
    expect(await request('add')).toBe(false);
    await switchTheme(page, 'External collection actions');
    await expect(external(page)).toHaveCount(1);
    expect(await request('add')).toBe(false);
    await expect(first(page).locator('tbody tr')).toHaveCount(2);
});
