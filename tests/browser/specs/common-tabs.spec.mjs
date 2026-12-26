import { test, expect } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import { solidContrast, solidPair } from '../surface-contrast-helpers.mjs';

const metrics = (locator, names, pseudo = null) =>
    locator.evaluate(
        (node, { names, pseudo }) => {
            const style = getComputedStyle(node, pseudo);
            return Object.fromEntries(names.map((name) => [name, style[name]]));
        },
        { names, pseudo },
    );

test('new native tab family inherits the official tab chrome without a form component selector', async ({
    page,
}, info) => {
    await page.goto('/default-theme/?scenario=common-tabs&facade');
    const directory = `/artifacts/testbed/common-tabs/${info.project.name}`;
    mkdirSync(directory, { recursive: true });
    const group = page.getByTestId('common-tabs');
    const ordinary = page.getByRole('tablist', { name: 'Ordinary tabs', exact: true });
    const future = page.getByRole('tablist', { name: 'Independent tabs', exact: true });
    const unowned = page.getByTestId('unowned-tabs').getByRole('tab');
    const tab = (list, name) => list.getByRole('tab', { name, exact: true });
    const panel = (id) => page.locator(`#${id}-panel-First`);
    const properties = [
        'minHeight',
        'paddingTop',
        'paddingLeft',
        'borderTopWidth',
        'borderBottomWidth',
        'borderBottomColor',
        'borderRadius',
        'fontFamily',
        'fontSize',
        'color',
        'backgroundColor',
        'boxShadow',
    ];
    const compare = async (id, state) => {
        await expect(async () => {
            for (const name of ['First', 'Second']) {
                expect(
                    await metrics(tab(future, name), properties),
                    `${id}: ${state} ${name}`,
                ).toEqual(await metrics(tab(ordinary, name), properties));
                const pseudo = ['transform', 'borderTopColor', 'backgroundColor', 'boxShadow'];
                expect(await metrics(tab(future, name), pseudo, '::before')).toEqual(
                    await metrics(tab(ordinary, name), pseudo, '::before'),
                );
            }
            expect(await metrics(future, ['columnGap', 'marginBottom'])).toEqual(
                await metrics(ordinary, ['columnGap', 'marginBottom']),
            );
            expect(await metrics(panel('future'), ['borderLeftWidth', 'boxShadow'])).toEqual(
                await metrics(panel('ordinary'), ['borderLeftWidth', 'boxShadow']),
            );
        }).toPass({ timeout: 5000 });
    };
    for (const id of ['default', 'alternative', 'cyberpunk', 'vintage', 'high-contrast']) {
        await page.getByRole('button', { name: id, exact: true }).click();
        await expect(page.locator('[data-theme]')).toHaveAttribute('data-theme', id);
        await page.mouse.move(0, 0);
        await expect(tab(ordinary, 'First')).toHaveAttribute('aria-selected', 'true');
        await expect(tab(future, 'First')).toHaveAttribute('aria-selected', 'true');
        await compare(id, 'ordinary');
        await group.screenshot({ path: `${directory}/${id}.png`, animations: 'disabled' });
        if (id === 'cyberpunk') {
            expect(await metrics(tab(future, 'First'), ['transform'], '::before')).not.toEqual({
                transform: 'none',
            });
            expect(await metrics(unowned, ['transform'], '::before')).toEqual({
                transform: 'none',
            });
        }
        if (id === 'vintage') {
            await expect(panel('future')).toHaveCSS('box-shadow', /inset/);
            await expect(unowned).toHaveCSS('box-shadow', 'none');
        }
        const overrides = {
            '--aur-action-gap': '9px',
            '--aur-control-min-height': '45px',
            '--aur-control-padding': '7px',
            '--aur-selected-text': '#f0f5fa',
        };
        await group.evaluate((node, values) => {
            for (const [name, value] of Object.entries(values)) node.style.setProperty(name, value);
        }, overrides);
        try {
            for (const list of [ordinary, future]) {
                await expect(list).toHaveCSS('column-gap', '9px');
                await expect(tab(list, 'First')).toHaveCSS('min-height', '45px');
                await expect(tab(list, 'First')).toHaveCSS('padding-top', '7px');
                await expect(tab(list, 'First')).toHaveCSS('color', 'rgb(240, 245, 250)');
            }
            await compare(id, 'overridden');
        } finally {
            await group.evaluate((node, keys) => {
                for (const name of keys) node.style.removeProperty(name);
            }, Object.keys(overrides));
        }
        await compare(id, 'restored');
        await tab(future, 'First').focus();
        await tab(future, 'First').press('ArrowRight');
        await expect(tab(future, 'Second')).toBeFocused();
        await expect(tab(future, 'Second')).toHaveAttribute('aria-selected', 'true');
        await expect(tab(ordinary, 'First')).toHaveAttribute('aria-selected', 'true');
        await expect(tab(future, 'Second')).toHaveCSS('outline-style', 'solid');
        await tab(future, 'Second').press('Home');
        await expect(tab(future, 'First')).toBeFocused();
        await page.emulateMedia({ forcedColors: 'active' });
        try {
            await expect(tab(future, 'First')).toHaveCSS('outline-style', 'solid');
            if (id === 'vintage') await expect(panel('future')).toHaveCSS('box-shadow', 'none');
        } finally {
            await page.emulateMedia({ forcedColors: 'none' });
        }
    }
});

test('painted classic tab panels pair foreground with their surface', async ({ page }, info) => {
    await page.goto('/default-theme/?scenario=common-tabs&facade');
    const directory = `/artifacts/testbed/surface-contrast-tabs/${info.project.name}`;
    mkdirSync(directory, { recursive: true });
    const group = page.getByTestId('common-tabs');
    const panels = ['ordinary', 'future'].map((id) => page.locator(`#${id}-panel-First`));
    await page.getByRole('button', { name: 'vintage', exact: true }).click();
    await expect(page.locator('[data-theme]')).toHaveAttribute('data-theme', 'vintage');
    try {
        await group.evaluate((node) => {
            node.style.backgroundColor = '#14283c';
            node.style.color = '#fff';
        });
        for (const panel of panels) {
            await expect(panel).toHaveCSS('color', 'rgb(22, 22, 22)');
            expect(solidContrast(await solidPair(panel))).toBeGreaterThanOrEqual(4.5);
        }
        await group.screenshot({ path: `${directory}/vintage.png`, animations: 'disabled' });
        await group.evaluate((node) => {
            node.style.setProperty('--aur-surface', '#14283c');
            node.style.setProperty('--aur-text', '#fff');
        });
        for (const panel of panels) {
            await expect(panel).toHaveCSS('color', 'rgb(255, 255, 255)');
            await expect(panel).toHaveCSS('background-color', 'rgb(20, 40, 60)');
            expect(solidContrast(await solidPair(panel))).toBeGreaterThanOrEqual(4.5);
        }
    } finally {
        await group.evaluate((node) => node.removeAttribute('style'));
    }
});
