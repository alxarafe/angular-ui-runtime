import { test, expect } from '@playwright/test';

const activate = (page, id) => page.getByRole('button', { name: id, exact: true }).click();

test('HAL NR/1 notebook tabs frame the retained panel and honor keyboard and theme changes', async ({
    page,
}) => {
    await page.goto('/default-theme/?scenario=form');
    await activate(page, 'Use ordered layout');
    const form = page.getByRole('form', { name: 'Composition example', exact: true });
    const tabs = form.getByRole('tablist');
    const general = tabs.getByRole('tab', { name: 'General', exact: true });
    const details = tabs.getByRole('tab', { name: 'Details', exact: true });
    const panel = form.getByRole('tabpanel');
    const initial = await panel.evaluate((el) => getComputedStyle(el).boxShadow);
    await activate(page, 'vintage');
    await expect(tabs).toHaveCSS('margin-block-end', '0px');
    await expect(general).toHaveAttribute('aria-selected', 'true');
    const raisedOffset = await page.evaluate(
        () => `${parseFloat(getComputedStyle(document.documentElement).fontSize) * 0.1875}px`,
    );
    await expect(details).toHaveCSS('margin-block-start', raisedOffset);
    await expect(panel).toHaveCSS('border-inline-start-style', 'solid');
    await expect(panel).toHaveCSS('box-shadow', /inset/);
    await tabs.evaluate((el) => el.style.setProperty('--aur-action-gap', '9px'));
    await expect(tabs).toHaveCSS('column-gap', '9px');
    await tabs.evaluate((el) => el.style.removeProperty('--aur-action-gap'));
    await general.focus();
    await general.press('ArrowRight');
    await expect(details).toBeFocused();
    await expect(details).toHaveAttribute('aria-selected', 'true');
    await expect(general).toHaveCSS('margin-block-start', raisedOffset);
    await expect(panel).toHaveCount(1);
    await page.emulateMedia({ forcedColors: 'active' });
    await expect(panel).toHaveCSS('box-shadow', 'none');
    await expect(details).toHaveCSS('box-shadow', 'none');
    await page.emulateMedia({ forcedColors: 'none' });
    await details.press('Home');
    await expect(general).toBeFocused();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
        true,
    );
    await activate(page, 'default');
    await expect(panel).toHaveCSS('box-shadow', initial);
});
