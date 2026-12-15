import { test, expect } from '@playwright/test';
import { mkdirSync } from 'node:fs';

const synthetic = '  synthetic-credential-123  ';

// Compare settled styles without disabling the theme's real motion or using fixed sleeps.
const waitForTransitions = (locator) =>
    locator.evaluate(async (node) => {
        await Promise.allSettled(
            node
                .getAnimations({ subtree: true })
                .filter((animation) => animation instanceof CSSTransition)
                .map((animation) => animation.finished),
        );
    });

const passwordSelector = (theme) => {
    if (theme === 'password-external') return 'qa-password-probe';
    return 'aur-default-password';
};

test('installed password field masks, retains and consumes only at the explicit boundary', async ({
    page,
}) => {
    const errors = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await page.goto('/default-theme/?scenario=password-field&facade');
    const password = page.getByLabel('Password', { exact: true });
    const result = page.getByTestId('password-result');
    const button = (name) => page.getByRole('button', { name, exact: true });
    await expect(password).toHaveAttribute('type', 'password');
    await expect(password).toHaveAttribute('autocomplete', 'current-password');
    await expect(password).toHaveAttribute('aria-describedby', 'password-help');
    await expect(password).toHaveJSProperty('required', true);
    await expect(password).toHaveValue('');
    await button('Focus password').click();
    await expect(password).toBeFocused();
    await password.fill(synthetic);
    await expect(result).toHaveText('none');
    expect(await password.getAttribute('value')).toBeNull();
    expect(await password.getAttribute('name')).toBeNull();
    expect(
        await page.locator('form').evaluate((form) => [...new FormData(form).entries()]),
    ).toEqual([]);
    const original = await password.elementHandle();
    const originalPresentation = await page.locator(passwordSelector('default')).elementHandle();
    for (const theme of [
        'alternative',
        'high-contrast',
        'cyberpunk',
        'vintage',
        'password-external',
        'css-only',
        'default',
    ]) {
        // Programmatic activation must not remove focus or recreate the secret surface.
        await button(theme).evaluate((element) => element.click());
        await expect(page.locator('[data-theme]')).toHaveAttribute('data-theme', theme);
        const selector = passwordSelector(theme);
        if (['alternative', 'high-contrast', 'cyberpunk', 'vintage'].includes(theme)) {
            expect(
                await page
                    .locator(selector)
                    .evaluate((node, before) => node === before, originalPresentation),
            ).toBe(true);
        }
        await expect(page.locator(selector).getByLabel('Password', { exact: true })).toHaveCount(1);
        if (theme === 'password-external')
            await expect(page.locator(selector)).toHaveAttribute(
                'data-context-keys',
                'autocomplete,describedBy,disabled,inputId,invalid,label,required',
            );
        await expect(password).toHaveValue(synthetic);
        await expect(password).toBeFocused();
        expect(await password.evaluate((node, before) => node === before, original)).toBe(true);
    }
    await button('Spanish').evaluate((element) => element.click());
    await button('US locale').evaluate((element) => element.click());
    const translated = page.getByLabel('Contraseña', { exact: true });
    await expect(translated).toHaveValue(synthetic);
    await expect(translated).toBeFocused();
    await translated.press('Enter');
    await expect(result).toHaveText('exact');
    await expect(translated).toHaveValue('');
    await button('Consume').click();
    await expect(result).toHaveText('empty');
    await button('Submit').click();
    await expect(result).toHaveText('empty');
    await expect(translated).toBeFocused();
    await translated.fill(synthetic);
    await button('Toggle disabled').click();
    await expect(translated).toBeDisabled();
    await button('Consume').click();
    await expect(result).toHaveText('unavailable');
    await button('Clear').click();
    await expect(translated).toHaveValue('');
    await button('Toggle disabled').click();
    await button('Toggle invalid').click();
    await expect(translated).toHaveAttribute('aria-invalid', 'true');
    await translated.fill(synthetic);
    await button('Toggle mounted').click();
    await expect(translated).toHaveCount(0);
    await button('Toggle mounted').click();
    await expect(translated).toHaveValue('');
    expect(errors).toEqual([]);
});

test('five official themes resolve an accessible empty password presentation', async ({
    page,
}, info) => {
    await page.goto('/default-theme/?scenario=password-field&facade');
    const directory = `/artifacts/testbed/password-field/${info.project.name}`;
    mkdirSync(directory, { recursive: true });
    for (const id of ['default', 'alternative', 'cyberpunk', 'vintage', 'high-contrast']) {
        await page.getByRole('button', { name: id, exact: true }).click();
        await expect(page.locator('[data-theme]')).toHaveAttribute('data-theme', id);
        const field = page.locator(passwordSelector(id));
        const control = field.getByLabel('Password', { exact: true });
        await expect(control).toBeVisible();
        await expect(control).toHaveValue('');
        await expect(control).toHaveAttribute('type', 'password');
        await expect(control).toHaveJSProperty('required', true);
        expect(await control.evaluate((node) => node.labels?.length)).toBe(1);
        const comparison = page.getByTestId('manual-password-comparison');
        await expect(
            comparison.getByRole('textbox', { name: 'Reference text', exact: true }),
        ).toBeVisible();
        // Evaluate the actual label and its nearest opaque background; a themed
        // foreground on an unpainted white page must not pass visual acceptance.
        const reference = comparison.getByRole('textbox', { name: 'Reference text', exact: true });
        const future = page.getByRole('textbox', { name: 'Future field', exact: true });
        await waitForTransitions(comparison);
        // Presentation-family equality is intentional for these themes. An unknown
        // component opts in through roles only, not a catalog or theme-specific selector.
        const metrics = (locator) =>
            locator.evaluate((node) => {
                const properties = [
                    'backgroundColor',
                    'color',
                    'borderTopColor',
                    'borderTopWidth',
                    'borderRadius',
                    'boxShadow',
                    'fontFamily',
                    'fontSize',
                    'paddingTop',
                    'paddingLeft',
                ];
                const read = (element, names) =>
                    Object.fromEntries(
                        names.map((name) => [name, getComputedStyle(element)[name]]),
                    );
                return {
                    control: read(node, properties),
                    label: read(node.labels[0], [
                        'color',
                        'fontFamily',
                        'fontSize',
                        'fontWeight',
                        'marginBottom',
                    ]),
                    width: node.getBoundingClientRect().width,
                    height: node.getBoundingClientRect().height,
                };
            });
        const expected = await metrics(reference);
        expect(await metrics(control), `${id}: password inherits the input family`).toEqual(
            expected,
        );
        expect(await metrics(future), `${id}: unknown field inherits the input family`).toEqual(
            expected,
        );
        const contrast = await field.locator('label').evaluate((label) => {
            const rgba = (value) => {
                const parts = value.match(/[\d.]+/g)?.map(Number);
                if (!parts || parts.length < 3 || parts.length > 4) {
                    throw new Error(`Unexpected computed color: ${value}`);
                }
                return parts;
            };
            const luminance = (parts) => {
                const linear = parts.slice(0, 3).map((part) => {
                    const channel = part / 255;
                    return channel <= 0.04045
                        ? channel / 12.92
                        : ((channel + 0.055) / 1.055) ** 2.4;
                });
                return linear[0] * 0.2126 + linear[1] * 0.7152 + linear[2] * 0.0722;
            };
            const foreground = rgba(getComputedStyle(label).color);
            let background = [255, 255, 255];
            for (let node = label; node; node = node.parentElement) {
                const color = rgba(getComputedStyle(node).backgroundColor);
                if (color.length === 3 || color[3] === 1) {
                    background = color;
                    break;
                }
                if (color[3] !== 0) {
                    throw new Error('Unexpected translucent background in solid-color fixture');
                }
            }
            const a = luminance(foreground);
            const b = luminance(background);
            return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
        });
        expect(contrast, `${id}: password label contrast`).toBeGreaterThanOrEqual(4.5);
        await comparison.screenshot({ path: `${directory}/${id}.png`, animations: 'disabled' });
        // A single ancestor token must reach every member of the input family.
        const borderScope = page.locator('form');
        await borderScope.evaluate((form) => {
            form.style.setProperty('--aur-control-border', '#3975b9');
        });
        try {
            for (const input of [reference, control, future]) {
                await expect(input, `${id}: inherited control border`).toHaveCSS(
                    'border-top-color',
                    'rgb(57, 117, 185)',
                );
            }
        } finally {
            await borderScope.evaluate((form) => {
                form.style.removeProperty('--aur-control-border');
            });
        }
        if (id === 'default' || id === 'alternative') {
            // A single inherited geometry override reaches the ordinary, secret and
            // independently authored fields without a field-type-specific rule.
            await borderScope.evaluate((form) => {
                form.style.setProperty('--aur-control-min-height', '59px');
            });
            try {
                for (const input of [reference, control, future]) {
                    expect((await metrics(input)).height).toBe(59);
                }
            } finally {
                await borderScope.evaluate((form) => {
                    form.style.removeProperty('--aur-control-min-height');
                });
            }
        }
        // Focus with the keyboard modality, not a hover or click on a field.
        const focusedMetrics = async (locator) => {
            await locator.focus();
            await expect(locator).toBeFocused();
            await waitForTransitions(locator);
            return locator.evaluate((node) => {
                const style = getComputedStyle(node);
                return [
                    style.outlineColor,
                    style.outlineWidth,
                    style.outlineOffset,
                    style.boxShadow,
                ];
            });
        };
        await page.keyboard.press('Tab');
        const expectedFocus = await focusedMetrics(reference);
        expect(await focusedMetrics(control), `${id}: password focus treatment`).toEqual(
            expectedFocus,
        );
        expect(await focusedMetrics(future), `${id}: unknown field focus treatment`).toEqual(
            expectedFocus,
        );
    }
});
