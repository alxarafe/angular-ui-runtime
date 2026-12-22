import { exactDecimal, localizedDecimal } from '../regional-editing-helpers.mjs';
import { test, expect } from '@playwright/test';

const nextRender = (page) =>
    page.evaluate(
        () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))),
    );
test('registry-installed facade consumers resolve original CSS and retain exact values, feedback and owned focus across optional/external themes', async ({
    page,
}) => {
    const errors = [];
    page.on('pageerror', (error) => errors.push(error.message));
    page.on('console', (message) => {
        if (['warning', 'error'].includes(message.type())) errors.push(message.text());
    });
    for (const [id, themes] of [
        ['A', []],
        ['M', []],
        ['ME', ['qa-css']],
        ['B', ['cyberpunk']],
        ['C', ['alternative', 'cyberpunk', 'vintage', 'high-contrast']],
        ['E', ['qa-css']],
        ['F', ['qa-override']],
    ]) {
        await page.goto(`/distribution/${id}/`);
        await expect(page.getByTestId('theme')).toHaveText('default');
        await expect(page.locator('.aur-default-shell')).toHaveCSS(
            'background-color',
            id === 'E' ? 'rgb(231, 232, 233)' : 'rgb(243, 246, 250)',
        );
        await expect(page.getByTestId('edits')).toHaveText('0');
        const value = page.getByRole('textbox', { name: 'Exact value', exact: true });
        if (id === 'A') {
            // This consumer declares only the facade, installed by name from the isolated registry.
            await expect(value).toHaveCSS('padding-top', '12px');
            await expect(value).toHaveCSS('border-radius', '9px');
        }
        await value.fill('9223372036854775807.000000001e- ñ');
        const edits = await page.getByTestId('edits').textContent();
        const owned = page.getByRole('textbox', { name: 'Owned draft', exact: true });
        await owned.fill('Unbound owned draft ñ');
        await owned.focus();
        await owned.evaluate((el) => {
            el.setSelectionRange(1, 4);
            window.distributionOwned = el;
        });
        for (const theme of [...themes, 'Default']) {
            await page
                .getByRole('button', { name: theme, exact: true })
                .evaluate((el) => el.click());
            await expect(page.getByTestId('theme')).toHaveText(
                theme === 'Default' ? 'default' : theme,
            );
            if (id === 'E')
                await expect(page.locator('.aur-default-shell')).toHaveCSS(
                    'background-color',
                    'rgb(231, 232, 233)',
                );
            await nextRender(page);
            await expect(value).toHaveValue('9223372036854775807.000000001e- ñ');
            await expect(page.getByTestId('edits')).toHaveText(edits);
            await expect(page.getByText('Consumer feedback', { exact: true })).toBeVisible();
            await expect(owned).toHaveValue('Unbound owned draft ñ');
            await expect(owned).toBeFocused();
            expect(
                await owned.evaluate(
                    (el) =>
                        el === window.distributionOwned &&
                        el.selectionStart === 1 &&
                        el.selectionEnd === 4,
                ),
            ).toBe(true);
            if (theme.startsWith('qa-'))
                await expect(page.locator('aur-form')).toHaveCSS('color', 'rgb(17, 34, 51)');
            if (theme === 'qa-override')
                await expect(page.locator('qa-external-renderer')).toHaveCount(1);
        }
        await page
            .getByRole('button', { name: 'Spanish', exact: true })
            .evaluate((el) => el.click());
        await expect(page.locator('legend')).toHaveText('Campos');
        await page
            .getByRole('button', { name: 'Spanish locale', exact: true })
            .evaluate((el) => el.click());
        // AUR explicitly groups exact decimals; Intl's locale-auto grouping differs for four digits.
        await expect(page.getByTestId('regional')).toHaveText('1.234,50');
        await expect(page.getByTestId('edits')).toHaveText(edits);
    }
    expect(errors).toEqual([]);
});

test('facade environment preserves authoritative document state, validation counters, DOM and caret under theme/language/locale changes', async ({
    page,
}) => {
    const errors = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await page.goto('/default-theme/?scenario=regional&i18n=1&facade=1');
    const input = page.locator('aur-detail-grid input').first();
    await input.focus();
    await input.evaluate((el) => el.setSelectionRange(1, 7));
    const state = await page.getByTestId('regional-state').textContent();
    const counters = await page.getByTestId('regional-counters').textContent();
    await expect(input).toHaveValue(exactDecimal);
    await page.evaluate(() => {
        const owner = document.querySelector('qa-i18n-controls').runtimeOwner;
        window.facadeRetained = {
            session: owner.session,
            state: owner.session.state,
            save: owner.session.save,
            nodes: [...document.querySelector('qa-testbed').querySelectorAll('*')],
            active: document.activeElement,
        };
    });
    for (const action of ['corporate', 'Spanish', 'es-ES', 'default']) {
        await page.locator('qa-i18n-controls').evaluate((el, action) => {
            const owner = el.runtimeOwner;
            if (action === 'Spanish') owner.i18n.setLanguage('es');
            else if (action === 'es-ES') owner.i18n.setLocale(action);
            else if (!owner.theme.activate(action)) throw new Error('Unknown test theme');
        }, action);
        await nextRender(page);
        await expect(input).toHaveValue(await localizedDecimal(page));
        await expect(input).toBeFocused();
        await expect(page.getByTestId('regional-state')).toHaveText(state);
        await expect(page.getByTestId('regional-counters')).toHaveText(counters);
        expect(
            await page.evaluate(() => {
                const old = window.facadeRetained,
                    owner = document.querySelector('qa-i18n-controls').runtimeOwner;
                const nodes = [...document.querySelector('qa-testbed').querySelectorAll('*')];
                return (
                    old.session === owner.session &&
                    old.state === owner.session.state &&
                    old.save === owner.session.save &&
                    old.active === document.activeElement &&
                    old.active.selectionStart === 1 &&
                    old.active.selectionEnd === 7 &&
                    nodes.length === old.nodes.length &&
                    nodes.every((node, i) => node === old.nodes[i])
                );
            }),
        ).toBe(true);
    }
    await expect(page.locator('aur-form legend').first()).toHaveText('Campos');
    expect(errors).toEqual([]);
});
