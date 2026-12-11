import { test, expect } from '@playwright/test';

// Installed APF consumer, not a reconstruction of the theme in the test.
test('HAL NR/1 native controls retain token precedence and isolated bevel states', async ({
    page,
}) => {
    await page.goto('/default-theme/');
    const outside = page.locator('#package-default');
    const outsideStyle = () =>
        outside.evaluate((el) => {
            const style = getComputedStyle(el);
            return [style.backgroundColor, style.borderRadius, style.boxShadow];
        });
    const original = await outsideStyle();
    await page.locator('[data-package-theme="vintage"]').click();
    const scope = page.locator('aur-theme-shell.theme-vintage');
    const button = scope.getByRole('button', { name: 'Account action', exact: true });
    const field = scope.locator('#STRING');
    const checkbox = scope.locator('#BOOLEAN');
    await expect(button).toHaveCSS('border-radius', '0px');
    await expect(button).toHaveCSS('background-color', 'rgb(192, 192, 192)');
    const raised = await button.evaluate((el) => getComputedStyle(el).boxShadow);
    expect(raised).toContain('inset');
    expect(raised).not.toBe('none');
    await expect(field).toHaveCSS('box-shadow', /inset/);
    await scope.evaluate((el) => {
        el.style.setProperty('--aur-radius', '7px');
        el.style.setProperty('--aur-control-surface', 'rgb(220, 230, 240)');
        el.style.setProperty('--aur-hover-surface', 'rgb(210, 220, 230)');
        el.style.setProperty('--aur-active-surface', 'rgb(200, 210, 220)');
    });
    await expect(button).toHaveCSS('border-radius', '7px');
    await expect(field).toHaveCSS('border-radius', '7px');
    await expect(field).toHaveCSS('background-color', 'rgb(220, 230, 240)');
    await button.hover();
    await expect(button).toHaveCSS('background-color', 'rgb(210, 220, 230)');
    await page.mouse.down();
    try {
        await expect(button).toHaveCSS('background-color', 'rgb(200, 210, 220)');
        await expect(button).not.toHaveCSS('box-shadow', raised);
    } finally {
        await page.mouse.up();
    }
    await expect(button).toHaveCSS('box-shadow', raised);
    await button.evaluate((el) => (el.disabled = true));
    await expect(button).toBeDisabled();
    await expect(button).toHaveCSS('box-shadow', 'none');
    await expect(button).toHaveCSS('cursor', 'default');
    await scope.evaluate((el) => el.style.setProperty('--aur-disabled-opacity', '0.8'));
    await expect(button).toHaveCSS('opacity', '0.8');
    await button.evaluate((el) => (el.disabled = false));
    await checkbox.check();
    await expect(checkbox).toBeChecked();
    await expect(scope.locator('[data-field="BOOLEAN"] [data-testid="field-result"]')).toHaveText(
        'true',
    );
    await field.fill('HAL NR/1');
    await expect(scope.locator('[data-field="STRING"] [data-testid="field-result"]')).toHaveText(
        '"HAL NR/1"',
    );
    await page.getByRole('button', { name: 'Read-only fields', exact: true }).click();
    await expect(checkbox).toBeDisabled();
    await expect(field).toHaveJSProperty('readOnly', true);
    await page.getByRole('button', { name: 'Edit fields', exact: true }).click();
    await page.emulateMedia({ forcedColors: 'active' });
    await expect(button).toHaveCSS('box-shadow', 'none');
    await expect(field).toHaveCSS('box-shadow', 'none');
    await page.keyboard.press('Tab');
    await field.focus();
    await expect(field).toHaveCSS('outline-style', 'solid');
    await page.emulateMedia({ forcedColors: 'none' });
    expect(await outsideStyle()).toEqual(original);
    await scope.evaluate((el) => {
        for (const token of [
            '--aur-radius',
            '--aur-control-surface',
            '--aur-hover-surface',
            '--aur-active-surface',
            '--aur-disabled-opacity',
        ])
            el.style.removeProperty(token);
    });
    await page.locator('#package-default').click();
    await expect(page.locator('aur-theme-shell.theme-default #STRING')).not.toHaveCSS(
        'border-radius',
        '0px',
    );
    await expect(page.locator('aur-theme-shell.theme-default #STRING')).toHaveCSS(
        'box-shadow',
        'none',
    );
});
