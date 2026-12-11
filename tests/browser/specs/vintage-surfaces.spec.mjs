import { test, expect } from '@playwright/test';

const activate = (page, id) => page.getByRole('button', { name: id, exact: true }).click();
const background = (locator) => locator.evaluate((el) => getComputedStyle(el).backgroundColor);

test('HAL NR/1 dialog surfaces distinguish editable, readonly and disabled fields', async ({
    page,
}) => {
    await page.goto('/default-theme/?scenario=form');
    const form = page.getByRole('form', { name: 'Composition example', exact: true });
    const surface = page.locator('.aur-form-surface').filter({ has: form });
    await expect(surface).toHaveCount(1);
    const exact = form.getByLabel('Exact text', { exact: true });
    const disabled = form.getByLabel('Disabled field', { exact: true });
    const initial = await background(surface);
    await activate(page, 'vintage');
    await expect(surface).toHaveCSS('background-color', 'rgb(192, 192, 192)');
    await expect(exact).toHaveCSS('background-color', 'rgb(255, 255, 255)');
    await expect(exact).toHaveCSS('box-shadow', /inset/);
    await expect(disabled).toBeDisabled();
    await expect(disabled).toHaveCSS('background-color', 'rgb(212, 212, 212)');
    await exact.fill('9223372036854775808.000000001');
    await expect(page.getByTestId('form-values')).toContainText('9223372036854775808.000000001');
    await activate(page, 'Toggle read-only');
    await expect(exact).toHaveJSProperty('readOnly', true);
    await expect(exact).toHaveCSS('background-color', 'rgb(192, 192, 192)');
    await exact.evaluate((el) => el.style.setProperty('--aur-read-only-surface', '#c8d2dc'));
    await expect(exact).toHaveCSS('background-color', 'rgb(200, 210, 220)');
    await exact.evaluate((el) => el.style.removeProperty('--aur-read-only-surface'));
    await page.emulateMedia({ forcedColors: 'active' });
    await expect(exact).toHaveCSS('box-shadow', 'none');
    await expect(disabled).toHaveCSS('box-shadow', 'none');
    await expect(surface).toHaveCSS('box-shadow', 'none');
    await page.emulateMedia({ forcedColors: 'none' });
    await activate(page, 'Toggle read-only');
    await expect(exact).toHaveCSS('background-color', 'rgb(255, 255, 255)');
    await activate(page, 'default');
    await expect(surface).toHaveCSS('background-color', initial);
    await expect(exact).toHaveValue('9223372036854775808.000000001');
});

test('HAL NR/1 list query controls retain readonly and disabled semantics and token overrides', async ({
    page,
}) => {
    await page.goto('/default-theme/?scenario=list-ports');
    const grid = page.locator('aur-list-grid').first();
    const readonly = grid.getByRole('textbox', { name: 'Readonly query input', exact: true });
    const disabled = grid.getByRole('textbox', { name: 'Disabled query input', exact: true });
    const editable = grid.getByRole('textbox', { name: 'Search term', exact: true });
    const initial = await background(disabled);
    await activate(page, 'vintage');
    await expect(readonly).toHaveJSProperty('readOnly', true);
    await expect(disabled).toBeDisabled();
    await expect(readonly).toHaveCSS('background-color', 'rgb(192, 192, 192)');
    await expect(disabled).toHaveCSS('background-color', 'rgb(212, 212, 212)');
    await expect(editable).toHaveCSS('background-color', 'rgb(255, 255, 255)');
    await grid.evaluate((el) => el.style.setProperty('--aur-control-surface', '#c8d2dc'));
    for (const field of [editable, readonly, disabled]) {
        await expect(field).toHaveCSS('background-color', 'rgb(200, 210, 220)');
    }
    await grid.evaluate((el) => el.style.removeProperty('--aur-control-surface'));
    await expect(readonly).toHaveValue('fixed');
    await expect(disabled).toHaveValue('fixed');
    await activate(page, 'default');
    await expect(disabled).toHaveCSS('background-color', initial);
});
