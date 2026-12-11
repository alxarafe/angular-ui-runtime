import { test, expect } from '@playwright/test';

const mark = (control) =>
    control.evaluate((el) => {
        const style = getComputedStyle(el, '::before');
        return [style.content, style.borderBottomWidth, style.borderRightWidth];
    });

test('HAL NR/1 field checkbox preserves null, keyboard activation, locks and token precedence', async ({
    page,
}) => {
    await page.goto('/default-theme/');
    const control = page.locator('aur-theme-shell #BOOLEAN');
    const result = page.locator('[data-field="BOOLEAN"] [data-testid="field-result"]');
    const original = await control.evaluate((el) => getComputedStyle(el).appearance);
    await page.locator('[data-package-theme="vintage"]').click();
    await expect(control).toHaveCSS('appearance', 'none');
    await expect(control).toHaveJSProperty('indeterminate', true);
    await expect(result).toHaveText('null');
    expect(await mark(control)).toEqual(['""', '2px', '0px']);
    await control.focus();
    await control.press('Space');
    await expect(control).toBeChecked();
    await expect(control).toHaveJSProperty('indeterminate', false);
    await expect(result).toHaveText('true');
    expect(await mark(control)).toEqual(['""', '2px', '2px']);
    await control.evaluate((el) => el.style.setProperty('--aur-control-accent', '#1f3f5f'));
    await expect(control).toHaveCSS('color', 'rgb(31, 63, 95)');
    await control.press('Space');
    await expect(control).not.toBeChecked();
    await expect(result).toHaveText('false');
    expect((await mark(control))[0]).toBe('none');
    await page.getByRole('button', { name: 'Read-only fields', exact: true }).click();
    await expect(control).toBeDisabled();
    await expect(result).toHaveText('false');
    await page.getByRole('button', { name: 'Edit fields', exact: true }).click();
    await page.getByRole('button', { name: 'Disable fields', exact: true }).click();
    await expect(control).toBeDisabled();
    await page.getByRole('button', { name: 'Edit fields', exact: true }).click();
    await page.emulateMedia({ forcedColors: 'active' });
    await expect(control).not.toHaveCSS('appearance', 'none');
    expect((await mark(control))[0]).toBe('none');
    await page.emulateMedia({ forcedColors: 'none' });
    await control.evaluate((el) => el.style.removeProperty('--aur-control-accent'));
    await page.locator('#package-default').click();
    await expect(control).toHaveCSS('appearance', original);
    await expect(result).toHaveText('false');
});

test('HAL NR/1 document editor checkbox changes presentation without changing the document contract', async ({
    page,
}) => {
    await page.goto('/default-theme/?scenario=editor');
    const control = page.getByRole('checkbox', { name: 'Enabled', exact: true });
    const original = await control.evaluate((el) => getComputedStyle(el).appearance);
    await page.getByRole('button', { name: 'vintage', exact: true }).click();
    await expect(control).toHaveCSS('appearance', 'none');
    await control.uncheck();
    await expect
        .poll(async () => {
            const state = JSON.parse(await page.getByTestId('editor-snapshot').textContent());
            return state.properties.flag.input;
        })
        .toEqual({ kind: 'value', value: false });
    await page.getByRole('button', { name: 'default', exact: true }).click();
    await expect(control).toHaveCSS('appearance', original);
    await expect(control).not.toBeChecked();
});

test('HAL NR/1 list selection uses the same native classic checkbox without modifying selection', async ({
    page,
}) => {
    await page.goto('/default-theme/?scenario=list-ports');
    const grid = page.locator('aur-list-grid').first();
    const control = grid.getByRole('checkbox').first();
    const original = await control.evaluate((el) => getComputedStyle(el).appearance);
    await expect(control).toBeChecked();
    await page.getByRole('button', { name: 'vintage', exact: true }).click();
    await expect(control).toHaveCSS('appearance', 'none');
    await expect(control).toBeChecked();
    expect(await mark(control)).toEqual(['""', '2px', '2px']);
    await page.getByRole('button', { name: 'Toggle selection acceptance', exact: true }).click();
    await control.click();
    await expect(control).not.toBeChecked();
    await expect
        .poll(async () => JSON.parse(await page.getByTestId('list-events').textContent()).selection)
        .toEqual([{ key: 'a /?#', selected: false }]);
    await expect
        .poll(async () => JSON.parse(await page.getByTestId('list-state').textContent()).selected)
        .toEqual(['outside']);
    await page.getByRole('button', { name: 'default', exact: true }).click();
    await expect(control).toHaveCSS('appearance', original);
    await expect(control).not.toBeChecked();
});
