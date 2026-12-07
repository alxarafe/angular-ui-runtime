import { test, expect } from '@playwright/test';
const errors = new WeakMap();
const summary = (page) => page.getByRole('region', { name: 'Document feedback', exact: true });
const region = (page) => page.getByRole('region', { name: 'Keyed details', exact: true });
const action = (page, message) => summary(page).getByRole('button', { name: new RegExp(message) });
const events = async (page) => JSON.parse(await page.getByTestId('feedback-events').textContent());
const state = (page) => page.getByTestId('feedback-state').textContent();
const theme = (page, name) =>
    page.getByRole('button', { name, exact: true }).evaluate((el) => el.click());

test.beforeEach(async ({ page }) => {
    const faults = [];
    errors.set(page, faults);
    page.on('pageerror', (error) => faults.push(error.message));
    page.on('console', (message) => {
        if (message.type() === 'error') faults.push(message.text());
    });
    await page.goto('/default-theme/?scenario=feedback');
});
test.afterEach(async ({ page }) => expect(errors.get(page)).toEqual([]));

test('collection, row and exact opaque cell reveal use current retained targets in cards and tables', async ({
    page,
}) => {
    const before = await state(page);
    const cell = page.getByRole('textbox', { name: /^Editable cell/ });
    await action(page, 'Cell failure one').click();
    await expect(cell).toBeFocused();
    const node = await cell.elementHandle();
    for (const name of ['External detail body', 'default', 'External detail body']) {
        await theme(page, name);
        await expect(page.getByRole('table', { name: 'Keyed details', exact: true })).toHaveCount(
            name === 'default' ? 1 : 0,
        );
        const reveal = async (message, target, result) => {
            const count = (await events(page)).results.length;
            await action(page, message).focus();
            await page.keyboard.press('Enter');
            await expect.poll(async () => (await events(page)).results.length).toBe(count + 1);
            await expect(target).toBeFocused();
            expect((await events(page)).results.at(-1)).toBe(result);
        };
        await reveal('Collection failure', region(page), true);
        await reveal('Row failure', cell, true);
        await reveal('Cell failure one', cell, true);
        expect((await events(page)).requests.at(-1)).toEqual([
            { kind: 'property', name: 'rows' },
            { kind: 'row', key: 'opaque /?#' },
            { kind: 'property', name: 'value' },
        ]);
        for (const message of [
            'Unknown cell failure',
            'Removed row failure',
            'Disabled cell failure',
            'Excluded collection failure',
        ])
            await reveal(message, action(page, message), false);
        expect(await cell.evaluate((el, old) => el === old, node)).toBe(true);
        await expect(page.getByRole('textbox', { name: /^Disabled cell/ })).toBeDisabled();
        expect(await state(page)).toBe(before);
        expect((await events(page)).edits).toBe(0);
        expect((await events(page)).unexpected).toBe(0);
    }
});

test('repeated cell reveal scrolls an already focused editor into view in external cards', async ({
    page,
}) => {
    const before = await state(page),
        reveal = action(page, 'Cell failure one');
    await reveal.click();
    const cell = page.getByRole('textbox', { name: /^Editable cell/ });
    await expect(cell).toBeFocused();
    const node = await cell.elementHandle();
    await theme(page, 'External detail body');
    await expect(region(page).locator('article')).toHaveCount(1);
    await expect(cell).toBeFocused();
    await cell.evaluate((control) => {
        const article = control.closest('article');
        const region = control.closest('[role=region]');
        article.style.paddingTop = '16rem';
        region.style.maxHeight = '8rem';
        region.style.overflowY = 'auto';
        region.scrollTop = 0;
    });
    const inside = () =>
        cell.evaluate((control) => {
            const region = control.closest('[role=region]');
            const top = region.getBoundingClientRect().top + region.clientTop;
            const bounds = control.getBoundingClientRect();
            return bounds.top >= top - 1 && bounds.bottom <= top + region.clientHeight + 1;
        });
    expect(await inside()).toBe(false);
    const count = (await events(page)).results.length;
    await reveal.evaluate((el) => el.click());
    await expect.poll(async () => (await events(page)).results.length).toBe(count + 1);
    await expect(cell).toBeFocused();
    await expect.poll(inside).toBe(true);
    expect((await events(page)).results.at(-1)).toBe(true);
    expect(await cell.evaluate((el, old) => el === old, node)).toBe(true);
    expect(await state(page)).toBe(before);
    expect((await events(page)).edits).toBe(0);
    expect((await events(page)).unexpected).toBe(0);
});
