import { test, expect } from '@playwright/test';
import { mkdirSync } from 'node:fs';

const metrics = (locator) =>
    locator.evaluate((node) => {
        const style = getComputedStyle(node);
        return Object.fromEntries(
            [
                'backgroundColor',
                'borderTopColor',
                'borderTopWidth',
                'borderTopStyle',
                'borderRadius',
                'boxShadow',
                'paddingTop',
                'paddingLeft',
            ].map((name) => [name, style[name]]),
        );
    });

test('unknown framed surface inherits the ordinary form appearance in every installed theme', async ({
    page,
}, info) => {
    await page.goto('/default-theme/?scenario=common-surfaces&facade');
    const directory = `/artifacts/testbed/common-surfaces/${info.project.name}`;
    mkdirSync(directory, { recursive: true });
    const group = page.getByTestId('common-surfaces');
    const ordinary = page.getByTestId('ordinary-frame').locator('.aur-surface-frame');
    const future = page.getByTestId('future-frame').locator('.aur-surface-frame');
    const compare = async (id, state) => {
        await expect(async () => {
            expect(await metrics(future), `${id}: ${state} surface family`).toEqual(
                await metrics(ordinary),
            );
        }).toPass({ timeout: 5000 });
    };
    for (const id of ['default', 'alternative', 'cyberpunk', 'vintage', 'high-contrast']) {
        await page.getByRole('button', { name: id, exact: true }).click();
        await expect(page.locator('[data-theme]')).toHaveAttribute('data-theme', id);
        await expect(ordinary).toBeVisible();
        await expect(future).toBeVisible();
        await compare(id, 'ordinary');
        await group.screenshot({ path: `${directory}/${id}.png`, animations: 'disabled' });
        const overrides = {
            '--aur-surface': '#b1c2d3',
            '--aur-border': '#3975b9',
            '--aur-border-width': '3px',
            '--aur-radius': '13px',
            '--aur-space-4': '17px',
            '--aur-surface-shadow': 'inset 0 0 0 2px #123456',
        };
        await group.evaluate((node, values) => {
            for (const [name, value] of Object.entries(values)) node.style.setProperty(name, value);
        }, overrides);
        try {
            for (const surface of [ordinary, future]) {
                await expect(surface).toHaveCSS('background-color', 'rgb(177, 194, 211)');
                await expect(surface).toHaveCSS('border-top-color', 'rgb(57, 117, 185)');
                await expect(surface).toHaveCSS('border-top-width', '3px');
                await expect(surface).toHaveCSS('border-radius', '13px');
                await expect(surface).toHaveCSS('padding-top', '17px');
                await expect(surface).toHaveCSS(
                    'box-shadow',
                    'rgb(18, 52, 86) 0px 0px 0px 2px inset',
                );
            }
            await compare(id, 'overridden');
        } finally {
            await group.evaluate((node, names) => {
                for (const name of names) node.style.removeProperty(name);
            }, Object.keys(overrides));
        }
        await compare(id, 'restored');
        await page.emulateMedia({ forcedColors: 'active' });
        try {
            for (const surface of [ordinary, future]) {
                await expect(surface).toHaveCSS('box-shadow', 'none');
            }
            await compare(id, 'forced colors');
        } finally {
            await page.emulateMedia({ forcedColors: 'none' });
        }
    }
});

// Compare the solid base colors, not shadows, gradients or antialiasing.
const solidContrast = (foreground, background) => {
    const luminance = (color) => {
        const channels = color.match(/^rgb\((\d+), (\d+), (\d+)\)$/);
        expect(channels, color).not.toBeNull();
        return channels
            .slice(1)
            .map((channel) => Number(channel) / 255)
            .map((value) => (value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4))
            .reduce((sum, value, index) => sum + value * [0.2126, 0.7152, 0.0722][index], 0);
    };
    const a = luminance(foreground);
    const b = luminance(background);
    return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
};

test('framed surfaces isolate their palette from unrelated consumer text', async ({
    page,
}, info) => {
    await page.goto('/default-theme/?scenario=common-surfaces&facade');
    const directory = `/artifacts/testbed/surface-contrast/${info.project.name}`;
    mkdirSync(directory, { recursive: true });
    const parent = page.getByTestId('contrast-parent');
    const consumerText = parent.getByTestId('consumer-text');
    const future = parent.locator('qa-future-surface .aur-surface-frame');
    const grid = parent.locator('aur-list-grid');
    const frame = grid.locator('.aur-surface-frame');
    const loading = grid.locator('[data-aur-feedback-scope="list-loading"] p');
    const cell = grid.getByRole('cell', { name: 'Alpha', exact: true });
    const samples = [future, future.locator('p'), frame, loading, cell];
    const colors = async () =>
        Promise.all(
            samples.map((sample) =>
                sample.evaluate((node) => {
                    const color = getComputedStyle(node).color;
                    for (let ancestor = node; ancestor; ancestor = ancestor.parentElement) {
                        const background = getComputedStyle(ancestor).backgroundColor;
                        if (/^rgb\(/.test(background)) return { color, background };
                    }
                    throw new Error('Expected an opaque base surface');
                }),
            ),
        );
    for (const id of ['default', 'alternative', 'cyberpunk', 'vintage', 'high-contrast']) {
        await page.getByRole('button', { name: id, exact: true }).click();
        await expect(page.locator('[data-theme]')).toHaveAttribute('data-theme', id);
        await expect(loading).toBeVisible();
        await expect(cell).toBeVisible();
        const baseline = await colors();
        try {
            // The literal consumer fallback from AAA-QA-OBS-003.
            await parent.evaluate((node) => {
                node.style.background = 'var(--aur-surface, #ffffff)';
                node.style.color = 'var(--aur-text, #17251d)';
            });
            await expect(consumerText).toHaveCSS('color', 'rgb(23, 37, 29)');
            expect(await colors(), `${id}: unrelated parent`).toEqual(baseline);
            for (const { color, background } of await colors()) {
                expect(solidContrast(color, background), id).toBeGreaterThanOrEqual(4.5);
            }
            await parent.screenshot({ path: `${directory}/${id}.png`, animations: 'disabled' });

            // The documented consumer palette fallback must also remain compatible.
            await parent.evaluate((node) => {
                node.style.background = 'var(--aur-surface, var(--theme-surface, #fff))';
                node.style.color = 'var(--aur-text, var(--theme-text, #172c46))';
            });
            expect(await colors(), `${id}: documented parent`).toEqual(baseline);

            // As in an external theme, explicit inherited public inputs win.
            await parent.evaluate((node) => {
                node.style.setProperty('--aur-surface', '#f4e3d2');
                node.style.setProperty('--aur-text', '#231f20');
            });
            for (const sample of samples) {
                await expect(sample).toHaveCSS('color', 'rgb(35, 31, 32)');
            }
            for (const surface of [future, frame]) {
                await expect(surface).toHaveCSS('background-color', 'rgb(244, 227, 210)');
            }
            // A local explicit override must still outrank the ancestor.
            await future.evaluate((node) => {
                node.style.setProperty('--aur-text', '#123456');
            });
            await expect(future.locator('p')).toHaveCSS('color', 'rgb(18, 52, 86)');
            await expect(frame).toHaveCSS('color', 'rgb(35, 31, 32)');
        } finally {
            await future.evaluate((node) => node.removeAttribute('style'));
            await parent.evaluate((node) => node.removeAttribute('style'));
        }
        expect(await colors(), `${id}: restored`).toEqual(baseline);
    }
});
