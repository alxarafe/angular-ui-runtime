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
