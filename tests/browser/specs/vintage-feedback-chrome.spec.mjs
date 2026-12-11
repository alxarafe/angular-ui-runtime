import { test, expect } from '@playwright/test';

test('HAL NR/1 standalone feedback uses classic typography and neutral button bevels', async ({
    page,
}) => {
    await page.goto('/default-theme/?scenario=feedback&i18n=1');
    const presentation = page.locator('aur-feedback-summary-presentation');
    const action = presentation.getByRole('button', { name: /Unknown field failure/ });
    const fontBefore = await presentation.evaluate((node) => getComputedStyle(node).fontFamily);
    const borderBefore = await action.evaluate((node) => getComputedStyle(node).borderTopColor);
    const activate = (id) =>
        page.getByRole('button', { name: id, exact: true }).evaluate((node) => node.click());

    await activate('vintage');
    await expect(presentation).toHaveCSS('font-family', /Tahoma/);
    await expect(action).toHaveCSS('font-family', /Tahoma/);
    await expect(action).toHaveCSS('border-top-color', 'rgb(72, 72, 72)');
    await expect(action).toHaveCSS('color', 'rgb(128, 0, 0)');
    await expect(action).toHaveCSS('box-shadow', /inset/);
    await presentation.evaluate((node) => {
        node.style.setProperty('--aur-font-family', 'monospace');
        node.style.setProperty('--aur-control-border', 'rgb(31, 63, 95)');
    });
    await expect(action).toHaveCSS('font-family', 'monospace');
    await expect(action).toHaveCSS('border-top-color', 'rgb(31, 63, 95)');
    await presentation.evaluate((node) => {
        node.style.removeProperty('--aur-font-family');
        node.style.removeProperty('--aur-control-border');
    });
    await page.emulateMedia({ forcedColors: 'active' });
    await expect(action).toHaveCSS('box-shadow', 'none');
    await page.emulateMedia({ forcedColors: 'none' });
    await activate('default');
    await expect(presentation).toHaveCSS('font-family', fontBefore);
    await expect(action).toHaveCSS('border-top-color', borderBefore);
});
