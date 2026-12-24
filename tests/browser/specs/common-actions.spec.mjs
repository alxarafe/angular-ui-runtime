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

// Scoped to the official opaque black High Contrast action surface.
const disabledContrast = (button) =>
    button.evaluate((node) => {
        const style = getComputedStyle(node);
        let opacity = 1;
        for (let parent = node; parent; parent = parent.parentElement)
            opacity *= Number(getComputedStyle(parent).opacity);
        const [red, green, blue, alpha = 1] = style.color.match(/[\d.]+/g).map(Number);
        const luminance = [red, green, blue]
            .map((channel) => (channel * alpha * opacity) / 255)
            .map((value) => (value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4))
            .reduce((sum, value, index) => sum + value * [0.2126, 0.7152, 0.0722][index], 0);
        return {
            color: style.color,
            background: style.backgroundColor,
            colorScheme: style.colorScheme,
            opacity,
            alpha,
            contrast: (luminance + 0.05) / 0.05,
        };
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
        await expect(button).toHaveCSS('border-top-style', 'dashed');
        await expect(button).toHaveCSS('opacity', '1');
        const appearance = await disabledContrast(button);
        console.log(JSON.stringify(appearance));
        expect.soft(appearance.background).toBe('rgb(0, 0, 0)');
        expect.soft(appearance.contrast, JSON.stringify(appearance)).toBeGreaterThanOrEqual(4.5);
        await button.evaluate((node) => node.click());
    }
    await expect(page.getByTestId('ordinary-count')).toHaveText('0');
    await expect(page.getByTestId('future-count')).toHaveText('0');
});

for (const scheme of ['light', 'dark']) {
    test(`High Contrast: disabled list actions remain legible (${scheme})`, async ({ page }) => {
        await page.emulateMedia({ colorScheme: scheme });
        await page.goto('/default-theme/?scenario=common-actions&facade');
        await page.getByRole('button', { name: 'high-contrast', exact: true }).click();
        await expect(page.locator('[data-theme]')).toHaveAttribute('data-theme', 'high-contrast');
        const group = page.getByTestId('list-actions');
        await expect(group.getByRole('button', { name: 'New record', exact: true })).toBeEnabled();
        await waitForTransitions(group);
        for (const name of ['Clear selection', 'Calculate selection']) {
            const button = group.getByRole('button', { name, exact: true });
            await expect(button).toBeDisabled();
            await expect(button).toHaveCSS('border-top-style', 'dashed');
            await expect(button).toHaveCSS('opacity', '1');
            const appearance = await disabledContrast(button);
            console.log(name, JSON.stringify(appearance));
            expect.soft(appearance.background).toBe('rgb(0, 0, 0)');
            expect
                .soft(appearance.contrast, JSON.stringify(appearance))
                .toBeGreaterThanOrEqual(4.5);
            await button.evaluate((node) => node.click());
        }
        await expect(page.getByTestId('list-count')).toHaveText('0');
    });
}

test('High Contrast: disabled action presentation respects forced colors', async ({ page }) => {
    await page.emulateMedia({ forcedColors: 'active' });
    await page.goto('/default-theme/?scenario=common-actions&facade');
    await page.getByRole('button', { name: 'high-contrast', exact: true }).click();
    await expect(page.locator('[data-theme]')).toHaveAttribute('data-theme', 'high-contrast');
    const group = page.getByTestId('common-actions');
    const ordinary = group.getByRole('button', { name: 'Ordinary action', exact: true });
    const future = group.getByRole('button', { name: 'Future action', exact: true });
    await page.getByRole('button', { name: 'Toggle actions', exact: true }).click();
    await waitForTransitions(group);
    const grayText = await group.evaluate((node) => {
        const probe = document.createElement('span');
        probe.style.color = 'GrayText';
        probe.style.forcedColorAdjust = 'none';
        node.append(probe);
        const color = getComputedStyle(probe).color;
        probe.remove();
        return color;
    });
    for (const button of [ordinary, future]) {
        await expect(button).toBeDisabled();
        await expect(button).toHaveCSS('color', grayText);
        await expect(button).toHaveCSS('border-top-color', grayText);
        await expect(button).toHaveCSS('border-top-style', 'dashed');
        await expect(button).toHaveCSS('opacity', '1');
        await button.evaluate((node) => node.click());
    }
    await expect(page.getByTestId('ordinary-count')).toHaveText('0');
    await expect(page.getByTestId('future-count')).toHaveText('0');
});

test('High Contrast: aria-disabled action inherits disabled presentation', async ({ page }) => {
    await page.goto('/default-theme/?scenario=common-actions&facade');
    await page.getByRole('button', { name: 'high-contrast', exact: true }).click();
    await expect(page.locator('[data-theme]')).toHaveAttribute('data-theme', 'high-contrast');
    const group = page.getByTestId('common-actions');
    const future = group.getByRole('button', { name: 'Future action', exact: true });
    await future.evaluate((node) => node.setAttribute('aria-disabled', 'true'));
    await page.mouse.move(0, 0);
    await waitForTransitions(group);
    await expect(future).toBeDisabled();
    await expect(future).toHaveCSS('border-top-style', 'dashed');
    await expect(future).toHaveCSS('opacity', '1');
    const appearance = await disabledContrast(future);
    expect(appearance.background).toBe('rgb(0, 0, 0)');
    expect(appearance.contrast).toBeGreaterThanOrEqual(4.5);
    // ARIA describes state; the consuming component owns activation policy.
});

test('High Contrast: disabled fields inherit state tokens without dimming groups', async ({
    page,
}) => {
    await page.goto('/default-theme/?scenario=common-actions&facade');
    await page.getByRole('button', { name: 'high-contrast', exact: true }).click();
    await expect(page.locator('[data-theme]')).toHaveAttribute('data-theme', 'high-contrast');
    const fields = page.getByTestId('disabled-fields');
    const group = page.getByTestId('disabled-group');
    const input = fields.getByLabel('Disabled input');
    const select = fields.getByLabel('Disabled select');
    const checkbox = fields.getByLabel('Disabled checkbox');
    const readonly = fields.getByLabel('Readonly input');
    await expect(group).toHaveCSS('opacity', '1');
    await expect(group.getByText('Informational text')).toHaveCSS('opacity', '1');
    for (const control of [input, select, checkbox]) {
        await expect(control).toBeDisabled();
        await expect(control).toHaveCSS('opacity', '1');
        await expect(control).toHaveCSS('color', 'rgb(208, 208, 208)');
    }
    await expect(input).toHaveValue('Retained value');
    await expect(checkbox).toBeChecked();
    await expect(readonly).toBeEnabled();
    await expect(readonly).toHaveAttribute('readonly', '');
    await expect(readonly).not.toHaveCSS('color', 'rgb(208, 208, 208)');
    await fields.evaluate((node) => {
        node.style.setProperty('--aur-disabled-text', '#abcdef');
        node.style.setProperty('--aur-disabled-opacity', '0.9');
    });
    await expect(input).toHaveCSS('color', 'rgb(171, 205, 239)');
    await expect(input).toHaveCSS('opacity', '0.9');
    await fields.evaluate((node) => {
        node.style.removeProperty('--aur-disabled-text');
        node.style.removeProperty('--aur-disabled-opacity');
        node.classList.add('theme-alternative');
    });
    await expect(input).not.toHaveCSS('color', 'rgb(208, 208, 208)');
    await expect(input).not.toHaveCSS('border-top-style', 'dashed');
});
