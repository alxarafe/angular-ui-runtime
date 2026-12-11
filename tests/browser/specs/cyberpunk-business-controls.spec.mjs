import { test, expect } from '@playwright/test';

const activate = (page, id) => page.getByRole('button', { name: id, exact: true }).click();
const knob = (control) =>
    control.evaluate((el) => getComputedStyle(el, '::before').insetInlineStart);

test('Cyberpunk native BOOLEAN retains null, keyboard activation, locks and native fallback', async ({
    page,
}) => {
    await page.goto('/default-theme/');
    const control = page.locator('aur-theme-shell #BOOLEAN');
    const result = page.locator('[data-field="BOOLEAN"] [data-testid="field-result"]');
    const original = await control.evaluate((el) => getComputedStyle(el).appearance);
    await page.locator('[data-package-theme="cyberpunk"]').click();
    await expect(control).toHaveCSS('appearance', 'none');
    await expect(control).toHaveJSProperty('indeterminate', true);
    await expect(result).toHaveText('null');
    const mixed = await knob(control);
    await control.evaluate((el) => el.style.setProperty('--aur-control-accent', '#1f3f5f'));
    await expect(control).toHaveCSS('color', 'rgb(31, 63, 95)');
    await control.evaluate((el) => el.style.removeProperty('--aur-control-accent'));
    await control.focus();
    await control.press('Space');
    await expect(control).toBeChecked();
    await expect(control).toHaveJSProperty('indeterminate', false);
    await expect(result).toHaveText('true');
    const on = await knob(control);
    await expect(control).toHaveCSS('color', 'rgb(73, 255, 128)');
    await expect(control).toHaveCSS('border-top-color', 'rgb(73, 255, 128)');
    await expect(control).not.toHaveCSS('box-shadow', 'none');
    await control.press('Space');
    await expect(control).not.toBeChecked();
    await expect(result).toHaveText('false');
    const off = await knob(control);
    expect(new Set([mixed, on, off]).size).toBe(3);
    await expect(control).toHaveCSS('color', 'rgb(255, 56, 94)');
    await expect(control).toHaveCSS('border-top-color', 'rgb(255, 56, 94)');
    await expect(control).not.toHaveCSS('box-shadow', 'none');
    await page.getByRole('button', { name: 'Read-only fields', exact: true }).click();
    await expect(control).toBeDisabled();
    await expect(result).toHaveText('false');
    await page.getByRole('button', { name: 'Edit fields', exact: true }).click();
    await page.getByRole('button', { name: 'Disable fields', exact: true }).click();
    await expect(control).toBeDisabled();
    await page.getByRole('button', { name: 'Edit fields', exact: true }).click();
    await page.emulateMedia({ forcedColors: 'active' });
    await expect(control).not.toHaveCSS('appearance', 'none');
    await page.emulateMedia({ forcedColors: 'none' });
    await page.locator('#package-default').click();
    await expect(control).toHaveCSS('appearance', original);
    await expect(result).toHaveText('false');
});

test('Cyberpunk document BOOLEAN uses the switch without changing selection semantics', async ({
    page,
}) => {
    await page.goto('/default-theme/?scenario=editor');
    const control = page.getByRole('checkbox', { name: 'Enabled', exact: true });
    const original = await control.evaluate((el) => getComputedStyle(el).appearance);
    await activate(page, 'cyberpunk');
    await expect(control).toHaveCSS('appearance', 'none');
    await expect(control).toBeChecked();
    await expect(control).toHaveCSS('color', 'rgb(73, 255, 128)');
    await control.uncheck();
    await expect(control).toHaveCSS('color', 'rgb(255, 56, 94)');
    await expect
        .poll(
            async () =>
                JSON.parse(await page.getByTestId('editor-snapshot').textContent()).properties.flag
                    .input,
        )
        .toEqual({ kind: 'value', value: false });
    await activate(page, 'default');
    await expect(control).toHaveCSS('appearance', original);
    await expect(control).not.toBeChecked();
    await page.goto('/default-theme/?scenario=list-ports');
    const row = page.locator('aur-list-grid').first().getByRole('checkbox').first();
    const rowAppearance = await row.evaluate((el) => getComputedStyle(el).appearance);
    await activate(page, 'cyberpunk');
    await expect(row).toHaveCSS('appearance', rowAppearance);
    await expect(row).toBeChecked();
});

test('Cyberpunk tabs skew only the decorative face and retain native keyboard selection', async ({
    page,
}) => {
    await page.goto('/default-theme/?scenario=form');
    await page.getByRole('button', { name: 'Use ordered layout', exact: true }).click();
    const form = page.getByRole('form', { name: 'Composition example', exact: true });
    const general = form.getByRole('tab', { name: 'General', exact: true });
    const details = form.getByRole('tab', { name: 'Details', exact: true });
    const face = (tab) => tab.evaluate((el) => getComputedStyle(el, '::before').transform);
    await activate(page, 'cyberpunk');
    await expect(general).toHaveAttribute('aria-selected', 'true');
    await expect(general).toHaveCSS('transform', 'none');
    expect(await face(general)).not.toBe('none');
    await general.focus();
    await general.press('ArrowRight');
    await expect(details).toBeFocused();
    await expect(details).toHaveAttribute('aria-selected', 'true');
    await details.evaluate((el) => el.style.setProperty('--aur-selected-surface', '#14283c'));
    await expect
        .poll(() => details.evaluate((el) => getComputedStyle(el, '::before').backgroundColor))
        .toBe('rgb(20, 40, 60)');
    await page.emulateMedia({ forcedColors: 'active' });
    expect(await face(details)).toBe('none');
    await page.emulateMedia({ forcedColors: 'none' });
    await details.press('Home');
    await expect(general).toBeFocused();
    await expect(general).toHaveAttribute('aria-selected', 'true');
    await expect(page.getByTestId('form-event')).toHaveText('');
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
        true,
    );
    await activate(page, 'default');
    await expect(page.getByTestId('form-theme')).toHaveText('default');
    await expect.poll(() => face(general)).toBe('none');
});
