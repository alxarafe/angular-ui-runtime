import { test, expect } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import { solidContrast, solidPair } from '../surface-contrast-helpers.mjs';

test('neutral presence disclosure is compact, keyboard operable and emits only explicit actions', async ({
    page,
}) => {
    await page.goto('/default-theme/?scenario=editor-hosts');
    const disclosure = page.locator('details[data-aur-presence-options]');
    const summary = disclosure.locator('summary');
    const action = page.getByRole('button', { name: 'Set null Host exact', exact: true });
    const events = page.getByTestId('host-events');
    await expect(summary).toHaveAccessibleName('Host exact: Draft');
    await expect(disclosure).toHaveJSProperty('open', false);
    await expect(action).toHaveCount(0);
    await summary.focus();
    await page.keyboard.press('Enter');
    await expect(disclosure).toHaveJSProperty('open', true);
    await expect(action).toBeVisible();
    await expect(events).toHaveText('0');
    await action.focus();
    await page.keyboard.press('Enter');
    await expect(events).toHaveText('1');
    await expect(page.getByTestId('host-input')).toHaveText('{"kind":"value","value":null}');
    await expect(summary).toHaveAccessibleName('Host exact: Null');
    await summary.focus();
    await page.keyboard.press('Space');
    await expect(disclosure).toHaveJSProperty('open', false);
    await expect(action).toHaveCount(0);
    await expect(events).toHaveText('1');
    await expect(page.getByTestId('host-scalar')).toHaveText('0');
});

for (const theme of ['Default', 'Alternative', 'Cyberpunk', 'Vintage', 'High Contrast']) {
    test(`${theme}: form presence disclosure inherits control geometry and retains native behavior`, async ({
        page,
    }) => {
        await page.goto('/default-theme/?scenario=editor-hosts');
        await page
            .getByRole('button', {
                name: theme === 'Default' ? 'Restore host Default' : `Use host ${theme}`,
                exact: true,
            })
            .click();
        const disclosure = page.locator('details[data-aur-presence-options]');
        const summary = disclosure.locator('summary');
        await expect(summary).toBeVisible();
        const assertTarget = async (target) => {
            const box = await target.boundingBox();
            expect(box.width).toBeGreaterThanOrEqual(24);
            expect(box.height).toBeGreaterThanOrEqual(24);
        };
        await assertTarget(summary);
        await disclosure.evaluate((node) => {
            node.style.setProperty('--aur-control-min-height', '40px');
            node.style.setProperty('--aur-control-padding', '10px 8px');
        });
        await expect(summary).toHaveCSS('min-block-size', '40px');
        await expect(summary).toHaveCSS('padding-top', '10px');
        await expect(summary).toHaveCSS('padding-left', '8px');
        expect((await summary.boundingBox()).height).toBeGreaterThanOrEqual(40);
        await summary.focus();
        await page.keyboard.press('Enter');
        await expect(disclosure).toHaveJSProperty('open', true);
        const action = disclosure.getByRole('button', { name: 'Set null Host exact', exact: true });
        await assertTarget(action);
        await expect(page.getByTestId('host-events')).toHaveText('0');
        await summary.focus();
        await page.keyboard.press('Space');
        await expect(disclosure).toHaveJSProperty('open', false);
        await expect(summary).toBeFocused();
        await expect(page.getByTestId('host-events')).toHaveText('0');
        await disclosure.evaluate((node) => {
            node.style.setProperty('--aur-control-min-height', '12px');
            node.style.setProperty('--aur-control-padding', '0px');
        });
        await assertTarget(summary);
    });
}

test('transparent presence disclosures inherit the actual enclosing foreground', async ({
    page,
}, info) => {
    await page.goto('/default-theme/?scenario=editor-hosts');
    const directory = `/artifacts/testbed/surface-contrast-presence/${info.project.name}`;
    mkdirSync(directory, { recursive: true });
    const disclosure = page.locator('details[data-aur-presence-options]');
    const summary = disclosure.locator('summary');
    for (const theme of ['Default', 'Alternative', 'Cyberpunk', 'Vintage', 'High Contrast']) {
        await page
            .getByRole('button', {
                name: theme === 'Default' ? 'Restore host Default' : `Use host ${theme}`,
                exact: true,
            })
            .click();
        await page.mouse.move(0, 0);
        await expect(summary).toBeVisible();
        try {
            await disclosure.evaluate((node) => {
                node.style.backgroundColor = '#fff';
                node.style.color = '#17251d';
            });
            await expect(summary).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
            await expect(summary).toHaveCSS('color', 'rgb(23, 37, 29)');
            expect(solidContrast(await solidPair(summary)), theme).toBeGreaterThanOrEqual(4.5);
            await disclosure.screenshot({
                path: `${directory}/${theme.replaceAll(' ', '-').toLowerCase()}.png`,
                animations: 'disabled',
            });
            if (info.project.name === 'desktop') {
                await summary.hover();
                await expect(summary).not.toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
                await expect(async () => {
                    expect(solidContrast(await solidPair(summary)), theme).toBeGreaterThanOrEqual(
                        4.5,
                    );
                }).toPass({ timeout: 5000 });
                await page.mouse.move(0, 0);
            }
            await disclosure.evaluate((node) => {
                node.style.setProperty('--aur-control-text', '#123456');
            });
            await expect(summary).toHaveCSS('color', 'rgb(18, 52, 86)');
            await summary.focus();
            await page.keyboard.press('Enter');
            await expect(disclosure).toHaveJSProperty('open', true);
            await page.keyboard.press('Space');
            await expect(disclosure).toHaveJSProperty('open', false);
        } finally {
            await disclosure.evaluate((node) => node.removeAttribute('style'));
        }
    }
});
