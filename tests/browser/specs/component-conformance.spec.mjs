import { test, expect } from '@playwright/test';

const button = (page, name) => page.getByRole('button', { name, exact: true });
const placed = (page) => page.getByRole('navigation', { name: 'Placed menu', exact: true });
const overflow = (page) => page.getByRole('navigation', { name: 'Overflow menu', exact: true });
const read = async (page, name) =>
    JSON.parse(await page.getByTestId(`component-${name}`).textContent());
const field = (page) => page.getByRole('textbox', { name: 'Exact amount', exact: true });
const toggle = (page) => button(page, 'More menus');
const switchWithoutFocus = (page, name) => button(page, name).evaluate((node) => node.click());
const edit = (input) => ({ id: 'amount', path: [{ kind: 'property', name: 'amount' }], input });

for (const provider of ['advanced', 'facade']) {
    const url = `/default-theme/?scenario=component-conformance${provider === 'facade' ? '&facade=1' : ''}`;
    test(`${provider}: external presence, menu and overflow compose with independent shell and editor`, async ({
        page,
    }) => {
        const errors = [];
        page.on('pageerror', (error) => errors.push(error.message));
        await page.goto(url);
        await expect(page.locator('qa-conformance-shell')).toHaveCount(1);
        await expect(page.locator('qa-conformance-panel')).toHaveCount(1);
        await expect(page.locator('qa-conformance-editor')).toHaveCount(1);
        await expect(page.locator('aur-editor-value-presentation')).toHaveCount(0);
        await expect(page.getByTestId('host-presence')).toHaveCount(1);
        await expect(page.getByTestId('external-menu')).toHaveCount(2);
        await expect(page.getByTestId('external-overflow')).toHaveCount(1);
        await expect(
            page
                .getByRole('complementary', { name: 'Conformance tools' })
                .locator('[data-aur-menu="placed"]'),
        ).toBeVisible();
        await expect(
            page.getByTestId('external-overflow').locator('[data-aur-menu="overflow"]'),
        ).toBeHidden();
        await expect(field(page)).toHaveValue('18446744073709551615');
        expect(await read(page, 'edits')).toEqual([]);
        const draft = '-00018446744073709551616';
        await field(page).evaluate((node, value) => {
            node.value = value;
            node.dispatchEvent(new Event('input', { bubbles: true }));
        }, draft);
        const expected = [edit({ kind: 'raw', text: draft })];
        await expect.poll(() => read(page, 'edits')).toEqual(expected);
        await placed(page).getByRole('button', { name: 'Placed group' }).click();
        await expect(placed(page).getByRole('button', { name: 'Blocked action' })).toBeDisabled();
        await placed(page).getByRole('button', { name: 'Placed action' }).click();
        const link = placed(page).getByRole('link', { name: 'Application link' });
        await expect(link).toHaveAttribute('aria-current', 'page');
        await link.click();
        // Angular may render the consumer's event log after the click resolves.
        await expect
            .poll(() => read(page, 'links'))
            .toEqual([{ menuId: 'placed', itemId: 'link' }]);
        expect(new URL(page.url()).hash).toBe('');
        await toggle(page).click();
        await overflow(page).getByRole('button', { name: 'Overflow action' }).click();
        await expect
            .poll(() => read(page, 'selections'))
            .toEqual([
                { menuId: 'placed', itemId: 'action' },
                { menuId: 'overflow', itemId: 'action' },
            ]);
        await page.keyboard.press('Escape');
        await expect(toggle(page)).toHaveAttribute('aria-expanded', 'false');
        await expect(toggle(page)).toBeFocused();
        await expect(field(page)).toHaveValue(draft);
        await expect.poll(() => read(page, 'edits')).toEqual(expected);
        await page
            .getByTestId('host-presence')
            .getByRole('button', { name: 'Set null Exact amount', exact: true })
            .click();
        expected.push(edit({ kind: 'value', value: null }));
        await expect.poll(() => read(page, 'edits')).toEqual(expected);
        await page
            .getByTestId('host-presence')
            .getByRole('button', { name: 'Unset Exact amount', exact: true })
            .click();
        expected.push(edit({ kind: 'absent' }));
        await expect.poll(() => read(page, 'edits')).toEqual(expected);
        await button(page, 'Toggle field read only').click();
        await expect(
            page
                .getByTestId('host-presence')
                .getByRole('button', { name: 'Set null Exact amount', exact: true }),
        ).toBeDisabled();
        await expect(page.getByTestId('component-scalar')).toHaveText('0');
        expect(errors).toEqual([]);
    });

    test(`${provider}: replacing only the three components preserves the editor and retires menu callbacks`, async ({
        page,
    }) => {
        await page.goto(url);
        const exact = field(page);
        await exact.focus();
        const original = await exact.elementHandle();
        await switchWithoutFocus(page, 'Fallback components');
        await expect(page.getByTestId('host-presence')).toHaveCount(0);
        await expect(page.getByTestId('external-menu')).toHaveCount(0);
        await expect(page.getByTestId('external-overflow')).toHaveCount(0);
        await expect(exact).toBeFocused();
        expect(await exact.evaluate((node, old) => node === old, original)).toBe(true);
        await switchWithoutFocus(page, 'External components');
        await expect(page.getByTestId('host-presence')).toHaveCount(1);
        await expect(exact).toBeFocused();
        expect(await exact.evaluate((node, old) => node === old, original)).toBe(true);
        await placed(page).getByRole('button', { name: 'Placed group' }).click();
        await placed(page).getByRole('button', { name: 'Capture external menu' }).click();
        await toggle(page).click();
        await button(page, 'Capture external overflow').click();
        const action = placed(page).getByRole('button', { name: 'Placed action' });
        await action.focus();
        await switchWithoutFocus(page, 'Fallback components');
        await expect(action).toBeFocused();
        await expect(page.getByTestId('external-menu')).toHaveCount(0);
        await expect(toggle(page)).toHaveAttribute('aria-expanded', 'true');
        await button(page, 'Replay menu').click();
        await expect(page.getByTestId('component-replay')).toHaveText('false');
        await button(page, 'Replay overflow').click();
        await expect(page.getByTestId('component-replay')).toHaveText('false');
        await expect(toggle(page)).toHaveAttribute('aria-expanded', 'true');
        await button(page, 'External components').click();
        await expect(page.getByTestId('external-menu')).toHaveCount(2);
        await button(page, 'Replay menu').click();
        await expect(page.getByTestId('component-replay')).toHaveText('false');
        await button(page, 'Replay overflow').click();
        await expect(page.getByTestId('component-replay')).toHaveText('false');
        expect(await read(page, 'selections')).toEqual([]);
        expect(await read(page, 'edits')).toEqual([]);
        await expect(exact).toHaveValue('18446744073709551615');
        expect(await exact.evaluate((node, old) => node === old, original)).toBe(true);
        await action.click();
        await expect
            .poll(() => read(page, 'selections'))
            .toEqual([{ menuId: 'placed', itemId: 'action' }]);
        await expect(page.getByTestId('component-scalar')).toHaveText('0');
    });
}
