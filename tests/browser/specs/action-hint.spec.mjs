import { test, expect } from '@playwright/test';

test('action hints are localized, escape table clipping and keep the accessible row name', async ({
    page,
    isMobile,
}) => {
    await page.goto('/default-theme/?scenario=grid&i18n=1');
    const action = page.getByRole('button', { name: 'Remove Row b', exact: true });
    const hint = page.locator('[data-aur-action-hint]');
    await action.scrollIntoViewIfNeeded();
    if (!isMobile) {
        await action.hover();
        await expect(hint).toHaveText('Remove');
        await expect(hint).toBeVisible();
        expect(await hint.evaluate((element) => element.matches(':popover-open'))).toBe(true);
        await page.keyboard.press('Escape');
        await expect(hint).toHaveCount(0);
        await page.mouse.move(0, 0);
        await expect(action).toHaveAttribute('title', 'Remove');
        await action.dispatchEvent('mouseenter');
        await expect(hint).toHaveText('Remove');
        await expect(hint).toBeVisible();
        await action.dispatchEvent('mouseleave');
        await expect(hint).toHaveCount(0);
    }
    await page.keyboard.press('Tab');
    await action.focus();
    await expect(action).toBeFocused();
    await expect(hint).toHaveText('Remove');
    await page
        .getByRole('button', { name: 'QA Spanish', exact: true })
        .evaluate((node) => node.click());
    await expect(page.getByTestId('qa-language')).toHaveText('es');
    await expect(hint).toHaveText('Eliminar');
    await expect(page.getByRole('button', { name: 'Eliminar Row b', exact: true })).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(hint).toHaveCount(0);
});
