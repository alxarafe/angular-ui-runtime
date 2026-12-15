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
