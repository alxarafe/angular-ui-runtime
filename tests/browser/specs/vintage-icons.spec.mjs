import { test, expect } from '@playwright/test';
import { mkdirSync } from 'node:fs';

test('HAL NR/1 supplies 53 distinct original semantic glyphs through the installed APF', async ({
    page,
}, info) => {
    await page.goto('/icons/');
    const catalog = page.locator('.catalog');
    await expect(catalog.locator('aur-default-icon')).toHaveCount(53);
    const original = await catalog
        .locator('path')
        .evaluateAll((nodes) => nodes.map((node) => node.getAttribute('d')));
    await page.evaluate(() => window.iconQA.theme.activate('vintage'));
    const icons = catalog.locator('aur-vintage-icon svg');
    await expect(icons).toHaveCount(53);
    const paths = await icons
        .locator('path')
        .evaluateAll((nodes) => nodes.map((node) => node.getAttribute('d')));
    expect(paths.every(Boolean)).toBe(true);
    expect(new Set(paths).size).toBe(53);
    expect(paths.every((path, index) => path !== original[index])).toBe(true);
    await expect(icons.first()).toHaveAttribute('viewBox', '0 0 16 16');
    await expect(icons.first()).toHaveAttribute('shape-rendering', 'crispEdges');
    await expect(catalog.getByRole('img')).toHaveCount(0);
    await expect(page.locator('#meaningful')).toHaveAttribute('data-icon-status', 'ready');
    await expect(page.locator('#owner')).toHaveAccessibleName('Add row');
    await expect(
        page.getByRole('img', { name: 'acme.svg', exact: true }).locator('qa-svg-icon'),
    ).toHaveCount(1);
    await expect(page.locator('#island-a aur-default-icon')).toHaveCount(1);
    mkdirSync('/artifacts/icons', { recursive: true });
    await catalog.screenshot({ path: `/artifacts/icons/vintage-catalog-${info.project.name}.png` });
    await page.evaluate(() => window.iconQA.theme.activate('default'));
    await expect(catalog.locator('aur-default-icon')).toHaveCount(53);
    expect(
        await catalog
            .locator('path')
            .evaluateAll((nodes) => nodes.map((node) => node.getAttribute('d'))),
    ).toEqual(original);
});

test('HAL NR/1 window emblem is decorative, with no synthetic window controls', async ({
    page,
}) => {
    await page.goto('/default-theme/');
    await page.locator('[data-package-theme="vintage"]').click();
    const title = page.locator('.aur-vintage-title');
    await expect(title).toHaveText('HAL NR/1');
    await expect(title.locator('svg')).toHaveAttribute('aria-hidden', 'true');
    await expect(title.locator('svg')).toHaveAttribute('focusable', 'false');
    await expect(title.getByRole('button')).toHaveCount(0);
    await page.locator('#package-default').click();
    await expect(page.locator('.aur-vintage-emblem')).toHaveCount(0);
});
