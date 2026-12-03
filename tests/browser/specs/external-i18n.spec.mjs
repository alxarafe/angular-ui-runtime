import { test, expect } from '@playwright/test';

test('external source, deferred French catalogs and overrides preserve pending APF state', async ({
    page,
}) => {
    await page.goto('/default-theme/?scenario=regional&i18n=1');
    const click = (name) =>
        page.getByRole('button', { name, exact: true }).evaluate((el) => el.click());
    await click('Start save');
    const state = await page.getByTestId('regional-state').textContent();
    const counters = await page.getByTestId('regional-counters').textContent();
    await page.locator('#draft').focus();
    await page.evaluate(() => {
        window.externalNodes = [...document.querySelectorAll('qa-testbed *')];
        window.externalFocus = document.activeElement;
    });
    let requests = 0;
    page.on('request', () => requests++);
    await click('External French');
    await expect(page.getByRole('button', { name: 'Save', exact: true })).toBeVisible();
    await click('Begin French load');
    await click('Reject French load');
    await expect(page.getByTestId('load-status')).toHaveText('failed');
    await click('Begin French load');
    await click('External Spanish');
    await expect(page.getByRole('button', { name: 'Guardar', exact: true })).toBeVisible();
    await expect(
        page
            .locator('aur-list-grid')
            .getByRole('button', { name: 'Página siguiente', exact: true }),
    ).toBeVisible();
    await expect(page.getByTestId('consumer-label')).toHaveText('Pedido Ada');
    await click('External English');
    await click('Resolve French load');
    await expect(page.getByTestId('load-status')).toHaveText('loaded');
    await expect(page.getByRole('button', { name: 'Save', exact: true })).toBeVisible();
    await click('External French');
    await click('fr-FR');
    await expect(page.getByRole('button', { name: 'Confirmer', exact: true })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Commandes', exact: true })).toBeVisible();
    await expect(page.getByTestId('consumer-plural')).toHaveText('2 commandes');
    await expect(page.getByTestId('extension-message')).toContainText('Prêt / 18');
    await expect(page.getByTestId('external-literal')).toHaveText('aur.i18n.greeting');
    await expect(page.getByTestId('external-semantic')).toHaveText('Commande aur.i18n.greeting');
    await expect(page.getByTestId('isolated-language')).toHaveText('es / en-GB');
    await click('Invalid French catalog');
    await expect(page.getByTestId('load-status')).toHaveText('invalid rejected');
    expect(
        await page.evaluate(() => {
            const owner = document.querySelector('qa-i18n-controls').runtimeOwner;
            return [
                owner.i18n.language(),
                owner.i18n.translate({ id: 'consumer.leaked' }),
                owner.i18n.translate({ id: 'aur.menu.more' }),
            ];
        }),
    ).toEqual(['fr', '[consumer.leaked]', 'More menus']);
    await expect(page.getByTestId('regional-state')).toHaveText(state);
    await expect(page.getByTestId('regional-counters')).toHaveText(counters);
    await expect(page.locator('aur-list-grid input[type=checkbox]').first()).toBeChecked();
    expect(
        await page.evaluate(
            () =>
                window.externalNodes.every(
                    (node, i) => node === document.querySelectorAll('qa-testbed *')[i],
                ) && document.activeElement === window.externalFocus,
        ),
    ).toBe(true);
    await expect(page.getByTestId('bridge-writes')).toHaveText('5');
    expect(requests).toBe(0);
});

test('French completion replaces already mounted English fallbacks without changing language or locale', async ({
    page,
}) => {
    await page.goto('/default-theme/?scenario=regional&i18n=1');
    const click = (name) =>
        page.getByRole('button', { name, exact: true }).evaluate((el) => el.click());
    await click('External French');
    await expect(page.getByTestId('extension-message')).toContainText('Ready /');
    await page.getByTestId('extension-message').evaluate((el) => (window.extensionNode = el));
    await click('Begin French load');
    await click('Resolve French load');
    await expect(page.getByTestId('extension-message')).toContainText('Prêt /');
    await expect(page.getByRole('button', { name: 'Confirmer', exact: true })).toBeVisible();
    expect(
        await page.getByTestId('extension-message').evaluate((el) => el === window.extensionNode),
    ).toBe(true);
    expect(
        await page.evaluate(() => {
            const i18n = document.querySelector('qa-i18n-controls').runtimeOwner.i18n;
            return [i18n.language(), i18n.locale()];
        }),
    ).toEqual(['fr', 'en-GB']);
    await expect(page.getByTestId('bridge-writes')).toHaveText('2');
    await page.evaluate(() => {
        document.querySelector('qa-i18n-controls').runtimeOwner.i18n.registerCatalog({
            id: 'consumer.runtime.fr',
            namespace: 'aur',
            language: 'fr',
            messages: { 'grid.next': 'Page suivante' },
        });
    });
    await expect(
        page.locator('aur-list-grid').getByRole('button', { name: 'Page suivante', exact: true }),
    ).toBeVisible();
    await expect(
        page.locator('aur-list-grid').getByRole('button', { name: 'Previous page', exact: true }),
    ).toBeVisible();
});
