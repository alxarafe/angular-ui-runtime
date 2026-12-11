import { test, expect } from '@playwright/test';

const activate = (page, id) => page.getByRole('button', { name: id, exact: true }).click();
const css = (locator, property) =>
    locator.evaluate((node, name) => getComputedStyle(node).getPropertyValue(name), property);

test('HAL NR/1 native query select preserves opaque values, padding tokens and theme fallback', async ({
    page,
}) => {
    await page.goto('/default-theme/?scenario=list-ports');
    const sort = page
        .locator('aur-list-grid')
        .first()
        .getByRole('combobox', { name: 'Primary sort', exact: true });
    const original = await css(sort, 'appearance');
    const originalImage = await css(sort, 'background-image');
    await activate(page, 'vintage');
    await expect(sort).toHaveJSProperty('tagName', 'SELECT');
    await expect(sort).toHaveCSS('appearance', 'none');
    await expect(sort).toHaveCSS('background-image', /data:image\/svg\+xml/);
    await sort.evaluate((node) => node.style.setProperty('--aur-control-padding', '7px 30px'));
    await expect(sort).toHaveCSS('padding-right', '30px');
    await sort.evaluate((node) => node.style.removeProperty('--aur-control-padding'));
    const ltrPosition = await css(sort, 'background-position-x');
    await sort.evaluate((node) => node.setAttribute('dir', 'rtl'));
    await expect(sort).not.toHaveCSS('background-position-x', ltrPosition);
    expect(
        await sort.evaluate(
            (node) =>
                parseFloat(getComputedStyle(node).paddingLeft) >
                parseFloat(getComputedStyle(node).paddingRight),
        ),
    ).toBe(true);
    await sort.evaluate((node) => node.removeAttribute('dir'));
    await sort.selectOption({ value: 'opaque /?#' });
    await expect
        .poll(
            async () =>
                JSON.parse(await page.getByTestId('list-state').textContent()).query.inputs.find(
                    (x) => x.id === 'sort',
                ).value,
        )
        .toBe('opaque /?#');
    await page.emulateMedia({ forcedColors: 'active' });
    await expect(sort).toHaveCSS('appearance', original);
    await page.emulateMedia({ forcedColors: 'none' });
    await activate(page, 'default');
    await expect(sort).toHaveCSS('appearance', original);
    await expect(sort).toHaveCSS('background-image', originalImage);
    await expect(sort).toHaveValue('opaque /?#');
});

test('HAL NR/1 scroll chrome leaves detail regions focusable and scrollable', async ({ page }) => {
    await page.goto('/default-theme/?scenario=grid');
    await activate(page, 'vintage');
    const region = page.getByRole('region', { name: 'First rows', exact: true });
    const score = region.getByRole('combobox', { name: 'Score — Row a', exact: true });
    await expect(score).toHaveCSS('appearance', 'none');
    await expect(region).toHaveCSS('overflow-x', 'auto');
    await region.focus();
    await expect(region).toBeFocused();
    if (
        await page.evaluate(
            () =>
                matchMedia('(pointer: fine)').matches &&
                CSS.supports('selector(::-webkit-scrollbar)'),
        )
    ) {
        expect(
            await region.evaluate(
                (node) => getComputedStyle(node, '::-webkit-scrollbar-thumb').borderRadius,
            ),
        ).toBe('0px');
        expect(
            await region.evaluate(
                (node) => getComputedStyle(node, '::-webkit-scrollbar-thumb').backgroundColor,
            ),
        ).toBe('rgb(192, 192, 192)');
    }
    const moved = await region.evaluate((node) => {
        if (node.scrollWidth <= node.clientWidth) return true;
        node.scrollLeft = node.scrollWidth;
        return node.scrollLeft > 0;
    });
    expect(moved).toBe(true);
    await page.emulateMedia({ forcedColors: 'active' });
    await expect(score).not.toHaveCSS('appearance', 'none');
    await expect(region).toHaveCSS('overflow-x', 'auto');
});

test('HAL NR/1 classic menu indicator does not replace native disclosure or its keyboard behavior', async ({
    page,
}) => {
    await page.goto('/default-theme/');
    await page.locator('[data-package-theme="vintage"]').click();
    const summary = page
        .locator('aur-vintage-navigation summary')
        .filter({ hasText: 'Operations' });
    await expect(summary).toHaveCSS('display', 'flex');
    await summary.focus();
    await summary.press('Enter');
    await expect(summary.locator('..')).toHaveJSProperty('open', true);
    await expect(
        page.getByRole('button', { name: 'Application action', exact: true }),
    ).toBeVisible();
    await summary.press('Escape');
    await expect(summary.locator('..')).toHaveJSProperty('open', false);
    await expect(summary).toBeFocused();
    await page.emulateMedia({ forcedColors: 'active' });
    await expect(summary).toHaveCSS('display', 'list-item');
});
