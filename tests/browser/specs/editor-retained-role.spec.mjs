import { test, expect } from '@playwright/test';

for (const provider of ['advanced', 'facade']) {
    test(`${provider}: parent frame and editor replacement retain non-value focus without neutral DOM markers`, async ({
        page,
    }) => {
        const errors = [];
        page.on('pageerror', (error) => errors.push(error.message));
        page.on('console', (message) => {
            if (message.type() === 'error') errors.push(message.text());
        });
        await page.goto(
            '/default-theme/?scenario=whole-theme-conformance&editor-retained-role=1' +
                (provider === 'facade' ? '&facade=1' : ''),
        );
        const scope = page.getByTestId('whole-editors');
        await expect(page.getByTestId('whole-components')).toHaveCount(0);
        await expect(page.getByTestId('whole-controls')).toHaveCount(0);
        const activate = (name) =>
            page.getByRole('button', { name, exact: true }).evaluate((button) => button.click());
        const state = page.getByTestId('editor-conformance-inputs');
        const events = page.getByTestId('editor-conformance-events');
        const pages = page.getByTestId('editor-conformance-pages');
        const read = async () =>
            Promise.all([state.textContent(), events.textContent(), pages.textContent()]);
        await expect(scope.locator('qa-external-form-frame')).toHaveCount(1);
        await scope.getByRole('button', { name: 'Optional raw', exact: true }).click();
        const draft = scope.locator('#external-optional-control-draft');
        await expect(draft).toHaveValue('not a boolean');
        const cases = [
            { external: draft, fallback: draft },
            {
                external: scope.locator('#external-field-DATE-date'),
                fallback: scope.locator('#external-field-DATE-date'),
            },
            {
                external: scope
                    .locator('qa-conformance-editor [data-editor-key="choice-selector"]')
                    .locator('button[data-page-role="next"]'),
                fallback: scope
                    .locator('aur-form-field[data-aur-field="choice-selector"]')
                    .locator('button[data-aur-editor-role="next"]'),
            },
        ];
        const before = await read();
        for (const { external, fallback } of cases) {
            await expect(external).toBeEnabled();
            // Deliberately independent markup; AUR must not require its neutral
            // representation's private native-node marker for logical focus.
            expect(await external.getAttribute('data-aur-editor-role')).toBeNull();
            await external.focus();
            await expect(external).toBeFocused();
            const original = await external.elementHandle();
            await activate('Default theme');
            await expect(scope.locator('qa-external-form-frame')).toHaveCount(0);
            await expect(scope.locator('qa-conformance-editor')).toHaveCount(0);
            await expect(fallback).toBeFocused();
            expect(await original.evaluate((node) => node.isConnected)).toBe(false);
            expect(await read()).toEqual(before);
            await activate('Whole external theme');
            await expect(scope.locator('qa-external-form-frame')).toHaveCount(1);
            await expect(external).toBeFocused();
            expect(await read()).toEqual(before);
        }
        // A theme change must not take focus from an independently focused control.
        const toolbar = scope.getByRole('button', { name: 'Optional raw', exact: true });
        await toolbar.focus();
        await activate('Default theme');
        await expect(toolbar).toBeFocused();
        expect(await read()).toEqual(before);
        expect(errors).toEqual([]);
    });
}
