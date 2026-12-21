import { test, expect } from '@playwright/test';
import { mkdirSync } from 'node:fs';

const waitForTransitions = (locator) =>
    locator.evaluate(async (node) => {
        await Promise.allSettled(
            node
                .getAnimations({ subtree: true })
                .filter((animation) => animation instanceof CSSTransition)
                .map((animation) => animation.finished),
        );
    });

const metrics = (locator) =>
    locator.evaluate((node) => {
        const style = getComputedStyle(node);
        return Object.fromEntries(
            [
                'backgroundColor',
                'color',
                'borderTopColor',
                'borderTopWidth',
                'borderRadius',
                'boxShadow',
                'fontFamily',
                'fontSize',
                'minHeight',
                'paddingTop',
                'paddingLeft',
                'opacity',
            ].map((name) => [name, style[name]]),
        );
    });

test('new native action inherits the ordinary action family through all installed themes', async ({
    page,
}, info) => {
    await page.goto('/default-theme/?scenario=common-actions&facade');
    const directory = `/artifacts/testbed/common-actions/${info.project.name}`;
    mkdirSync(directory, { recursive: true });
    const group = page.getByTestId('common-actions');
    const ordinary = group.getByRole('button', { name: 'Ordinary action', exact: true });
    const future = group.getByRole('button', { name: 'Future action', exact: true });
    const toggle = page.getByRole('button', { name: 'Toggle actions', exact: true });
    const compare = async (id, state) => {
        await expect(async () => {
            await waitForTransitions(group);
            expect(await metrics(future), `${id}: ${state} action family`).toEqual(
                await metrics(ordinary),
            );
        }).toPass({ timeout: 5000 });
    };
    let count = 0;
    for (const id of ['default', 'alternative', 'cyberpunk', 'vintage', 'high-contrast']) {
        await page.getByRole('button', { name: id, exact: true }).click();
        await expect(page.locator('[data-theme]')).toHaveAttribute('data-theme', id);
        await page.mouse.move(0, 0);
        await expect(ordinary).toBeEnabled();
        await expect(future).toBeEnabled();
        await compare(id, 'enabled');
        await group.screenshot({ path: `${directory}/${id}.png`, animations: 'disabled' });
        const overrides = {
            '--aur-control-border': '#3975b9',
            '--aur-border-width': '3px',
            '--aur-control-padding': '9px',
            '--aur-control-min-height': '52px',
            '--aur-font-size': '20px',
        };
        await group.evaluate((node, values) => {
            for (const [name, value] of Object.entries(values)) node.style.setProperty(name, value);
        }, overrides);
        try {
            for (const button of [ordinary, future]) {
                await expect(button).toHaveCSS('border-top-color', 'rgb(57, 117, 185)');
                await expect(button).toHaveCSS('border-top-width', '3px');
                await expect(button).toHaveCSS('padding-top', '9px');
                await expect(button).toHaveCSS('min-height', '52px');
                await expect(button).toHaveCSS('font-size', '20px');
            }
            await compare(id, 'overridden');
        } finally {
            await group.evaluate((node, names) => {
                for (const name of names) node.style.removeProperty(name);
            }, Object.keys(overrides));
        }
        await page.keyboard.press('Tab');
        const focused = async (button) => {
            await button.focus();
            await expect(button).toBeFocused();
            await waitForTransitions(group);
            return button.evaluate((node) => {
                const style = getComputedStyle(node);
                return [
                    style.outlineColor,
                    style.outlineWidth,
                    style.outlineOffset,
                    style.boxShadow,
                ];
            });
        };
        expect(await focused(future), `${id}: focus`).toEqual(await focused(ordinary));
        await ordinary.press('Space');
        await future.focus();
        await future.press('Space');
        count++;
        await expect(page.getByTestId('ordinary-count')).toHaveText(String(count));
        await expect(page.getByTestId('future-count')).toHaveText(String(count));
        await toggle.click();
        await page.mouse.move(0, 0);
        await expect(ordinary).toBeDisabled();
        await expect(future).toBeDisabled();
        // Native disabled activation is rejected; the public CSS role owns no event policy.
        for (const button of [ordinary, future]) await button.evaluate((node) => node.click());
        await expect(page.getByTestId('ordinary-count')).toHaveText(String(count));
        await expect(page.getByTestId('future-count')).toHaveText(String(count));
        await compare(id, 'disabled');
        await toggle.click();
    }
});

test('High Contrast: disabled action labels remain legible', async ({ page }) => {
    await page.goto('/default-theme/?scenario=common-actions&facade');
    await page.getByRole('button', { name: 'high-contrast', exact: true }).click();
    await expect(page.locator('[data-theme]')).toHaveAttribute('data-theme', 'high-contrast');
    const group = page.getByTestId('common-actions');
    const ordinary = group.getByRole('button', { name: 'Ordinary action', exact: true });
    const future = group.getByRole('button', { name: 'Future action', exact: true });
    const toggle = page.getByRole('button', { name: 'Toggle actions', exact: true });
    await toggle.click();
    await page.mouse.move(0, 0);
    await waitForTransitions(group);
    for (const button of [ordinary, future]) {
        await expect(button).toBeDisabled();
        const appearance = await metrics(button);
        const contrast = await button.evaluate((node) => {
            const style = getComputedStyle(node);
            const rgb = (value) =>
                value
                    .match(/[\d.]+/g)
                    .slice(0, 3)
                    .map(Number);
            const background = rgb(style.backgroundColor);
            const foreground = rgb(style.color);
            const opacity = Number(style.opacity);
            // The official High Contrast surface and action background are black.
            const blend = (channels) => channels.map((channel) => channel * opacity);
            const luminance = (channels) =>
                channels
                    .map((channel) => channel / 255)
                    .map((channel) =>
                        channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4,
                    )
                    .reduce(
                        (sum, channel, index) => sum + channel * [0.2126, 0.7152, 0.0722][index],
                        0,
                    );
            const levels = [luminance(blend(foreground)), luminance(blend(background))];
            return (Math.max(...levels) + 0.05) / (Math.min(...levels) + 0.05);
        });
        expect.soft(appearance.backgroundColor).toBe('rgb(0, 0, 0)');
        expect.soft(contrast, JSON.stringify(appearance)).toBeGreaterThanOrEqual(4.5);
        await button.evaluate((node) => node.click());
    }
    await expect(page.getByTestId('ordinary-count')).toHaveText('0');
    await expect(page.getByTestId('future-count')).toHaveText('0');
});
