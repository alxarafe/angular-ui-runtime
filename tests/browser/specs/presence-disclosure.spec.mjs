import { test, expect } from '@playwright/test';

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
