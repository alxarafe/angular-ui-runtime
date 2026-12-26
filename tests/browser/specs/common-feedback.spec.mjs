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

test('new native feedback inherits message and summary chrome without depending on order or host identity', async ({
    page,
}, info) => {
    await page.goto('/default-theme/?scenario=common-feedback&facade');
    const directory = `/artifacts/testbed/common-feedback/${info.project.name}`;
    mkdirSync(directory, { recursive: true });
    const group = page.getByTestId('common-feedback');
    const ordinary = page.getByTestId('ordinary-feedback');
    const future = page.getByTestId('future-feedback');
    const summary = (root) => root.locator('.aur-feedback-summary');
    const section = (root, kind) => root.locator(`[data-aur-feedback-kind="${kind}"]`);
    const message = (root, scope) => root.locator(`[data-aur-feedback-scope="${scope}"] > p`);
    const properties = [
        'color',
        'backgroundColor',
        'borderTopWidth',
        'borderTopColor',
        'borderTopStyle',
        'borderRadius',
        'paddingTop',
        'paddingLeft',
        'fontFamily',
        'fontSize',
        'boxShadow',
    ];
    const compare = async (id) => {
        await expect(async () => {
            expect(await metrics(summary(future), properties), `${id}: summary`).toEqual(
                await metrics(summary(ordinary), properties),
            );
            expect(await metrics(summary(future).locator('h2'), properties)).toEqual(
                await metrics(summary(ordinary).locator('h2'), properties),
            );
            for (const kind of ['errors', 'deferred']) {
                expect(await metrics(section(future, kind), properties), `${id}: ${kind}`).toEqual(
                    await metrics(section(ordinary, kind), properties),
                );
                const pseudo = ['maskImage', 'backgroundColor', 'content'];
                expect(
                    await metrics(section(future, kind).locator('h3'), pseudo, '::before'),
                ).toEqual(await metrics(section(ordinary, kind).locator('h3'), pseudo, '::before'));
            }
            for (const scope of ['list-loading', 'list-selection']) {
                expect(
                    await metrics(message(future, scope), properties),
                    `${id}: ${scope}`,
                ).toEqual(await metrics(message(ordinary, scope), properties));
                expect(await metrics(message(future, scope), ['maskImage'], '::before')).toEqual(
                    await metrics(message(ordinary, scope), ['maskImage'], '::before'),
                );
                // toHaveText normalizes whitespace; compare the actual DOM text.
                expect(await message(ordinary, scope).textContent()).toBe(
                    await message(future, scope).textContent(),
                );
            }
        }).toPass({ timeout: 5000 });
    };
    for (const id of ['default', 'alternative', 'cyberpunk', 'vintage', 'high-contrast']) {
        await page.getByRole('button', { name: id, exact: true }).click();
        await expect(page.locator('[data-theme]')).toHaveAttribute('data-theme', id);
        await page.mouse.move(0, 0);
        await expect(ordinary.getByRole('status')).toHaveCount(2);
        await expect(future.getByRole('status')).toHaveCount(2);
        await compare(id);
        await group.screenshot({ path: `${directory}/${id}.png`, animations: 'disabled' });
        if (id === 'vintage') {
            const loading = await metrics(
                message(future, 'list-loading'),
                ['maskImage'],
                '::before',
            );
            expect(loading.maskImage).toContain('data:image/svg+xml');
            expect(
                await metrics(message(future, 'list-selection'), ['maskImage'], '::before'),
            ).toEqual({ maskImage: 'none' });
            expect(
                await metrics(section(future, 'deferred').locator('h3'), ['maskImage'], '::before'),
            ).toEqual(loading);
            await expect(page.getByTestId('unowned-message')).toHaveCSS('box-shadow', 'none');
        }
        const overrides = {
            '--aur-error-color': '#a12345',
            '--aur-info-color': '#3456a1',
            '--aur-border': '#3975b9',
            '--aur-border-width': '3px',
            '--aur-space-3': '17px',
            '--aur-font-family': 'monospace',
        };
        await group.evaluate((node, values) => {
            for (const [name, value] of Object.entries(values)) node.style.setProperty(name, value);
        }, overrides);
        try {
            for (const root of [ordinary, future]) {
                await expect(summary(root)).toHaveCSS('border-top-color', 'rgb(57, 117, 185)');
                await expect(summary(root)).toHaveCSS('border-top-width', '3px');
                await expect(summary(root)).toHaveCSS('padding-top', '17px');
                await expect(summary(root)).toHaveCSS('font-family', 'monospace');
                await expect(section(root, 'errors')).toHaveCSS('color', 'rgb(161, 35, 69)');
                await expect(section(root, 'deferred')).toHaveCSS('color', 'rgb(52, 86, 161)');
            }
            await compare(id);
        } finally {
            await group.evaluate((node, keys) => {
                for (const name of keys) node.style.removeProperty(name);
            }, Object.keys(overrides));
        }
        await compare(id);
        await page.emulateMedia({ forcedColors: 'active' });
        try {
            if (id === 'vintage') {
                await expect(summary(future)).toHaveCSS('box-shadow', 'none');
                await expect(message(future, 'list-loading')).toHaveCSS('box-shadow', 'none');
                expect(
                    await metrics(message(future, 'list-loading'), ['maskImage'], '::before'),
                ).toEqual({ maskImage: 'none' });
            }
        } finally {
            await page.emulateMedia({ forcedColors: 'none' });
        }
    }
});

test('feedback surfaces respect semantic colors and do not inherit unrelated text on painted insets', async ({
    page,
}, info) => {
    await page.goto('/default-theme/?scenario=common-feedback&facade');
    const directory = `/artifacts/testbed/surface-contrast-feedback/${info.project.name}`;
    mkdirSync(directory, { recursive: true });
    const group = page.getByTestId('common-feedback');
    const roots = [page.getByTestId('ordinary-feedback'), page.getByTestId('future-feedback')];
    const inset = group.getByTestId('independent-inset');
    await group.evaluate((node) => {
        const element = document.createElement('p');
        element.className = 'aur-surface-inset';
        element.dataset.testid = 'independent-inset';
        element.textContent = 'Independent recessed content';
        node.append(element);
    });
    for (const id of ['default', 'alternative', 'cyberpunk', 'vintage', 'high-contrast']) {
        await page.getByRole('button', { name: id, exact: true }).click();
        await expect(page.locator('[data-theme]')).toHaveAttribute('data-theme', id);
        await page.mouse.move(0, 0);
        const summaries = roots.map((root) => root.locator('.aur-feedback-summary'));
        const errors = roots.map((root) => root.locator('[data-aur-feedback-kind="errors"]'));
        const deferred = roots.map((root) => root.locator('[data-aur-feedback-kind="deferred"]'));
        const states = roots.map((root) =>
            root.locator('[data-aur-feedback-scope="list-loading"] p'),
        );
        try {
            await group.evaluate((node) => {
                node.style.backgroundColor = '#fff';
                node.style.color = '#17251d';
            });
            const plainText = id === 'vintage' ? 'rgb(22, 22, 22)' : 'rgb(23, 37, 29)';
            for (const sample of [inset, ...summaries, ...states]) {
                await expect(sample).toHaveCSS('color', plainText);
            }
            for (const error of errors) {
                await expect(error).toHaveCSS(
                    'color',
                    id === 'vintage' ? 'rgb(128, 0, 0)' : plainText,
                );
            }
            for (const info of deferred) {
                await expect(info).toHaveCSS(
                    'color',
                    id === 'vintage' ? 'rgb(0, 0, 128)' : plainText,
                );
            }
            const samples = [inset, ...summaries, ...errors, ...deferred, ...states];
            for (const sample of samples) {
                expect(solidContrast(await solidPair(sample)), id).toBeGreaterThanOrEqual(4.5);
            }
            await group.screenshot({ path: `${directory}/${id}.png`, animations: 'disabled' });
            await group.evaluate((node) => {
                node.style.setProperty('--aur-surface', '#fff');
                node.style.setProperty('--aur-text', '#17251d');
                node.style.setProperty('--aur-error-color', '#702010');
                node.style.setProperty('--aur-info-color', '#173e70');
            });
            for (const error of errors) await expect(error).toHaveCSS('color', 'rgb(112, 32, 16)');
            for (const info of deferred) await expect(info).toHaveCSS('color', 'rgb(23, 62, 112)');
            for (const sample of samples) {
                expect(solidContrast(await solidPair(sample)), id).toBeGreaterThanOrEqual(4.5);
            }
        } finally {
            await group.evaluate((node) => node.removeAttribute('style'));
        }
    }
});
