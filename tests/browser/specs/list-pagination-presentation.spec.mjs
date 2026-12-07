import { test, expect } from '@playwright/test';
const host = (page) => page.locator('aur-list-grid').first();
const button = (page, name) => page.getByRole('button', { name, exact: true });
const previous = (page) => host(page).getByRole('button', { name: 'Previous page', exact: true });
const next = (page) => host(page).getByRole('button', { name: 'Next page', exact: true });
const external = (page) => page.locator('qa-external-list-pagination');
const events = async (page) => JSON.parse(await page.getByTestId('list-events').textContent());
const state = async (page) => JSON.parse(await page.getByTestId('list-state').textContent());
const capture = (page) => button(page, 'Capture pagination callback').click();
const request = (page, direction) =>
    page.evaluate((value) => globalThis.__qaListPage(value), direction);
const faults = new WeakMap();
test.beforeEach(async ({ page }) => {
    const errors = [];
    faults.set(page, errors);
    page.on('pageerror', (error) => errors.push(error.message));
    page.on('console', (message) => {
        if (message.type() === 'error') errors.push(message.text());
    });
    page.on('request', (request) => {
        if (['fetch', 'xhr'].includes(request.resourceType())) errors.push(request.url());
    });
    await page.goto('/default-theme/?scenario=list-ports');
});
test.afterEach(async ({ page }) => expect(faults.get(page)).toEqual([]));

test('external pagination changes layout and retains logical focus, unrelated fields and row nodes', async ({
    page,
}) => {
    const filter = host(page).getByRole('textbox', { name: /^Filter text/ });
    const row = host(page).getByRole('checkbox').first();
    await filter.fill('  exact 9007199254740993e-  ');
    await expect(filter).toHaveValue('  exact 9007199254740993e-  ');
    await expect
        .poll(async () => (await events(page)).edits.at(-1))
        .toEqual({ id: 'filter', value: '  exact 9007199254740993e-  ' });
    await button(page, 'Empty unknown total').click();
    await expect(previous(page)).toBeEnabled();
    await expect(next(page)).toBeEnabled();
    await button(page, 'Supply range rows').click();
    await expect(row).toBeVisible();
    const rowNode = await row.elementHandle(),
        filterNode = await filter.elementHandle();
    const before = await events(page);
    const beforeState = await state(page);
    for (const theme of [
        'list-pagination-external',
        'default',
        'list-pagination-external',
        'grid-frame',
        'default',
    ]) {
        await next(page).focus();
        await button(page, theme).evaluate((el) => el.click());
        await expect(external(page)).toHaveCount(theme === 'list-pagination-external' ? 1 : 0);
        await expect(next(page)).toBeFocused();
        await expect(previous(page)).toBeDisabled();
        expect(await row.evaluate((el, old) => el === old, rowNode)).toBe(true);
        expect(await filter.evaluate((el, old) => el === old, filterNode)).toBe(true);
        await expect(filter).toHaveValue('  exact 9007199254740993e-  ');
        expect(await state(page)).toEqual(beforeState);
        expect(await events(page)).toEqual(before);
        expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
            true,
        );
    }
    await button(page, 'Supply page B').click();
    await expect(previous(page)).toBeEnabled();
    await expect(next(page)).toBeDisabled();
    await previous(page).focus();
    await button(page, 'list-pagination-external').evaluate((el) => el.click());
    await expect(external(page)).toHaveCount(1);
    await expect(previous(page)).toBeFocused();
    await page.keyboard.press('Enter');
    await expect
        .poll(async () => (await events(page)).pages)
        .toEqual([{ direction: 'previous', offset: 0, pageSize: 2 }]);
    expect((await state(page)).mode).toBe('b');
    // Switching while an unrelated field is focused must not steal it.
    await filter.focus();
    await button(page, 'default').evaluate((el) => el.click());
    await expect(external(page)).toHaveCount(0);
    await expect(filter).toBeFocused();
});

test('external pagination callbacks respect current capability, boundaries and mount lifetimes', async ({
    page,
}) => {
    await button(page, 'list-pagination-external').click();
    await expect(external(page)).toHaveCount(1);
    await capture(page);
    expect(await request(page, 'previous')).toBe(false);
    expect(await request(page, 'invalid')).toBe(false);
    expect(await request(page, 'next')).toBe(true);
    await expect
        .poll(async () => (await events(page)).pages)
        .toEqual([{ direction: 'next', offset: 2, pageSize: 2 }]);
    await button(page, 'Empty unknown total').click();
    await expect(host(page)).toContainText('Total not supplied');
    await expect(next(page)).toBeEnabled();
    // Both pages allow next, but a callback for the old offset is not a request for the new offset.
    expect(await request(page, 'next')).toBe(false);
    await capture(page);
    expect(await request(page, 'next')).toBe(true);
    await expect
        .poll(async () => (await events(page)).pages.at(-1))
        .toEqual({ direction: 'next', offset: 6, pageSize: 2 });
    for (const flag of [
        'Toggle busy',
        'Toggle disabled',
        'Toggle read-only',
        'Toggle next availability',
    ]) {
        await capture(page);
        await button(page, flag).click();
        await expect(next(page)).toBeDisabled();
        expect(await request(page, 'next')).toBe(false);
        await next(page).dispatchEvent('click');
        await button(page, flag).click();
        await expect(next(page)).toBeEnabled();
        expect(await request(page, 'next')).toBe(false);
    }
    await capture(page);
    await button(page, 'default').click();
    await expect(external(page)).toHaveCount(0);
    expect(await request(page, 'next')).toBe(false);
    await button(page, 'list-pagination-external').click();
    await expect(external(page)).toHaveCount(1);
    expect(await request(page, 'next')).toBe(false);
    await capture(page);
    await button(page, 'Toggle pagination presence').click();
    await expect(external(page)).toHaveCount(0);
    await expect(next(page)).toHaveCount(0);
    expect(await request(page, 'next')).toBe(false);
    await button(page, 'Toggle pagination presence').click();
    await expect(external(page)).toHaveCount(1);
    await expect(next(page)).toBeEnabled();
    expect(await request(page, 'next')).toBe(false);
    await expect.poll(async () => (await events(page)).pages.length).toBe(2);
    await capture(page);
    expect(await request(page, 'previous')).toBe(true);
    await expect
        .poll(async () => (await events(page)).pages.at(-1))
        .toEqual({ direction: 'previous', offset: 2, pageSize: 2 });
    expect((await events(page)).pages.length).toBe(3);
    expect((await state(page)).mode).toBe('unknown');
});
