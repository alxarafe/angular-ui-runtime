import { test, expect } from '@playwright/test';

const paletteNames = [
    'background',
    'surface',
    'text',
    'muted',
    'border',
    'accent',
    'on-accent',
    'link',
    'code',
    'focus',
];
const palette = (locator) =>
    locator.evaluate((node, names) => {
        const style = getComputedStyle(node);
        return {
            backgroundColor: style.backgroundColor,
            color: style.color,
            ...Object.fromEntries(
                names.map((name) => [name, style.getPropertyValue(`--theme-${name}`).trim()]),
            ),
        };
    }, paletteNames);

test('manual theme scope inherits the installed shell palette without a shell or remount', async ({
    page,
    context,
}) => {
    await page.goto('/default-theme/?scenario=password-field&facade');
    const shellPage = await context.newPage();
    try {
        await shellPage.goto('/default-theme/?scenario=tokens&facade=1&i18n=1');
        const host = page.locator('aur-theme-scope');
        const root = host.locator(':scope > .aur-theme-scope');
        const password = page.getByLabel('Password', { exact: true });
        const original = await password.elementHandle();
        await expect(page.locator('aur-theme-shell')).toHaveCount(0);
        for (const id of ['default', 'alternative', 'cyberpunk', 'vintage', 'high-contrast']) {
            await page.getByRole('button', { name: id, exact: true }).click();
            await expect(root).toHaveClass(new RegExp(`\\btheme-${id}\\b`));
            await shellPage
                .locator('qa-i18n-controls')
                .evaluate((el, id) => el.runtimeOwner.theme.activate(id), id);
            const shell = shellPage.locator(
                ['cyberpunk', 'vintage'].includes(id) ? `.aur-${id}-shell` : '.aur-default-shell',
            );
            await expect(shell).toBeVisible();
            await expect(shellPage.locator('aur-theme-shell').first()).toHaveClass(
                new RegExp(`\\btheme-${id}\\b`),
            );
            await expect(async () => {
                expect(await palette(root), id).toEqual(await palette(shell));
            }).toPass({ timeout: 5000 });
            expect(await password.evaluate((node, before) => node === before, original)).toBe(true);
            await host.evaluate((node) => {
                node.style.setProperty('--aur-background', '#243648');
                node.style.setProperty('--aur-text', '#eaf2ff');
            });
            await expect(root).toHaveCSS('background-color', 'rgb(36, 54, 72)');
            await expect(root).toHaveCSS('color', 'rgb(234, 242, 255)');
            await host.evaluate((node) => {
                node.style.removeProperty('--aur-background');
                node.style.removeProperty('--aur-text');
            });
        }
        await page.getByRole('button', { name: 'default', exact: true }).click();
        // Preserve the established two-level legacy fallback, including ancestor input.
        await host.evaluate((node) => {
            node.parentElement.style.setProperty('--theme-surface', '#c4d2e0');
            node.parentElement.style.setProperty('--theme-border', '#3975b9');
        });
        await expect(password).toHaveCSS('background-color', 'rgb(196, 210, 224)');
        await expect(password).toHaveCSS('border-top-color', 'rgb(57, 117, 185)');
        await host.evaluate((node) => node.style.setProperty('--aur-control-border', '#234567'));
        await expect(password).toHaveCSS('border-top-color', 'rgb(35, 69, 103)');
    } finally {
        await shellPage.close();
    }
});
