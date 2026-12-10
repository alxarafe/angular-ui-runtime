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
