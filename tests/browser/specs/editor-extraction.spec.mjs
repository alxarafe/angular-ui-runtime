import { test, expect } from '@playwright/test';

const snapshot = async (page) =>
    JSON.parse(await page.getByTestId('optional-snapshot').textContent());
const events = async (page) => JSON.parse(await page.getByTestId('optional-events').textContent());

test('extraction: retired optional DOM outputs stay disconnected and rejected neutral indexes restore the real selection', async ({
    page,
}) => {
    const errors = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await page.goto('/default-theme/?scenario=optional-editor');
    const header = page.locator('aur-form-field[data-aur-field="main"]');
    const scalar = header.getByLabel('Optional value optional selection', { exact: true });
    await expect(scalar).toHaveValue('5');
    const retired = await scalar.elementHandle();
    const retiredButton = await header
        .getByRole('button', { name: 'Probe scalar output', exact: true })
        .elementHandle();
    const state = await snapshot(page),
        counts = await events(page);
    await page
        .getByRole('button', { name: 'Compact presentation', exact: true })
        .evaluate((el) => el.click());
    await expect(header.getByTestId('optional-renderer')).toHaveText('alternative');
    expect(await retired.evaluate((el) => el.isConnected)).toBe(false);
    await retired.evaluate(async (el) => {
        await new Promise((resolve) => setTimeout(resolve, 0));
        el.value = '0';
        el.dispatchEvent(new Event('change', { bubbles: true }));
    });
    await retiredButton.evaluate((el) => el.click());
    expect(await snapshot(page)).toEqual(state);
    expect(await events(page)).toEqual(counts);
    await page
        .getByRole('button', { name: 'Unavailable presentation', exact: true })
        .evaluate((el) => el.click());
    const neutral = header.getByLabel('Optional value exact value', { exact: true });
    await expect(neutral).toHaveValue('5');
    await neutral.focus();
    for (const token of ['1.5', '01', '-1', '1e0', '']) {
        await neutral.evaluate((el, token) => {
            const option = document.createElement('option');
            option.value = token;
            el.add(option);
            el.value = token;
            el.dispatchEvent(new Event('change', { bubbles: true }));
            option.remove();
        }, token);
        await expect(neutral).toHaveValue('5');
        await expect(neutral).toBeFocused();
        expect(await snapshot(page)).toEqual(state);
        expect(await events(page)).toEqual(counts);
    }
    await expect(neutral.locator('option:checked')).toHaveText('Text "01"');
    expect(errors).toEqual([]);
});

test('extraction: ListGrid query contexts retain scalar artifacts without presence or document editing UI', async ({
    page,
}) => {
    await page.goto('/default-theme/?scenario=list-ports');
    const list = page.locator('aur-list-grid').first();
    const fields = list.locator('aur-form-field');
    await expect(fields.first()).toBeVisible();
    await expect(
        fields.locator('aur-document-input,aur-document-control,aur-choice-selector'),
    ).toHaveCount(0);
    await expect(fields.getByRole('button', { includeHidden: true })).toHaveCount(0);
    const filter = list.getByRole('textbox', { name: /^Filter text/ });
    await filter.fill(' 18446744073709551615.000e- ');
    await expect(filter).toHaveValue(' 18446744073709551615.000e- ');
    await filter.focus();
    await filter.evaluate((el) => el.setSelectionRange(2, 8));
    const node = await filter.elementHandle();
    await page
        .getByRole('button', { name: 'alternative', exact: true })
        .evaluate((el) => el.click());
    await expect(filter).toBeFocused();
    expect(await filter.evaluate((el, old) => el === old, node)).toBe(true);
    expect(await filter.evaluate((el) => [el.selectionStart, el.selectionEnd])).toEqual([2, 8]);
    await expect(
        fields.locator('aur-document-input,aur-document-control,aur-choice-selector'),
    ).toHaveCount(0);
});
