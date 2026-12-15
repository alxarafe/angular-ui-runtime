import { test, expect } from '@playwright/test';

test('installed standalone fields keep scalar and lossless channels separate', async ({ page }) => {
    const errors = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await page.goto('/default-theme/?scenario=manual-field&facade');
    const scalar = page.getByRole('textbox', { name: 'Scalar value', exact: true });
    const document = page.getByRole('textbox', { name: 'Document value', exact: true });
    const counts = page.getByTestId('manual-counts');
    await expect(scalar).toHaveValue('001');
    await expect(document).toHaveValue('initial');
    await expect(page.getByText('Application-owned value', { exact: true })).toBeVisible();
    await expect(counts).toHaveText('[0,0,0]');
    await scalar.fill('0009007199254740993123');
    await expect(page.getByTestId('scalar-event')).toHaveText(
        JSON.stringify({
            id: 'scalar',
            path: [{ kind: 'property', name: 'scalar' }],
            value: '0009007199254740993123',
        }),
    );
    await document.fill('  exact draft  ');
    await expect(page.getByTestId('document-event')).toHaveText(
        JSON.stringify({
            id: 'document',
            path: [{ kind: 'property', name: 'document' }],
            input: { kind: 'raw', text: '  exact draft  ' },
        }),
    );
    await expect(counts).toHaveText('[1,1,0]');
    await page.getByRole('button', { name: 'Focus document field' }).click();
    await expect(document).toBeFocused();
    await page.getByRole('button', { name: 'Toggle read only' }).click();
    await expect(scalar).toHaveJSProperty('readOnly', true);
    await expect(document).toHaveJSProperty('readOnly', true);
    for (const field of [scalar, document])
        await field.evaluate((element) => {
            element.value = 'blocked';
            element.dispatchEvent(new Event('input', { bubbles: true }));
        });
    await expect(counts).toHaveText('[1,1,0]');
    await page.getByRole('button', { name: 'Toggle exclusion' }).click();
    await expect(scalar).toHaveCount(0);
    await expect(page.getByText('Application-owned value', { exact: true })).toHaveCount(0);
    await page.getByRole('button', { name: 'Toggle exclusion' }).click();
    await expect(scalar).toHaveValue('0009007199254740993123');
    await expect(counts).toHaveText('[1,1,0]');
    expect(errors).toEqual([]);
});

test('standalone settings use one scalar channel and retain unrelated drafts across themes', async ({
    page,
}) => {
    const errors = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await page.goto('/default-theme/?scenario=manual-field&facade');
    const toggle = page.getByRole('button', { name: 'Settings', exact: true });
    const panel = page.getByRole('region', { name: 'Settings', exact: true });
    const theme = panel.getByRole('combobox', { name: 'Visual theme', exact: true });
    const debug = panel.getByRole('checkbox', { name: 'Debug mode', exact: true });
    const document = page.getByRole('textbox', { name: 'Document value', exact: true });
    const count = page.getByTestId('settings-count');
    await expect(toggle).toHaveAttribute('aria-expanded', 'false');
    await expect(panel).toBeHidden();
    await document.fill('  exact unsaved draft  ');
    await toggle.focus();
    await toggle.press('Enter');
    await expect(panel).toBeVisible();
    await expect(theme).toHaveValue('default');
    await expect(theme.locator('option:not(:disabled)')).toHaveCount(5);
    await expect(panel.getByRole('button')).toHaveCount(0);
    await expect(count).toHaveText('0');
    await debug.check();
    await expect(count).toHaveText('1');
    let changes = 1;
    for (const id of ['alternative', 'cyberpunk', 'vintage', 'high-contrast', 'default']) {
        await theme.focus();
        await theme.selectOption(id);
        await expect(theme).toHaveValue(id);
        await expect(theme).toBeFocused();
        await expect(debug).toBeChecked();
        await expect(count).toHaveText(String(++changes));
        await expect(document).toHaveValue('  exact unsaved draft  ');
        await expect(page.getByTestId('manual-counts')).toHaveText('[0,1,0]');
    }
    await toggle.click();
    await expect(panel).toBeHidden();
    await toggle.click();
    await expect(theme).toHaveValue('default');
    await expect(debug).toBeChecked();
    await expect(count).toHaveText(String(changes));
    expect(errors).toEqual([]);
});
