import { test, expect } from '@playwright/test';
const errors = new WeakMap();
const button = (page, name) => page.getByRole('button', { name, exact: true });
const region = (page) => page.getByRole('region', { name: 'First rows', exact: true });
const table = (page) => page.getByRole('table', { name: 'First rows', exact: true });
const field = (page, name) => region(page).getByLabel(name, { exact: true });
const action = (page, name) => region(page).getByRole('button', { name, exact: true });
const lastEvent = async (page) =>
    JSON.parse((await page.getByTestId('grid-event').textContent()) || 'null');
const changeTheme = (page, name) => button(page, name).evaluate((el) => el.click());
const sameNode = (locator, handle) => locator.evaluate((node, old) => node === old, handle);
test.beforeEach(async ({ page }) => {
    const faults = [];
    errors.set(page, faults);
    page.on('pageerror', (error) => faults.push(error.message));
    page.on('console', (message) => {
        if (message.type() === 'error') faults.push(message.text());
    });
});
test.afterEach(async ({ page }) => expect(errors.get(page)).toEqual([]));

test('real DetailGrid editors and row actions move between native tables and cards with exact draft, caret and focus', async ({
    page,
}) => {
    await page.goto('/default-theme/?scenario=grid');
    const amount = field(page, 'Amount — Row b'),
        quantity = field(page, 'Quantity — Row b'),
        score = field(page, 'Score — Row b');
    const remove = action(page, 'Remove Row b'),
        add = button(page, 'Add row to First rows');
    const exact = '9223372036854775808.000000001e-';
    await amount.fill(exact);
    await expect
        .poll(() => lastEvent(page))
        .toMatchObject({ kind: 'cell', key: 'b', field: 'amount', value: exact });
    const before = await lastEvent(page),
        data = await page.getByTestId('grid-data').textContent();
    const handles = await Promise.all(
        [amount, quantity, score, remove, add].map((locator) => locator.elementHandle()),
    );
    await amount.evaluate((el) => el.setSelectionRange(3, 10, 'backward'));
    for (const name of ['External detail body', 'default', 'External detail body', 'default']) {
        await changeTheme(page, name);
        const cards = name !== 'default';
        await expect(table(page)).toHaveCount(cards ? 0 : 1);
        await expect(region(page).locator('article[data-qa-row]')).toHaveCount(cards ? 2 : 0);
        await expect(amount).toBeFocused();
        await expect(amount).toHaveValue(exact);
        expect(
            await amount.evaluate((el) => [
                el.selectionStart,
                el.selectionEnd,
                el.selectionDirection,
            ]),
        ).toEqual([3, 10, 'backward']);
        for (const [index, locator] of [amount, quantity, score, remove, add].entries())
            expect(await sameNode(locator, handles[index])).toBe(true);
        await expect(field(page, 'Locked — Row b')).toBeDisabled();
        expect(await lastEvent(page)).toEqual(before);
        expect(await page.getByTestId('grid-data').textContent()).toBe(data);
        expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
            true,
        );
    }
    await remove.focus();
    await changeTheme(page, 'External detail body');
    await expect(remove).toBeFocused();
    expect(await sameNode(remove, handles[3])).toBe(true);
    await region(page).focus();
    await changeTheme(page, 'default');
    await expect(region(page)).toBeFocused();
    // A real toolbar click must retain its own focus rather than stealing it back.
    await amount.focus();
    await button(page, 'External detail body').focus();
    await button(page, 'External detail body').press('Enter');
    await expect(button(page, 'External detail body')).toBeFocused();
    await expect(table(page)).toHaveCount(0);
    expect(await lastEvent(page)).toEqual(before);
});

test('card placements survive reorder and reject retired row instances across deletion, key reuse and table restoration', async ({
    page,
}) => {
    await page.goto('/default-theme/?scenario=grid');
    await button(page, 'Use colliding row labels').click();
    const a = field(page, 'Amount — Repeated (row 1) (row 1)'),
        b = field(page, 'Amount — Repeated (row 2)');
    const retired = await a.elementHandle(),
        surviving = await b.elementHandle();
    await changeTheme(page, 'External detail body');
    await expect(table(page)).toHaveCount(0);
    expect(await sameNode(a, retired)).toBe(true);
    expect(await sameNode(b, surviving)).toBe(true);
    await action(page, 'Remove Repeated (row 1) (row 1)').click();
    await expect
        .poll(() => lastEvent(page))
        .toMatchObject({ kind: 'remove-row', key: 'private-a' });
    await expect(a).toHaveCount(0);
    expect(await retired.evaluate((el) => el.isConnected)).toBe(false);
    expect(await sameNode(field(page, 'Amount — Repeated'), surviving)).toBe(true);
    await button(page, 'Use colliding row labels').click();
    await expect(a).toBeVisible();
    expect(await sameNode(a, retired)).toBe(false);
    expect(await sameNode(b, surviving)).toBe(true);
    await action(page, 'Move up Repeated (row 2)').click();
    await expect
        .poll(() => lastEvent(page))
        .toMatchObject({ kind: 'move-row', key: 'private-b', before: 'private-a' });
    await expect.poll(() => sameNode(a, surviving)).toBe(true);
    await a.fill('1e-');
    await expect
        .poll(() => lastEvent(page))
        .toMatchObject({ kind: 'cell', key: 'private-b', field: 'amount', value: '1e-' });
    await changeTheme(page, 'default');
    await expect(table(page)).toBeVisible();
    await expect(a).toHaveValue('1e-');
    await expect(a).toBeFocused();
    expect(await sameNode(a, surviving)).toBe(true);
});

test('document-bound lossless cell, feedback and accessible descriptions survive external detail body replacement', async ({
    page,
}) => {
    await page.goto('/default-theme/?scenario=feedback');
    const summary = page.getByRole('region', { name: 'Document feedback', exact: true });
    const action = (message) => summary.getByRole('button', { name: new RegExp(message) });
    const grid = page.getByRole('region', { name: 'Keyed details', exact: true });
    await action('Cell failure one').click();
    const cell = grid.getByRole('textbox', { name: /^Editable cell/ });
    await expect(cell).toBeFocused();
    const exact = '  exact e\u0301  ';
    await cell.fill(exact);
    const events = async () => JSON.parse(await page.getByTestId('feedback-events').textContent());
    await expect.poll(async () => (await events()).edits).toBe(1);
    const before = await events(),
        state = await page.getByTestId('feedback-state').textContent();
    const node = await cell.elementHandle();
    const descriptions = (locator) =>
        locator.evaluate((el) => {
            const ids = (el.getAttribute('aria-describedby') ?? '').split(/\s+/).filter(Boolean);
            const ownerIds = (el.closest('aur-form-field')?.getAttribute('aria-describedby') ?? '')
                .split(/\s+/)
                .filter(Boolean);
            return [...new Set([...ids, ...ownerIds])].map((id) => [
                id,
                document.getElementById(id)?.textContent ?? null,
            ]);
        });
    const described = await descriptions(cell);
    expect(described.every(([, message]) => message !== null)).toBe(true);
    for (const name of ['External detail body', 'default']) {
        await changeTheme(page, name);
        await expect(page.getByRole('table', { name: 'Keyed details', exact: true })).toHaveCount(
            name === 'default' ? 1 : 0,
        );
        await expect(cell).toBeFocused();
        await expect(cell).toHaveValue(exact);
        expect(await sameNode(cell, node)).toBe(true);
        expect(await descriptions(cell)).toEqual(described);
        await expect(grid.getByRole('textbox', { name: /^Disabled cell/ })).toBeDisabled();
        await expect(summary).toContainText('Cell failure one');
        await expect(summary).toContainText('Row failure');
        expect(await page.getByTestId('feedback-state').textContent()).toBe(state);
        expect(await events()).toEqual(before);
    }
});
