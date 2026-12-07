import { test, expect } from '@playwright/test';
const host = (page) => page.locator('aur-list-grid').first();
const body = (page) => host(page).locator('qa-list-body-cards');
const cards = (page) => body(page).locator('article');
const table = (page) => host(page).getByRole('table', { name: 'Controlled list', exact: true });
const button = (page, name) => page.getByRole('button', { name, exact: true });
const events = async (page) => JSON.parse(await page.getByTestId('list-events').textContent());
const state = async (page) => JSON.parse(await page.getByTestId('list-state').textContent());
const changeTheme = (page, name) => button(page, name).evaluate((node) => node.click());
const faults = new WeakMap();
test.beforeEach(async ({ page }) => {
    const errors = [];
    faults.set(page, errors);
    page.on('pageerror', (error) => errors.push(error.message));
    page.on('console', (message) => {
        if (message.type() === 'error') errors.push(message.text());
    });
    await page.goto('/default-theme/?scenario=list-ports');
});
test.afterEach(async ({ page }) => expect(faults.get(page)).toEqual([]));

test('table and external cards share keyed range semantics and restore logical focus without replacing query or pager', async ({
    page,
}) => {
    await button(page, 'Supply range rows').click();
    const checks = host(page).getByRole('checkbox');
    const actions = host(page).getByRole('button', { name: /^Select Repeated/ });
    const query = host(page).getByRole('textbox', { name: 'Search term', exact: true });
    const next = host(page).getByRole('button', { name: 'Next page', exact: true });
    await query.fill('  exact query e\u0301  ');
    const queryNode = await query.elementHandle(),
        pagerNode = await next.elementHandle();
    await expect(table(page)).toHaveCount(1);
    await checks.nth(1).click();
    await expect(checks.nth(1)).not.toBeChecked();
    await checks.nth(1).focus();
    // The rejected selection still emits an intent; wait for its rendered event log.
    await expect
        .poll(async () => (await events(page)).selection)
        .toEqual([{ key: 'b', selected: true }]);
    const before = await events(page);
    const prior = await checks.nth(1).elementHandle();
    await changeTheme(page, 'list-body-external');
    await expect(table(page)).toHaveCount(0);
    await expect(cards(page)).toHaveCount(3);
    await expect(cards(page).first()).toContainText('18446744073709551615');
    await expect(checks.nth(1)).toBeFocused();
    expect(await checks.nth(1).evaluate((node, old) => node === old, prior)).toBe(false);
    expect(await events(page)).toEqual(before);
    await page.keyboard.press('Shift+ArrowDown');
    await expect(checks.last()).toBeFocused();
    await expect
        .poll(async () => (await events(page)).ranges.at(-1))
        .toEqual({ anchorKey: 'b', targetKey: 'c', keys: ['b', 'c'], selected: true });
    expect((await events(page)).selection).toEqual(before.selection);
    expect((await events(page)).single).toEqual([]);
    await button(page, 'Toggle selection acceptance').click();
    await checks.last().click({ modifiers: ['Shift'] });
    await expect(checks.nth(1)).toBeChecked();
    await expect(checks.last()).toBeChecked();
    expect((await state(page)).selected).toEqual(['outside', 'a /?#', 'b', 'c']);
    const rowNode = await cards(page).nth(1).elementHandle();
    await button(page, 'Reverse rows').click();
    await expect
        .poll(() =>
            cards(page)
                .nth(1)
                .evaluate((node, old) => node === old, rowNode),
        )
        .toBe(true);
    await expect(cards(page).first()).toHaveAttribute('data-card-key', 'c');
    await actions.first().focus();
    await page.keyboard.press('Shift+ArrowDown');
    await expect(actions.nth(1)).toBeFocused();
    await expect
        .poll(async () => (await events(page)).ranges.at(-1))
        .toEqual({ anchorKey: 'c', targetKey: 'b', keys: ['c', 'b'], selected: true });
    const beforeSwap = await events(page);
    await changeTheme(page, 'default');
    await expect(table(page)).toHaveCount(1);
    await expect(body(page)).toHaveCount(0);
    await expect(actions.nth(1)).toBeFocused();
    expect(await events(page)).toEqual(beforeSwap);
    expect(await query.evaluate((node, old) => node === old, queryNode)).toBe(true);
    expect(await next.evaluate((node, old) => node === old, pagerNode)).toBe(true);
    await expect(query).toHaveValue('  exact query e\u0301  ');
    await actions.nth(1).click();
    await expect.poll(async () => (await events(page)).single).toEqual(['b']);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
        true,
    );
});

test('retired card callbacks cannot act on replacement themes, changed pages or locked rows', async ({
    page,
}) => {
    await changeTheme(page, 'list-body-external');
    const capture = () =>
        body(page).getByRole('button', { name: 'Capture body callback', exact: true }).click();
    const request = (intent) => page.evaluate((value) => window.__qaListBody(value), intent);
    const intent = { kind: 'activate', key: 'b' };
    await capture();
    expect(await request(intent)).toBe(true);
    await expect.poll(async () => (await events(page)).single).toEqual(['b']);
    await button(page, 'Supply page B').click();
    await expect(cards(page).first()).toHaveAttribute('data-card-key', 'b');
    expect(await request(intent)).toBe(false);
    await capture();
    await button(page, 'Toggle busy').click();
    await expect(body(page).getByRole('checkbox').first()).toBeDisabled();
    expect(await request(intent)).toBe(false);
    await button(page, 'Toggle busy').click();
    expect(await request(intent)).toBe(false);
    await capture();
    await changeTheme(page, 'default');
    await expect(table(page)).toHaveCount(1);
    expect(await request(intent)).toBe(false);
    await changeTheme(page, 'list-body-external');
    await expect(cards(page)).toHaveCount(2);
    expect(await request(intent)).toBe(false);
    await capture();
    expect(await request(intent)).toBe(true);
    await expect.poll(async () => (await events(page)).single).toEqual(['b', 'b']);
    await button(page, 'Empty zero total').click();
    await expect(cards(page)).toHaveCount(0);
    await expect(body(page)).toContainText('No rows.');
    expect(await request(intent)).toBe(false);
    expect((await events(page)).selection).toEqual([]);
    expect((await events(page)).ranges).toEqual([]);
    expect((await events(page)).single).toEqual(['b', 'b']);
});
