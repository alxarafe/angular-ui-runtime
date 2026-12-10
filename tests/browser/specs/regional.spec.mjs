import { localizedDecimal } from '../regional-editing-helpers.mjs';
import { test, expect } from '@playwright/test';
const themes = ['default', 'alternative', 'cyberpunk', 'vintage', 'high-contrast'];
const locales = ['en-GB', 'es-ES', 'hi-IN', 'ar-EG'];
async function locale(page, tag) {
    await page.getByRole('button', { name: tag, exact: true }).evaluate((el) => el.click());
    await expect
        .poll(() =>
            page.evaluate(() =>
                document.querySelector('qa-i18n-controls').runtimeOwner.i18n.locale(),
            ),
        )
        .toBe(tag);
}
async function remember(page) {
    const state = await page.getByTestId('regional-state').textContent();
    const counters = await page.getByTestId('regional-counters').textContent();
    await page.evaluate(() => {
        const owner = document.querySelector('qa-i18n-controls').runtimeOwner;
        const root = document.querySelector('qa-testbed');
        window.regionalRetained = {
            owner,
            session: owner.session,
            root,
            nodes: [...root.querySelectorAll('*')],
            active: document.activeElement,
            start: document.activeElement.selectionStart,
            end: document.activeElement.selectionEnd,
            direction: document.activeElement.selectionDirection,
            list: JSON.stringify({ list: owner.list, paging: owner.paging }),
        };
    });
    return async () => {
        expect(
            await page.evaluate(() => {
                const old = window.regionalRetained;
                const owner = document.querySelector('qa-i18n-controls').runtimeOwner;
                const root = document.querySelector('qa-testbed');
                const nodes = [...root.querySelectorAll('*')];
                return (
                    owner === old.owner &&
                    owner.session === old.session &&
                    root === old.root &&
                    nodes.length === old.nodes.length &&
                    nodes.every((node, i) => node === old.nodes[i]) &&
                    document.activeElement === old.active &&
                    old.active.selectionStart === old.start &&
                    old.active.selectionEnd === old.end &&
                    old.active.selectionDirection === old.direction &&
                    JSON.stringify({ list: owner.list, paging: owner.paging }) === old.list
                );
            }),
        ).toBe(true);
        await expect(page.getByTestId('regional-state')).toHaveText(state);
        await expect(page.getByTestId('regional-counters')).toHaveText(counters);
    };
}
test('APF exact regional presentation retains document, validation, DOM, focus, selection and requests in five themes', async ({
    page,
}) => {
    const errors = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await page.goto('/default-theme/?scenario=regional&i18n=1');
    await expect(page.getByTestId('decimal')).toContainText(
        '9007199254740993.1234567890123456789000',
    );
    let requests = 0;
    page.on('request', () => requests++);
    for (const theme of themes) {
        await locale(page, 'en-GB');
        await page.getByRole('button', { name: theme, exact: true }).click();
        const input = page.locator('aur-detail-grid input').first();
        await expect(input).toHaveValue('9007199254740993.1234567890123456789000');
        await input.focus();
        await input.evaluate((el) => el.setSelectionRange(14, 19, 'backward'));
        const retained = await remember(page);
        const baseline = requests;
        for (const tag of locales) {
            await locale(page, tag);
            const expected = await page.evaluate(() => {
                const owner = document.querySelector('qa-i18n-controls').runtimeOwner;
                return owner.formatter.format(owner.exact, owner.decimal);
            });
            await expect(page.getByTestId('decimal')).toHaveText(expected);
            const text = await page.getByTestId('decimal').textContent();
            expect(text).toContain(
                tag === 'ar-EG' ? '١٢٣٤٥٦٧٨٩٠١٢٣٤٥٦٧٨٩٠٠٠' : '1234567890123456789000',
            );
            await expect(page.locator('aur-form [data-aur-regional]')).toHaveCount(1);
            const grouped = await page.evaluate(() => {
                const owner = document.querySelector('qa-i18n-controls').runtimeOwner;
                return owner.formatter.format(owner.exact, { kind: 'decimal' });
            });
            await expect(page.locator('aur-form [data-aur-regional]')).toHaveText(grouped);
            await expect(
                page.locator('aur-list-grid tbody tr').first().locator('td').first(),
            ).toHaveText(grouped);
            const custom = page.getByTestId('custom-grid').locator('[data-aur-regional]');
            await expect(custom).toHaveText([
                'Consumer null',
                'Consumer absent',
                'Consumer raw',
                '',
            ]);
            await expect(page.locator('aur-list-grid')).toContainText('Consumer representation');
            await expect(input).toHaveValue(await localizedDecimal(page));
            await expect(page.getByRole('textbox', { name: /Canonical draft/ })).toHaveValue(
                'Canonical ñ李🙂 draft',
            );
            await retained();
        }
        await locale(page, 'en-GB');
        await retained();
        expect(requests).toBe(baseline);
    }
    const original = await page.getByTestId('decimal').textContent();
    const retained = await remember(page);
    await page
        .getByRole('button', { name: 'Language Spanish', exact: true })
        .evaluate((el) => el.click());
    await expect(page.getByTestId('decimal')).toHaveText(original);
    await retained();
    await page
        .getByRole('button', { name: 'Start save', exact: true })
        .evaluate((el) => el.click());
    await expect
        .poll(
            async () =>
                JSON.parse(await page.getByTestId('regional-counters').textContent()).requests,
        )
        .toBe(1);
    await page.locator('#draft').focus();
    await page.locator('#draft').evaluate((el) => el.setSelectionRange(1, 4));
    const pending = await remember(page);
    for (const tag of locales) {
        await locale(page, tag);
        await pending();
    }
    await expect(page.locator('#draft')).toHaveValue('ñ李🙂 exact draft');
    expect(errors).toEqual([]);
});
