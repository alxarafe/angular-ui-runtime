import { test, expect } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import { solidContrast, solidPair } from '../surface-contrast-helpers.mjs';

const metrics = (locator, names) =>
    locator.evaluate((node, names) => {
        const style = getComputedStyle(node);
        return Object.fromEntries(names.map((name) => [name, style[name]]));
    }, names);

test('new native table shares grid chrome and inherited tokens without a concrete component selector', async ({
    page,
}, info) => {
    await page.goto('/default-theme/?scenario=common-grids&facade');
    const directory = `/artifacts/testbed/common-grids/${info.project.name}`;
    mkdirSync(directory, { recursive: true });
    const group = page.getByTestId('common-grids');
    const ordinary = page.getByRole('table', { name: 'Ordinary grid', exact: true });
    const future = page.getByRole('table', { name: 'Independent grid', exact: true });
    const unowned = page.getByTestId('unowned-table');
    const header = (table) => table.locator('thead th').first();
    const selected = (table) => table.locator('tbody tr[aria-selected="true"]');
    const names = [
        'backgroundColor',
        'backgroundImage',
        'borderBottomColor',
        'borderBottomWidth',
        'borderInlineEndStyle',
        'paddingTop',
        'paddingLeft',
        'boxShadow',
    ];
    const compare = async (id, state) => {
        await expect(async () => {
            expect(await metrics(header(future), names), `${id}: ${state} header`).toEqual(
                await metrics(header(ordinary), names),
            );
            expect(
                await metrics(selected(future), ['backgroundColor', 'color']),
                `${id}: ${state} row`,
            ).toEqual(await metrics(selected(ordinary), ['backgroundColor', 'color']));
        }).toPass({ timeout: 5000 });
    };
    for (const id of ['default', 'alternative', 'cyberpunk', 'vintage', 'high-contrast']) {
        await page.getByRole('button', { name: id, exact: true }).click();
        await expect(page.locator('[data-theme]')).toHaveAttribute('data-theme', id);
        await expect(ordinary).toBeVisible();
        await expect(future).toBeVisible();
        await expect(selected(ordinary)).toHaveCount(1);
        await compare(id, 'ordinary');
        if (id === 'cyberpunk') {
            for (const table of [ordinary, future]) {
                await expect(header(table)).toHaveCSS('background-color', 'rgb(18, 72, 96)');
                await expect(header(table)).toHaveCSS('background-image', 'none');
                await expect(selected(table)).toHaveCSS('background-color', 'rgb(18, 72, 96)');
            }
        }
        await group.screenshot({ path: `${directory}/${id}.png`, animations: 'disabled' });
        if (id === 'vintage') {
            await expect(header(ordinary)).toHaveCSS('box-shadow', /inset/);
            await expect(header(unowned)).toHaveCSS('box-shadow', 'none');
        }
        const overrides = {
            '--aur-surface-secondary': '#b1c2d3',
            '--aur-border': '#3975b9',
            '--aur-border-width': '3px',
            '--aur-cell-padding': '7px 11px',
            '--aur-grid-min-width': '800px',
            '--aur-selected-surface': '#14283c',
            '--aur-selected-text': '#f0f5fa',
        };
        await group.evaluate((node, values) => {
            for (const [name, value] of Object.entries(values)) node.style.setProperty(name, value);
        }, overrides);
        try {
            for (const table of [ordinary, future]) {
                await expect(header(table)).toHaveCSS('background-color', 'rgb(177, 194, 211)');
                await expect(header(table)).toHaveCSS('border-bottom-color', 'rgb(57, 117, 185)');
                await expect(header(table)).toHaveCSS('border-bottom-width', '3px');
                await expect(header(table)).toHaveCSS('padding-top', '7px');
                await expect(header(table)).toHaveCSS('padding-left', '11px');
                await expect(table).toHaveCSS('min-width', '800px');
                await expect(selected(table)).toHaveCSS('background-color', 'rgb(20, 40, 60)');
                await expect(selected(table)).toHaveCSS('color', 'rgb(240, 245, 250)');
            }
            await compare(id, 'overridden');
            for (const table of [ordinary, future]) {
                expect(
                    await table.evaluate((node) => {
                        const scroll = node.parentElement;
                        return scroll.scrollWidth > scroll.clientWidth || innerWidth >= 800;
                    }),
                ).toBe(true);
            }
        } finally {
            await group.evaluate((node, keys) => {
                for (const name of keys) node.style.removeProperty(name);
            }, Object.keys(overrides));
        }
        await compare(id, 'restored');
        await page.keyboard.press('Tab');
        const scroll = page.getByRole('region', { name: 'Independent grid', exact: true });
        await scroll.focus();
        await expect(scroll).toBeFocused();
        await expect(scroll).toHaveCSS('outline-style', 'solid');
        await page.emulateMedia({ forcedColors: 'active' });
        try {
            for (const table of [ordinary, future]) {
                await expect(header(table)).toHaveCSS('box-shadow', 'none');
            }
        } finally {
            await page.emulateMedia({ forcedColors: 'none' });
        }
    }
});

test('painted grid headers and selected rows retain their paired colors outside a form frame', async ({
    page,
}, info) => {
    await page.goto('/default-theme/?scenario=common-grids&facade');
    const directory = `/artifacts/testbed/surface-contrast-grid/${info.project.name}`;
    mkdirSync(directory, { recursive: true });
    const group = page.getByTestId('common-grids');
    const tables = ['Ordinary grid', 'Independent grid'].map((name) =>
        page.getByRole('table', { name, exact: true }),
    );
    for (const id of ['default', 'alternative', 'cyberpunk', 'vintage', 'high-contrast']) {
        await page.getByRole('button', { name: id, exact: true }).click();
        await expect(page.locator('[data-theme]')).toHaveAttribute('data-theme', id);
        await page.mouse.move(0, 0);
        const headers = tables.map((table) => table.locator('thead th').first());
        const selected = tables.map((table) => table.locator('tbody tr[aria-selected="true"]'));
        const samples = [...headers, ...selected];
        if (id === 'cyberpunk') {
            samples.push(...tables.map((table) => table.locator('tbody tr').nth(1)));
        }
        for (const sample of samples) await expect(sample).toBeVisible();
        const pairs = () => Promise.all(samples.map(solidPair));
        const baseline = await pairs();
        try {
            await group.evaluate((node) => {
                node.style.backgroundColor = '#fff';
                node.style.color = '#17251d';
            });
            expect(await pairs(), id).toEqual(baseline);
            for (const pair of await pairs()) {
                expect(solidContrast(pair), id).toBeGreaterThanOrEqual(4.5);
            }
            for (const table of tables) {
                const caption = table.locator('caption');
                await expect(caption).toBeVisible();
                expect(solidContrast(await solidPair(caption)), id).toBeGreaterThanOrEqual(4.5);
            }
            await group.screenshot({ path: `${directory}/${id}.png`, animations: 'disabled' });
            await group.evaluate((node) => {
                node.style.setProperty('--aur-text', '#231f20');
                node.style.setProperty('--aur-surface', '#f4e3d2');
                node.style.setProperty('--aur-surface-secondary', '#f4e3d2');
                node.style.setProperty('--aur-selected-text', '#fff');
                node.style.setProperty('--aur-selected-surface', '#14283c');
            });
            for (const header of headers) {
                await expect(header).toHaveCSS('color', 'rgb(35, 31, 32)');
                await expect(header).toHaveCSS('background-color', 'rgb(244, 227, 210)');
            }
            for (const row of selected) {
                await expect(row).toHaveCSS('color', 'rgb(255, 255, 255)');
                await expect(row).toHaveCSS('background-color', 'rgb(20, 40, 60)');
            }
            for (const pair of await pairs()) {
                expect(solidContrast(pair), id).toBeGreaterThanOrEqual(4.5);
            }
        } finally {
            await group.evaluate((node) => node.removeAttribute('style'));
        }
        expect(await pairs(), id).toEqual(baseline);
    }
});

test('native grid roles preserve intrinsic wrapping and explicit overrides', async ({ page }) => {
    await page.goto('/default-theme/?scenario=common-grids&facade');
    const group = page.getByTestId('common-grids');
    const tables = ['Ordinary grid', 'Independent grid'].map((name) =>
        page.getByRole('table', { name, exact: true }),
    );

    for (const id of ['default', 'alternative', 'cyberpunk', 'vintage', 'high-contrast']) {
        await page.getByRole('button', { name: id, exact: true }).click();
        await expect(page.locator('[data-theme]')).toHaveAttribute('data-theme', id);

        try {
            await group.evaluate((node) => {
                node.style.overflowWrap = 'anywhere';
            });

            for (const table of tables) {
                await expect(table).toBeVisible();
                for (const cell of await table.locator('th,td').all()) {
                    await expect(cell).toHaveCSS('overflow-wrap', 'break-word');
                }
            }

            const region = page.getByRole('region', { name: 'Independent grid', exact: true });
            expect(
                await region.evaluate((node) => node.scrollWidth - node.clientWidth),
            ).toBeLessThanOrEqual(1);

            await group.evaluate((node) => {
                node.style.setProperty('--aur-grid-overflow-wrap', 'anywhere');
            });

            for (const table of tables) {
                for (const cell of await table.locator('th,td').all()) {
                    await expect(cell).toHaveCSS('overflow-wrap', 'anywhere');
                }
            }
        } finally {
            await group.evaluate((node) => node.removeAttribute('style'));
        }
    }
});
