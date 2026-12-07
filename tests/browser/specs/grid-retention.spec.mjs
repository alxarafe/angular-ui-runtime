import { test, expect } from '@playwright/test';

const editor = (page, label) => page.getByRole('textbox', { name: label, exact: true });
const button = (page, name) => page.getByRole('button', { name, exact: true });
const switchWithoutTakingFocus = (page, name) =>
    button(page, name).evaluate((node) => node.click());

test('cell views survive incompatible native table and card containers with exact draft and caret', async ({
    page,
}) => {
    const errors = [];
    page.on('pageerror', (error) => errors.push(error.message));
    page.on('console', (message) => {
        if (message.type() === 'error') errors.push(message.text());
    });
    await page.goto('/default-theme/?scenario=grid-retention');
    const cells = page.locator('qa-retained-cell');
    await expect(cells).toHaveCount(4);
    await expect(page.getByTestId('retention-lifetime')).toHaveText('4/0');
    const amount = editor(page, 'A amount');
    const quantity = editor(page, 'A quantity');
    const exact = '9223372036854775808.000000001e-';
    await expect(quantity).toHaveValue('18446744073709551615');
    await amount.fill(exact);
    await expect(page.getByTestId('retention-events')).toHaveText('1');
    const editorNode = await amount.elementHandle();
    const cellNodes = await cells.elementHandles();
    await amount.focus();
    await amount.evaluate((el) => el.setSelectionRange(4, 9, 'backward'));
    for (const mode of ['Cards', 'Table', 'Cards', 'Table']) {
        await switchWithoutTakingFocus(page, mode);
        await expect(page.getByRole('table', { name: 'Retained cells', exact: true })).toHaveCount(
            mode === 'Table' ? 1 : 0,
        );
        await expect(page.locator('article[data-qa-row]')).toHaveCount(mode === 'Cards' ? 2 : 0);
        await expect(amount).toBeFocused();
        await expect(amount).toHaveValue(exact);
        expect(await amount.evaluate((el, original) => el === original, editorNode)).toBe(true);
        expect(
            await amount.evaluate((el) => [
                el.selectionStart,
                el.selectionEnd,
                el.selectionDirection,
            ]),
        ).toEqual([4, 9, 'backward']);
        for (let index = 0; index < cellNodes.length; index++) {
            expect(
                await cells
                    .nth(index)
                    .evaluate((el, original) => el === original, cellNodes[index]),
            ).toBe(true);
        }
        await expect(page.getByTestId('retention-lifetime')).toHaveText('4/0');
        await expect(page.getByTestId('retention-events')).toHaveText('1');
    }
    await switchWithoutTakingFocus(page, 'Reverse rows');
    expect(
        await page
            .locator('[data-qa-row]')
            .evaluateAll((nodes) => nodes.map((el) => el.dataset.qaRow)),
    ).toEqual(['B', 'A']);
    await expect(amount).toBeFocused();
    expect(await amount.evaluate((el, original) => el === original, editorNode)).toBe(true);
    await button(page, 'Cards').click();
    await expect(button(page, 'Cards')).toBeFocused();
    await expect(amount).toHaveValue(exact);
    await expect(page.getByTestId('retention-events')).toHaveText('1');
    expect(errors).toEqual([]);
});

test('removed cells are destroyed once and reused keys create fresh views without retiring surviving cells', async ({
    page,
}) => {
    await page.goto('/default-theme/?scenario=grid-retention');
    const a = editor(page, 'A amount');
    const b = editor(page, 'B amount');
    await expect(a).toBeVisible();
    await b.fill('9007199254740993.000000001');
    const retired = await a.elementHandle();
    const surviving = await b.elementHandle();
    await b.focus();
    await switchWithoutTakingFocus(page, 'Remove row A');
    await expect(a).toHaveCount(0);
    await expect(b).toBeFocused();
    await expect(page.getByTestId('retention-lifetime')).toHaveText('4/2');
    await switchWithoutTakingFocus(page, 'Cards');
    await expect(b).toBeFocused();
    await switchWithoutTakingFocus(page, 'Restore row A');
    await expect(a).toBeVisible();
    await expect(b).toBeFocused();
    expect(await a.evaluate((el, original) => el === original, retired)).toBe(false);
    expect(await b.evaluate((el, original) => el === original, surviving)).toBe(true);
    await expect(b).toHaveValue('9007199254740993.000000001');
    await expect(page.getByTestId('retention-lifetime')).toHaveText('6/2');
    await switchWithoutTakingFocus(page, 'Clear rows');
    await expect(page.locator('qa-retained-cell')).toHaveCount(0);
    await expect(page.getByTestId('retention-lifetime')).toHaveText('6/6');
    await expect(page.getByTestId('retention-events')).toHaveText('1');
});
