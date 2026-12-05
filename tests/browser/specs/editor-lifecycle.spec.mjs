import { test, expect } from '@playwright/test';

const snapshot = async (page) =>
    JSON.parse(await page.getByTestId('optional-snapshot').textContent());
const events = async (page) => JSON.parse(await page.getByTestId('optional-events').textContent());

test('lifecycle: same-type legacy renderer is retired on domain change while draft DOM survives', async ({
    page,
}) => {
    await page.goto('/default-theme/?scenario=optional-editor');
    await page.getByRole('button', { name: 'Use null input', exact: true }).click();
    const header = page.locator('aur-form-field[data-aur-field="main"]');
    const select = header.getByLabel('Optional value optional selection', { exact: true });
    const old = await select.elementHandle();
    const draft = header.getByRole('textbox');
    const draftNode = await draft.elementHandle();
    await draft.focus();
    const before = await snapshot(page),
        counts = await events(page);
    await page
        .getByRole('button', { name: 'Toggle optional domain', exact: true })
        .evaluate((el) => el.click());
    await expect(select).toHaveValue('0');
    expect(await old.evaluate((el) => el.isConnected)).toBe(false);
    expect(await draft.evaluate((el, old) => el === old, draftNode)).toBe(true);
    await expect(draft).toBeFocused();
    await old.evaluate(async (el) => {
        await Promise.resolve();
        el.value = '2';
        el.dispatchEvent(new Event('change', { bubbles: true }));
    });
    expect(await snapshot(page)).toEqual(before);
    expect(await events(page)).toEqual(counts);
    await select.selectOption('2');
    await expect.poll(async () => (await events(page)).fields).toBe(counts.fields + 1);
});

test('lifecycle: row key reuse and confirmed discard disconnect old editor DOM', async ({
    page,
}) => {
    await page.goto('/default-theme/?scenario=optional-editor&policy=touched');
    // Resolve through the existing accessible grid rather than a runtime-private selector.
    const oldRow = await page
        .locator('aur-detail-grid')
        .getByRole('textbox')
        .first()
        .elementHandle();
    expect(oldRow).not.toBeNull();
    await page.getByRole('button', { name: 'Remove presentation row a', exact: true }).click();
    await page.getByRole('button', { name: 'Recreate presentation row a', exact: true }).click();
    expect(await oldRow.evaluate((el) => el.isConnected)).toBe(false);
    const header = page.locator('aur-form-field[data-aur-field="main"]');
    await header.getByRole('textbox').fill('changed draft');
    const oldHeader = await header.getByRole('textbox').elementHandle();
    await page.getByRole('button', { name: 'Discard presentation draft', exact: true }).click();
    await expect.poll(() => oldHeader.evaluate((el) => el.isConnected)).toBe(false);
    const before = await snapshot(page),
        counts = await events(page);
    for (const old of [oldRow, oldHeader])
        await old.evaluate(async (el) => {
            await Promise.resolve();
            el.value = 'obsolete';
            el.dispatchEvent(new Event('input', { bubbles: true }));
        });
    expect(await snapshot(page)).toEqual(before);
    expect(await events(page)).toEqual(counts);
});
