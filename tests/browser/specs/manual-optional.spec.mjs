import { test, expect } from '@playwright/test';

test('manual optional fields retain exact scalar and lossless intents through resolution and permissions', async ({
    page,
}) => {
    const errors = [];
    page.on('pageerror', (error) => errors.push(error.message));
    page.on('console', (message) => {
        if (message.type() === 'error') errors.push(message.text());
    });
    await page.goto('/default-theme/?scenario=manual-field&optional-controls=1');
    const region = page.getByRole('region', { name: 'Manual optional controls' });
    const rating = region.getByLabel('Manual rating', { exact: true });
    const exact = region.getByLabel('Manual exact rating', { exact: true });
    const draft = region.getByLabel('Manual exact rating draft', { exact: true });
    const fallback = region.getByLabel('Manual exact rating exact value', { exact: true });
    const scalarEvents = region.getByTestId('manual-rating-events');
    const exactEvents = region.getByTestId('manual-exact-rating-events');
    const scalar = [];
    const edits = [];
    const recordScalar = async (value) => {
        scalar.push({ id: 'rating', path: [{ kind: 'property', name: 'rating' }], value });
        await expect(scalarEvents).toHaveText(JSON.stringify(scalar));
    };
    const recordEdit = async (input) => {
        edits.push({
            id: 'exact-rating',
            path: [{ kind: 'property', name: 'exact-rating' }],
            input,
        });
        await expect(exactEvents).toHaveText(JSON.stringify(edits));
    };
    const assertEvents = async () => {
        await expect(scalarEvents).toHaveText(JSON.stringify(scalar));
        await expect(exactEvents).toHaveText(JSON.stringify(edits));
        await expect(page.getByTestId('manual-counts')).toHaveText('[0,0,0]');
    };
    const switchTheme = (id) =>
        region.getByRole('button', { name: id, exact: true }).evaluate((el) => el.click());
    await expect(rating).toHaveValue('3');
    await expect(rating).toHaveJSProperty('tagName', 'INPUT');
    await expect(exact).toHaveJSProperty('tagName', 'SELECT');
    await expect(exact.locator('option:checked')).toHaveText('9223372036854775808');
    await assertEvents();
    await rating.press('ArrowRight');
    await recordScalar('4');
    await exact.selectOption({ label: '9223372036854775816' });
    await recordEdit({ kind: 'value', value: '9223372036854775816' });
    await draft.fill('9223372036854775817');
    await recordEdit({ kind: 'raw', text: '9223372036854775817' });
    await expect(exact).toHaveCount(0);
    await expect(fallback).toBeVisible();
    await expect(fallback).toHaveValue('');
    await expect(draft).toHaveValue('9223372036854775817');
    await fallback.selectOption('11');
    await recordEdit({ kind: 'value', value: '9223372036854775817' });
    await expect(exact.locator('option:checked')).toHaveText('9223372036854775817');
    await expect(fallback).toHaveCount(0);
    for (const id of ['alternative', 'cyberpunk', 'vintage', 'high-contrast']) {
        await rating.focus();
        await switchTheme(id);
        await expect(rating).toHaveJSProperty('tagName', 'SELECT');
        await expect(rating).toBeFocused();
        await expect(rating.locator('option:checked')).toHaveText('4');
        await expect(exact.locator('option:checked')).toHaveText('9223372036854775817');
        await assertEvents();
    }
    await rating.selectOption({ label: 'No rating' });
    await recordScalar(null);
    await rating.selectOption({ label: '0' });
    await recordScalar('0');
    await exact.selectOption({ label: 'No rating' });
    await recordEdit({ kind: 'value', value: null });
    await expect(exact.locator('option:checked')).toHaveText('No rating');
    await rating.focus();
    await switchTheme('default');
    await expect(rating).toHaveJSProperty('tagName', 'INPUT');
    await expect(rating).toBeFocused();
    await expect(rating).toHaveValue('0');
    await assertEvents();
    for (const name of ['Toggle read only', 'Toggle optional disabled']) {
        const toggle = page.getByRole('button', { name, exact: true });
        await toggle.click();
        await expect(rating).toBeDisabled();
        await expect(exact).toBeDisabled();
        await rating.evaluate((node) => {
            node.value = '5';
            node.dispatchEvent(new Event('input', { bubbles: true }));
        });
        await exact.evaluate((node) => {
            node.value = '11';
            node.dispatchEvent(new Event('change', { bubbles: true }));
        });
        await assertEvents();
        await toggle.click();
        await expect(rating).toBeEnabled();
        await expect(exact).toBeEnabled();
    }
    const exclusion = page.getByRole('button', { name: 'Toggle exclusion', exact: true });
    await exclusion.click();
    await expect(rating).toHaveCount(0);
    await expect(exact).toHaveCount(0);
    await exclusion.click();
    await expect(rating).toHaveValue('0');
    await expect(exact.locator('option:checked')).toHaveText('No rating');
    await rating.press('ArrowRight');
    await recordScalar('1');
    await exact.selectOption({ label: '9223372036854775817' });
    await recordEdit({ kind: 'value', value: '9223372036854775817' });
    await assertEvents();
    expect(errors).toEqual([]);
});
