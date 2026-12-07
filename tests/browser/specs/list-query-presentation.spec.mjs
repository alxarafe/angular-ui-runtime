import { test, expect } from '@playwright/test';
const host = (page) => page.locator('aur-list-grid').first();
const button = (page, name) => page.getByRole('button', { name, exact: true });
const apply = (page) => host(page).getByRole('button', { name: 'Apply query', exact: true });
const filter = (page) => host(page).getByRole('textbox', { name: /^Filter text/ });
const events = async (page) => JSON.parse(await page.getByTestId('list-events').textContent());
const request = (page) => page.evaluate(() => globalThis.__qaListApply());
const capture = (page) => button(page, 'Capture query callback').click();
const external = (page) => page.locator('qa-external-list-query');
const faults = new WeakMap();
test.beforeEach(async ({ page }) => {
    const errors = [];
    faults.set(page, errors);
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (e) => {
        if (e.type() === 'error') errors.push(e.text());
    });
    await page.goto('/default-theme/?scenario=list-ports');
});
test.afterEach(async ({ page }) => expect(faults.get(page)).toEqual([]));

test('external query presentation retains fields, exact values, row nodes and logical Apply focus', async ({
    page,
}) => {
    const text = filter(page),
        sort = host(page).getByRole('combobox', { name: 'Primary sort', exact: true }),
        row = host(page).getByRole('checkbox').first();
    const exact = '  9007199254740993e- e\u0301 /?#  ';
    await text.fill(exact);
    await sort.selectOption({ value: 'opaque /?#' });
    await expect(text).toHaveValue(exact);
    await expect
        .poll(async () => (await events(page)).edits.at(-1))
        .toEqual({ id: 'sort', value: 'opaque /?#' });
    const before = await events(page);
    const textNode = await text.elementHandle(),
        sortNode = await sort.elementHandle(),
        rowNode = await row.elementHandle();
    for (const [index, theme] of [
        'list-query-external',
        'default',
        'list-query-external',
        'grid-frame',
    ].entries()) {
        const focus = index % 2 ? sort : text;
        await focus.focus();
        await button(page, theme).evaluate((el) => el.click());
        await expect(external(page)).toHaveCount(theme === 'list-query-external' ? 1 : 0);
        await expect(focus).toBeFocused();
        expect(await text.evaluate((el, old) => el === old, textNode)).toBe(true);
        expect(await sort.evaluate((el, old) => el === old, sortNode)).toBe(true);
        expect(await row.evaluate((el, old) => el === old, rowNode)).toBe(true);
        await expect(text).toHaveValue(exact);
        await expect(sort).toHaveValue('opaque /?#');
        expect(await events(page)).toEqual(before);
        expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
            true,
        );
    }
    await apply(page).focus();
    await button(page, 'list-query-external').evaluate((el) => el.click());
    await expect(external(page)).toHaveCount(1);
    await expect(apply(page)).toBeFocused();
    await button(page, 'default').evaluate((el) => el.click());
    await expect(external(page)).toHaveCount(0);
    await expect(apply(page)).toBeFocused();
    expect(await events(page)).toEqual(before);
    await page.keyboard.press('Enter');
    await expect.poll(async () => (await events(page)).applies.length).toBe(1);
    expect((await events(page)).applies[0].find((item) => item.id === 'filter').value).toBe(exact);
});

test('external query callbacks apply current controlled values and retire on locks, replacement and removal', async ({
    page,
}) => {
    await button(page, 'list-query-external').click();
    await expect(external(page)).toHaveCount(1);
    await capture(page);
    await filter(page).fill('  latest /?#  ');
    await expect
        .poll(async () => (await events(page)).edits.at(-1))
        .toEqual({ id: 'filter', value: '  latest /?#  ' });
    expect(await request(page)).toBe(true);
    await expect.poll(async () => (await events(page)).applies.length).toBe(1);
    expect((await events(page)).applies[0].find((item) => item.id === 'filter').value).toBe(
        '  latest /?#  ',
    );
    for (const flag of ['Toggle busy', 'Toggle disabled', 'Toggle read-only']) {
        await capture(page);
        await button(page, flag).click();
        await expect(apply(page)).toBeDisabled();
        expect(await request(page)).toBe(false);
        await button(page, flag).click();
        await expect(apply(page)).toBeEnabled();
        expect(await request(page)).toBe(false);
    }
    await capture(page);
    await button(page, 'default').click();
    await expect(external(page)).toHaveCount(0);
    expect(await request(page)).toBe(false);
    await button(page, 'list-query-external').click();
    await expect(external(page)).toHaveCount(1);
    expect(await request(page)).toBe(false);
    await capture(page);
    await button(page, 'Toggle query presence').click();
    await expect(external(page)).toHaveCount(0);
    await expect(filter(page)).toHaveCount(0);
    expect(await request(page)).toBe(false);
    await button(page, 'Toggle query presence').click();
    await expect(external(page)).toHaveCount(1);
    await expect(filter(page)).toHaveValue('  latest /?#  ');
    expect(await request(page)).toBe(false);
    await expect.poll(async () => (await events(page)).applies.length).toBe(1);
    await capture(page);
    expect(await request(page)).toBe(true);
    await expect.poll(async () => (await events(page)).applies.length).toBe(2);
});
