import { exactDecimal, localizedDecimal } from '../regional-editing-helpers.mjs';
import { test, expect } from '@playwright/test';
import { readFileSync, mkdirSync, writeFileSync } from 'node:fs';
test.beforeEach(({ page }) => {
    page.on('pageerror', (error) => console.log('Token QA page error:', error.message));
});
const catalog = JSON.parse(readFileSync(new URL('../tokens.json', import.meta.url)));
const route = '/default-theme/?scenario=tokens&facade=1&i18n=1';
const rendered = (page) =>
    page.evaluate(
        () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))),
    );

test('all 56 public tokens change real installed APF component styles independently and restore their fallbacks', async ({
    page,
}) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    const errors = [];
    page.on('console', (message) => {
        if (['warning', 'error'].includes(message.type())) errors.push(message.text());
    });
    page.on('pageerror', (error) => errors.push(error.message));
    await page.goto(route);
    await expect(page.locator('#token-scope')).toBeVisible({ timeout: 5000 });
    const evidence = [];
    for (const token of catalog) {
        const element = page.locator(token.selector).first();
        if (token.state === 'disabled') await element.evaluate((el) => (el.disabled = true));
        if (token.state === 'readonly') await element.evaluate((el) => (el.readOnly = true));
        if (['hover', 'active'].includes(token.state)) await element.hover();
        if (token.state === 'active') {
            await element.evaluate((el) =>
                el.addEventListener(
                    'click',
                    (event) => {
                        event.preventDefault();
                        event.stopImmediatePropagation();
                    },
                    { once: true, capture: true },
                ),
            );
            await page.mouse.down();
        }
        if (token.state === 'focus') {
            await page.keyboard.press('Tab');
            await element.focus();
        }
        const read = () => element.evaluate((el, t) => getComputedStyle(el)[t.property], token);
        const fallback = await read();
        await page
            .locator('#token-scope')
            .evaluate((el, t) => el.style.setProperty(t.name, t.value), token);
        await expect.poll(read, { message: token.name }).toBe(token.expected);
        for (const selector of token.additionalSelectors ?? [])
            await expect
                .poll(
                    () =>
                        page
                            .locator(selector)
                            .first()
                            .evaluate((el, t) => getComputedStyle(el)[t.property], token),
                    { message: token.name + ' ' + selector },
                )
                .toBe(token.expected);
        await page
            .locator('#token-scope')
            .evaluate((el, t) => el.style.removeProperty(t.name), token);
        await expect.poll(read, { message: token.name + ' fallback restored' }).toBe(fallback);
        evidence.push({ name: token.name, fallback, override: token.expected });
        if (token.state === 'active') await page.mouse.up();
        if (token.state === 'disabled') await element.evaluate((el) => (el.disabled = false));
        if (token.state === 'readonly') await element.evaluate((el) => (el.readOnly = false));
    }
    expect(errors).toEqual([]);
    mkdirSync('/artifacts/tokens', { recursive: true });
    writeFileSync('/artifacts/tokens/computed-catalog.json', JSON.stringify(evidence, null, 2));
});

test('Default review keeps the selected shell palette and neutral controls independently configurable', async ({
    page,
}) => {
    await page.goto(route);
    await expect(page.locator('#token-scope')).toBeVisible();
    const heading = page.locator('.aur-default-heading');
    const editor = page.locator('#probe-input input').first();
    const tab = page.locator('#probe-form [role="tab"]').first();
    const header = page.locator('#probe-list th').first();
    await expect(heading).toHaveCSS('background-color', 'rgb(23, 62, 112)');
    await expect(heading).toHaveCSS('color', 'rgb(255, 255, 255)');
    await expect(editor).toHaveCSS('border-top-style', 'solid');
    await expect(tab).toHaveCSS('border-bottom-style', 'solid');
    await expect(header).toHaveCSS('border-bottom-style', 'solid');
    const readHeading = () =>
        heading.evaluate((el) => {
            const style = getComputedStyle(el);
            return {
                background: style.backgroundColor,
                color: style.color,
                gap: style.gap,
                padding: style.padding,
                scheme: style.colorScheme,
            };
        });
    const original = await readHeading();
    await page
        .locator('qa-i18n-controls')
        .evaluate((el) => el.runtimeOwner.theme.activate('alternative'));
    await rendered(page);
    const dark = await readHeading();
    expect(dark).toEqual({
        ...original,
        background: 'rgb(31, 41, 55)',
        color: 'rgb(243, 244, 246)',
        scheme: 'dark',
    });
    await page
        .locator('qa-i18n-controls')
        .evaluate((el) => el.runtimeOwner.theme.activate('default'));
    await rendered(page);
    expect(await readHeading()).toEqual(original);
});

test('grid sizing tokens retain local scroll regions and isolated overrides across official themes', async ({
    page,
}) => {
    await page.goto(route);
    await expect(page.locator('#token-scope')).toBeVisible();
    const scope = page.locator('#token-scope');
    const list = page.locator('#probe-list');
    const detail = page.locator('#probe-detail');
    const listTable = list.locator('table');
    const detailTable = detail.locator('table');
    const listRegion = list.getByRole('region', { name: 'Token list', exact: true });
    const detailRegion = detail.getByRole('region', { name: 'Token list', exact: true });
    const initialWidths = await Promise.all(
        [listTable, detailTable].map((table) =>
            table.evaluate((el) => getComputedStyle(el).minWidth),
        ),
    );
    const policy = {
        '--aur-grid-min-width': '1600px',
        '--aur-grid-white-space': 'nowrap',
        '--aur-grid-overflow-wrap': 'normal',
        '--aur-grid-word-break': 'normal',
    };
    await scope.evaluate((node, policy) => {
        for (const [name, value] of Object.entries(policy)) node.style.setProperty(name, value);
    }, policy);
    for (const id of ['default', 'alternative', 'cyberpunk', 'vintage', 'high-contrast']) {
        await page
            .locator('qa-i18n-controls')
            .evaluate((el, id) => el.runtimeOwner.theme.activate(id), id);
        await rendered(page);
        for (const [owner, table, region] of [
            [list, listTable, listRegion],
            [detail, detailTable, detailRegion],
        ]) {
            await expect(table).toHaveCSS('min-width', '1600px');
            await expect(table.locator('th').first()).toHaveCSS('white-space', 'nowrap');
            await expect(table.locator('td').first()).toHaveCSS('overflow-wrap', 'normal');
            await expect(table.locator('td').first()).toHaveCSS('word-break', 'normal');
            await expect(region).toHaveCSS('overflow-x', 'auto');
            const overflow = await region.evaluate((el) => el.scrollWidth - el.clientWidth);
            expect(overflow).toBeGreaterThan(0);
            const right = await owner.evaluate((el) => el.getBoundingClientRect().right);
            const regionRight = await region.evaluate((el) => el.getBoundingClientRect().right);
            expect(regionRight).toBeLessThanOrEqual(right + 1);
            await region.focus();
            await expect(region).toBeFocused();
            await region.evaluate((el) => (el.scrollLeft = 0));
            await page.keyboard.press('ArrowRight');
            await expect.poll(() => region.evaluate((el) => el.scrollLeft)).toBeGreaterThan(0);
        }
        await list.evaluate((node) => {
            node.style.setProperty('--aur-grid-min-width', '1200px');
            node.style.setProperty('--aur-grid-white-space', 'normal');
        });
        await expect(listTable).toHaveCSS('min-width', '1200px');
        await expect(listTable.locator('th').first()).toHaveCSS('white-space', 'normal');
        await expect(detailTable).toHaveCSS('min-width', '1600px');
        await expect(detailTable.locator('th').first()).toHaveCSS('white-space', 'nowrap');
        await list.evaluate((node) => {
            node.style.removeProperty('--aur-grid-min-width');
            node.style.removeProperty('--aur-grid-white-space');
        });
        await expect(listTable).toHaveCSS('min-width', '1600px');
    }
    await scope.evaluate((node, names) => {
        for (const name of names) node.style.removeProperty(name);
    }, Object.keys(policy));
    await page
        .locator('qa-i18n-controls')
        .evaluate((el) => el.runtimeOwner.theme.activate('default'));
    await rendered(page);
    await expect(listTable).toHaveCSS('min-width', initialWidths[0]);
    await expect(detailTable).toHaveCSS('min-width', initialWidths[1]);
});

test('CSS-only, external shell, isolated components, local scopes and legacy precedence use inherited values at consumption', async ({
    page,
}) => {
    await page.goto(route);
    await expect(page.locator('#token-scope')).toBeVisible({ timeout: 5000 });
    const scope = page.locator('#token-scope');
    const field = page.locator('#probe-field input');
    const inside = page.locator('#inside-field input');
    const other = page.locator('#other-scope input');
    const original = await other.evaluate((el) => getComputedStyle(el).color);
    await scope.evaluate((el) => el.style.setProperty('--theme-text', 'rgb(20, 40, 60)'));
    await expect(field).toHaveCSS('color', 'rgb(20, 40, 60)');
    await expect(inside).toHaveCSS('color', 'rgb(20, 40, 60)');
    await scope.evaluate((el) => el.style.setProperty('--aur-text', 'rgb(50, 70, 90)'));
    await expect(field).toHaveCSS('color', 'rgb(50, 70, 90)');
    await expect(other).toHaveCSS('color', original);
    await page
        .locator('#probe-field')
        .evaluate((el) => el.style.setProperty('--aur-text', 'rgb(70, 90, 110)'));
    await expect(field).toHaveCSS('color', 'rgb(70, 90, 110)');
    await expect(inside).toHaveCSS('color', 'rgb(50, 70, 90)');
    // Theme activation through the public service on the disposable fixture owner.
    for (const id of [
        'token-css',
        'token-external',
        'alternative',
        'cyberpunk',
        'vintage',
        'high-contrast',
        'default',
    ]) {
        await page
            .locator('qa-i18n-controls')
            .evaluate((el, id) => el.runtimeOwner.theme.activate(id), id);
        await rendered(page);
        await expect(inside).toHaveCSS(
            'background-color',
            id.startsWith('token-')
                ? 'rgb(226, 239, 250)'
                : {
                      alternative: 'rgb(31, 41, 55)',
                      cyberpunk: 'rgb(7, 21, 40)',
                      vintage: 'rgb(255, 255, 255)',
                      'high-contrast': 'rgb(0, 0, 0)',
                      default: 'rgb(255, 255, 255)',
                  }[id],
        );
        await expect(field).toHaveCSS('color', 'rgb(70, 90, 110)');
        await expect(other).toHaveCSS('color', original);
        if (id === 'alternative') {
            const alternate = page.locator('#inside-enum-form select');
            await scope.evaluate((el) => {
                el.style.setProperty('--aur-font-family', 'monospace');
                el.style.setProperty('--aur-disabled-opacity', '0.65');
            });
            await expect(alternate).toHaveCSS('font-family', 'monospace');
            await expect(page.locator('#inside-form input[type="checkbox"]')).toBeChecked();
            await alternate.evaluate((el) => (el.disabled = true));
            await expect(alternate).toHaveCSS('opacity', '0.65');
            await alternate.evaluate((el) => (el.disabled = false));
            await scope.evaluate((el) => {
                el.style.removeProperty('--aur-font-family');
                el.style.removeProperty('--aur-disabled-opacity');
            });
        }
        if (id === 'token-external') {
            await expect(page.locator('.external-shell')).toHaveCount(1);
            await expect(page.locator('.aur-default-shell')).toHaveCount(0);
        }
    }
});

test('partial density retains interactive targets, forced colors and narrow reflow', async ({
    page,
}) => {
    await page.goto(route);
    await expect(page.locator('#token-scope')).toBeVisible({ timeout: 5000 });
    await page.locator('#token-scope').evaluate((el) => {
        el.style.setProperty('--aur-control-padding', '2px');
        el.style.setProperty('--aur-control-min-height', '44px');
    });
    await expect(page.locator('#probe-field input')).toHaveCSS('padding-top', '2px');
    expect(
        await page
            .locator('#probe-field input')
            .evaluate((el) => el.getBoundingClientRect().height),
    ).toBeGreaterThanOrEqual(44);
    await page.setViewportSize({ width: 320, height: 800 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
        true,
    );
    await page.evaluate(() => {
        document.documentElement.style.fontSize = '200%';
    });
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
        true,
    );
    await page.emulateMedia({ forcedColors: 'active', reducedMotion: 'reduce' });
    const input = page.locator('#probe-field input');
    await input.focus();
    await expect(input).toHaveCSS('outline-style', 'solid');
    expect(await input.evaluate((el) => getComputedStyle(el).forcedColorAdjust)).toBe('auto');
    const highlight = await page.evaluate(() => {
        const probe = document.createElement('span');
        probe.style.color = 'Highlight';
        probe.style.forcedColorAdjust = 'none';
        document.body.append(probe);
        const color = getComputedStyle(probe).color;
        probe.remove();
        return color;
    });
    for (const selector of ['#probe-field input', '#probe-input input', '#probe-control select']) {
        const target = page.locator(selector).first();
        await page.keyboard.press('Tab');
        await target.focus();
        await expect(target).toHaveCSS('outline-style', 'solid');
        await expect(target).toHaveCSS('outline-color', highlight);
    }
});

test('legacy inputs retain their original semantics and new values take precedence at consumption', async ({
    page,
}) => {
    await page.goto(route);
    await expect(page.locator('#token-scope')).toBeVisible({ timeout: 5000 });
    for (const token of catalog.filter((token) => token.legacy)) {
        const element = page.locator(token.selector).first();
        if (token.state === 'active') {
            await element.hover();
            await element.evaluate((el) =>
                el.addEventListener(
                    'click',
                    (event) => {
                        event.preventDefault();
                        event.stopImmediatePropagation();
                    },
                    { once: true, capture: true },
                ),
            );
            await page.mouse.down();
        }
        if (token.state === 'focus') {
            await page.keyboard.press('Tab');
            await element.focus();
        }
        const read = () => element.evaluate((el, t) => getComputedStyle(el)[t.property], token);
        await page
            .locator('#token-scope')
            .evaluate((el, t) => el.style.setProperty(t.legacy, 'rgb(90, 60, 30)'), token);
        await expect.poll(read, { message: token.legacy }).toBe('rgb(90, 60, 30)');
        await page
            .locator('#token-scope')
            .evaluate((el, t) => el.style.setProperty(t.name, t.value), token);
        await expect.poll(read, { message: token.name + ' beats legacy' }).toBe(token.expected);
        await page.locator('#token-scope').evaluate((el, t) => {
            el.style.removeProperty(t.name);
            el.style.removeProperty(t.legacy);
        }, token);
        if (token.state === 'active') await page.mouse.up();
    }
});

test('legacy on-accent does not invent a filled navigation appearance', async ({ page }) => {
    await page.goto(route);
    const link = page.locator("#isolated a[href='#ordinary']");
    const readPressed = async () => {
        await link.evaluate((el) =>
            el.addEventListener(
                'click',
                (e) => {
                    e.preventDefault();
                    e.stopImmediatePropagation();
                },
                { once: true, capture: true },
            ),
        );
        await link.hover();
        await page.mouse.down();
        const style = await link.evaluate((el) => ({
            foreground: getComputedStyle(el).color,
            background: getComputedStyle(el).backgroundColor,
        }));
        await page.mouse.up();
        return style;
    };
    const before = await readPressed();
    await page
        .locator('#token-scope')
        .evaluate((el) => el.style.setProperty('--theme-on-accent', 'rgb(90, 60, 30)'));
    expect(await readPressed()).toEqual(before);
});

test('CSS customization and theme/language/locale changes preserve document, validation, exact drafts, focus and intents', async ({
    page,
}) => {
    await page.goto('/default-theme/?scenario=regional&i18n=1&facade=1');
    const input = page.locator('aur-detail-grid input').first();
    await input.focus();
    await input.evaluate((el) => el.setSelectionRange(1, 7));
    await expect(input).toHaveValue(exactDecimal);
    const state = await page.getByTestId('regional-state').textContent();
    const counters = await page.getByTestId('regional-counters').textContent();
    await page.evaluate(() => {
        const owner = document.querySelector('qa-i18n-controls').runtimeOwner;
        window.tokenSnapshot = {
            session: owner.session,
            state: owner.session.state,
            save: owner.session.save,
            active: document.activeElement,
        };
    });
    for (const action of ['css', 'corporate', 'es', 'es-ES', 'default']) {
        await page.locator('qa-i18n-controls').evaluate((el, action) => {
            const owner = el.runtimeOwner;
            if (action === 'css') {
                document
                    .querySelector('qa-testbed')
                    .style.setProperty('--aur-control-padding', '11px');
                document.querySelector('qa-testbed').style.setProperty('--aur-text', '#183048');
            } else if (action === 'es') owner.i18n.setLanguage(action);
            else if (action === 'es-ES') owner.i18n.setLocale(action);
            else owner.theme.activate(action);
        }, action);
        await rendered(page);
        await expect(input).toHaveValue(await localizedDecimal(page));
        await expect(input).toBeFocused();
        await expect(page.getByTestId('regional-state')).toHaveText(state);
        await expect(page.getByTestId('regional-counters')).toHaveText(counters);
        expect(
            await page.evaluate(() => {
                const old = window.tokenSnapshot,
                    owner = document.querySelector('qa-i18n-controls').runtimeOwner;
                return (
                    old.session === owner.session &&
                    old.state === owner.session.state &&
                    old.save === owner.session.save &&
                    old.active === document.activeElement &&
                    old.active.selectionStart === 1 &&
                    old.active.selectionEnd === 7
                );
            }),
        ).toBe(true);
    }
});

test('nested same-theme hosts preserve intermediate legacy and ordinary CSS overrides', async ({
    page,
}) => {
    await page.goto(route);
    await expect(page.locator('#token-scope')).toBeVisible({ timeout: 5000 });
    for (const id of ['default', 'alternative', 'cyberpunk', 'vintage', 'high-contrast']) {
        await page
            .locator('qa-i18n-controls')
            .evaluate((el, id) => el.runtimeOwner.theme.activate(id), id);
        const shell = page.locator(
            ['cyberpunk', 'vintage'].includes(id) ? `.aur-${id}-shell` : '.aur-default-shell',
        );
        await shell.evaluate((el) => {
            el.style.setProperty('--theme-surface', 'rgb(200, 210, 220)');
            el.style.fontFamily = 'Arial';
        });
        for (const selector of [
            '#inside-field input',
            '#inside-form input:not([type="checkbox"])',
        ]) {
            await expect(page.locator(selector)).toHaveCSS(
                'background-color',
                'rgb(200, 210, 220)',
            );
            await expect(page.locator(selector)).toHaveCSS('font-family', 'Arial');
        }
        await page
            .locator('#token-scope')
            .evaluate((el) => el.style.setProperty('--aur-surface', 'rgb(180, 190, 200)'));
        await expect(page.locator('#inside-form input:not([type="checkbox"])')).toHaveCSS(
            'background-color',
            'rgb(180, 190, 200)',
        );
        await page
            .locator('#token-scope')
            .evaluate((el) => el.style.removeProperty('--aur-surface'));
        await shell.evaluate((el) => {
            el.style.removeProperty('--theme-surface');
            el.style.removeProperty('font-family');
        });
    }
});

test('five palettes retain text, focus and control-boundary contrast with enlarged text and reflow', async ({
    page,
}, info) => {
    const luminance = (color) =>
        color
            .match(/[\d.]+/g)
            .slice(0, 3)
            .map(Number)
            .map((c) => {
                const s = c / 255;
                return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
            })
            .reduce((a, c, i) => a + c * [0.2126, 0.7152, 0.0722][i], 0);
    const contrast = (a, b) => {
        const [hi, lo] = [luminance(a), luminance(b)].sort((a, b) => b - a);
        return (hi + 0.05) / (lo + 0.05);
    };
    await page.goto(route);
    await expect(page.locator('#token-scope')).toBeVisible({ timeout: 5000 });
    const evidence = [];
    for (const id of ['default', 'alternative', 'cyberpunk', 'vintage', 'high-contrast']) {
        await page
            .locator('qa-i18n-controls')
            .evaluate((el, id) => el.runtimeOwner.theme.activate(id), id);
        await rendered(page);
        const shell = page.locator(
            ['cyberpunk', 'vintage'].includes(id) ? `.aur-${id}-shell` : '.aur-default-shell',
        );
        const field = page.locator('#inside-field input');
        await page.keyboard.press('Tab');
        await field.focus();
        await expect(field).toHaveCSS('outline-style', 'solid');
        const colors = await shell.evaluate((el) => ({
            foreground: getComputedStyle(el).color,
            background: getComputedStyle(el).backgroundColor,
        }));
        const readBoundary = (target) =>
            target.evaluate((el) => {
                const style = getComputedStyle(el);
                const opaqueBackground = (start) => {
                    for (let node = start; node; node = node.parentElement) {
                        const color = getComputedStyle(node).backgroundColor;
                        if (color.startsWith('rgb(')) return color;
                        if (color !== 'rgba(0, 0, 0, 0)') {
                            throw new Error('Unsupported translucent background: ' + color);
                        }
                    }
                    throw new Error('Expected an opaque ancestor in the official shell');
                };
                return {
                    foreground: style.color,
                    background: opaqueBackground(el),
                    adjacent: opaqueBackground(el.parentElement),
                    focus: style.outlineColor,
                    border: style.borderTopColor,
                    borderStyle: style.borderTopStyle,
                    borderWidth: parseFloat(style.borderTopWidth),
                    height: el.getBoundingClientRect().height,
                };
            });
        const control = await readBoundary(field);
        const assertBoundary = (sample, name) => {
            expect(sample.borderStyle, name + ' visible border').not.toBe('none');
            expect(sample.borderWidth, name + ' border width').toBeGreaterThan(0);
            expect(
                contrast(sample.border, sample.background),
                name + ' control fill',
            ).toBeGreaterThanOrEqual(3);
            expect(
                contrast(sample.border, sample.adjacent),
                name + ' adjacent surface',
            ).toBeGreaterThanOrEqual(3);
        };
        assertBoundary(control, id + ' field');
        await field.evaluate((el) => (el.readOnly = true));
        const readOnly = await readBoundary(field);
        assertBoundary(readOnly, id + ' readonly');
        await field.evaluate((el) => (el.readOnly = false));
        let alternativeSelect;
        if (id === 'alternative') {
            const select = page.locator('#inside-enum-form select');
            await expect(select).toBeEnabled();
            await select.focus();
            alternativeSelect = await readBoundary(select);
            assertBoundary(alternativeSelect, id + ' select');
            await expect(page.locator('#inside-form input[type="checkbox"]')).toHaveCSS(
                'color-scheme',
                'dark',
            );
        }
        const textRatio = contrast(colors.foreground, colors.background),
            controlRatio = contrast(control.foreground, control.background),
            focusRatio = contrast(control.focus, control.background),
            borderRatio = contrast(control.border, control.background);
        const minimumTextContrast = id === 'high-contrast' ? 7 : 4.5;
        expect(textRatio, id + ' text').toBeGreaterThanOrEqual(minimumTextContrast);
        expect(controlRatio, id + ' control text').toBeGreaterThanOrEqual(minimumTextContrast);
        expect(focusRatio, id + ' focus').toBeGreaterThanOrEqual(3);
        expect(
            contrast(control.focus, control.adjacent),
            id + ' adjacent focus',
        ).toBeGreaterThanOrEqual(3);
        expect(control.height, id + ' control target').toBeGreaterThanOrEqual(24);
        if (id === 'high-contrast') {
            expect(control.borderWidth).toBeGreaterThanOrEqual(2);
            expect(control.height).toBeGreaterThanOrEqual(44);
            await expect(field).toHaveCSS('font-size', '18px');
            await expect(field).toHaveCSS('outline-width', '4px');
            await expect(field).toHaveCSS('outline-offset', '3px');
            const documentField = page.locator('#inside-form input:not([type="checkbox"])');
            await expect(documentField).toHaveCSS('font-size', '18px');
            await expect(documentField).toHaveCSS('border-top-width', '2px');
            await expect(documentField).toHaveCSS('min-height', '44px');
            const select = page.locator('#inside-enum-form select');
            await expect(select).toHaveCSS('font-size', '18px');
            await expect(select).toHaveCSS('min-height', '44px');
            await expect(page.locator('#inside-form input[type="checkbox"]')).toBeChecked();
            await expect(page.locator('#inside-form input[type="checkbox"]')).toHaveCSS(
                'accent-color',
                'rgb(255, 255, 0)',
            );
            // The public inputs must win even when declared outside the theme scope.
            const scope = page.locator('#token-scope');
            const overrides = {
                '--aur-font-size': '20px',
                '--aur-control-min-height': '52px',
                '--aur-border-width': '3px',
                '--aur-focus-width': '5px',
            };
            await scope.evaluate((el, values) => {
                for (const [name, value] of Object.entries(values))
                    el.style.setProperty(name, value);
            }, overrides);
            for (const target of [field, documentField, select]) {
                await expect(target).toHaveCSS('font-size', '20px');
                await expect(target).toHaveCSS('min-height', '52px');
                await expect(target).toHaveCSS('border-top-width', '3px');
            }
            await expect(field).toHaveCSS('outline-width', '5px');
            await scope.evaluate((el, names) => {
                for (const name of names) el.style.removeProperty(name);
            }, Object.keys(overrides));
            await expect(field).toHaveCSS('font-size', '18px');
            await expect(field).toHaveCSS('min-height', '44px');
            await expect(field).toHaveCSS('border-top-width', '2px');
            await expect(field).toHaveCSS('outline-width', '4px');
            const host = page.locator('#inside-field');
            await host.evaluate((el) => el.style.setProperty('--aur-font-size', '1.25rem'));
            await expect(field).toHaveCSS('font-size', '20px');
            await expect(documentField).toHaveCSS('font-size', '18px');
            await host.evaluate((el) => el.style.removeProperty('--aur-font-size'));
            await expect(field).toHaveCSS('font-size', '18px');
        }
        await page.setViewportSize({ width: 320, height: 800 });
        await page.evaluate(() => (document.documentElement.style.fontSize = '200%'));
        expect(
            await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
            id + ' reflow',
        ).toBe(true);
        if (id === 'high-contrast') {
            await expect(field).toHaveCSS('font-size', '36px');
            await expect(field).toHaveCSS('min-height', '88px');
            await page.emulateMedia({ forcedColors: 'active' });
            const highlight = await page.evaluate(() => {
                const probe = document.createElement('span');
                probe.style.color = 'Highlight';
                probe.style.forcedColorAdjust = 'none';
                document.body.append(probe);
                const color = getComputedStyle(probe).color;
                probe.remove();
                return color;
            });
            for (const target of [
                field,
                page.locator('#inside-form input:not([type="checkbox"])'),
            ]) {
                await page.keyboard.press('Tab');
                await target.focus();
                await expect(target).toBeFocused();
                await expect(target).toHaveCSS('forced-color-adjust', 'auto');
                await expect(target).toHaveCSS('outline-style', 'solid');
                await expect(target).toHaveCSS('outline-color', highlight);
            }
            await page.emulateMedia({ forcedColors: 'none' });
        }
        evidence.push({
            id,
            textRatio,
            controlRatio,
            focusRatio,
            borderRatio,
            height: control.height,
            borderAA: borderRatio >= 3,
            adjacentBorderRatio: contrast(control.border, control.adjacent),
            adjacentFocusRatio: contrast(control.focus, control.adjacent),
            readOnly,
            ...(alternativeSelect ? { alternativeSelect } : {}),
        });
        await page.evaluate(() => document.documentElement.style.removeProperty('font-size'));
    }
    mkdirSync('/artifacts/tokens', { recursive: true });
    writeFileSync(
        `/artifacts/tokens/accessibility-${info.project.name}.json`,
        JSON.stringify(evidence, null, 2),
    );
});

test('ordinary inherited CSS is not masked by newly introduced host defaults', async ({ page }) => {
    await page.goto(route);
    await page.locator('#token-scope').evaluate((el) => (el.style.fontSize = '23px'));
    await expect(page.locator('.aur-default-shell')).toHaveCSS('font-size', '23px');
    await expect(page.locator('#inside-field input')).toHaveCSS('font-size', '23px');
    await page
        .locator('qa-i18n-controls')
        .evaluate((el) => el.runtimeOwner.theme.activate('vintage'));
    await page
        .locator('.aur-vintage-content')
        .evaluate((el) => (el.style.color = 'rgb(90, 60, 30)'));
    await expect(page.locator('.aur-vintage-panel')).toHaveCSS('color', 'rgb(90, 60, 30)');
    await expect(page.locator('#inside-field label')).toHaveCSS('color', 'rgb(90, 60, 30)');
});

test('external legacy-only CSS still receives shell palette defaults and inherited overrides', async ({
    page,
}) => {
    await page.goto(route);
    await expect(page.locator('#token-scope')).toBeVisible();
    for (const [id, surface] of [
        ['default', 'rgb(255, 255, 255)'],
        ['cyberpunk', 'rgb(7, 21, 40)'],
    ]) {
        await page
            .locator('qa-i18n-controls')
            .evaluate((el, id) => el.runtimeOwner.theme.activate(id), id);
        const shell = page.locator(
            id === 'cyberpunk' ? '.aur-cyberpunk-shell' : '.aur-default-shell',
        );
        await shell.evaluate((el) => {
            const probe = document.createElement('span');
            probe.id = 'legacy-extension';
            probe.textContent = 'External legacy CSS';
            probe.style.backgroundColor = 'var(--theme-surface)';
            el.append(probe);
        });
        await expect(page.locator('#legacy-extension')).toHaveCSS('background-color', surface);
        await shell.locator('..').evaluate((el) => {
            el.style.setProperty('--theme-surface', 'rgb(190, 200, 210)');
            el.style.setProperty('--aur-surface', 'var(--theme-surface)');
        });
        await expect(page.locator('#legacy-extension')).toHaveCSS(
            'background-color',
            'rgb(190, 200, 210)',
        );
        await expect(page.locator('#inside-field input')).toHaveCSS(
            'background-color',
            'rgb(190, 200, 210)',
        );
        await page.locator('#legacy-extension').evaluate((el) => el.remove());
        await shell.locator('..').evaluate((el) => {
            el.style.removeProperty('--theme-surface');
            el.style.removeProperty('--aur-surface');
        });
    }
});

test('Cyberpunk neon chrome preserves inherited overrides and forced-colors focus', async ({
    page,
}) => {
    await page.goto(route);
    const scope = page.locator('#token-scope');
    await expect(scope).toBeVisible();
    await page
        .locator('qa-i18n-controls')
        .evaluate((el) => el.runtimeOwner.theme.activate('cyberpunk'));
    const heading = page.locator('.aur-cyberpunk-heading');
    const field = page.locator('#inside-field input');
    await expect(heading).toBeVisible();
    await expect(heading).toHaveCSS('background-image', /linear-gradient/);
    await expect(heading).not.toHaveCSS('box-shadow', 'none');
    const navigation = page.locator('.aur-cyberpunk-navigation');
    const tree = navigation.locator('.aur-cyberpunk-nav-rail');
    const current = navigation.getByRole('link', { name: 'Selected link' });
    const ordinary = navigation.getByRole('link', { name: 'Ordinary link' });
    await expect(tree).toHaveCSS('display', 'flex');
    await expect(tree).toHaveCSS('flex-wrap', 'wrap');
    await page.setViewportSize({ width: 1280, height: 800 });
    await expect(current).toHaveAttribute('aria-current', 'page');
    await expect(current).toHaveCSS('border-top-left-radius', '999px');
    await expect(ordinary).toHaveCSS('border-top-left-radius', '999px');
    await expect(current.locator('..').locator('svg.aur-cyberpunk-tab-shape path')).toHaveCSS(
        'stroke',
        'rgb(255, 120, 232)',
    );
    await page.setViewportSize({ width: 1280, height: 800 });
    const [activeBox, ordinaryBox] = await Promise.all([
        current.boundingBox(),
        ordinary.boundingBox(),
    ]);
    expect(activeBox.y).toBeCloseTo(ordinaryBox.y, 0);
    expect(activeBox.x).toBeLessThan(ordinaryBox.x);
    await page.setViewportSize({ width: 320, height: 800 });
    await page.locator('.aur-cyberpunk-navigation-toggle').click();
    await expect(current).toBeVisible();
    await expect(ordinary).toBeVisible();
    await ordinary.focus();
    await expect(ordinary).toBeFocused();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
        true,
    );
    await expect(field).toHaveCSS('text-shadow', 'none');
    await expect(field).toHaveCSS('color-scheme', 'dark');
    await scope.evaluate((el) => {
        el.style.setProperty('--aur-surface', 'rgb(45, 50, 60)');
        el.style.setProperty('--aur-surface-shadow', 'none');
    });
    await expect(heading).toHaveCSS('background-color', 'rgb(45, 50, 60)');
    await expect(field).toHaveCSS('background-color', 'rgb(45, 50, 60)');
    await expect(heading).toHaveCSS('box-shadow', 'none');
    await scope.evaluate((el) => {
        el.style.removeProperty('--aur-surface');
        el.style.removeProperty('--aur-surface-shadow');
    });
    await expect(heading).not.toHaveCSS('box-shadow', 'none');
    await page.emulateMedia({ forcedColors: 'active', reducedMotion: 'reduce' });
    await expect(heading).toHaveCSS('background-image', 'none');
    await expect(heading).toHaveCSS('box-shadow', 'none');
    await expect(current.locator('..').locator('svg.aur-cyberpunk-tab-shape')).toHaveCSS(
        'display',
        'none',
    );
    await page.keyboard.press('Tab');
    await field.focus();
    await expect(field).toBeFocused();
    await expect(field).toHaveCSS('outline-style', 'solid');
    await expect(field).toHaveCSS('forced-color-adjust', 'auto');
});

test('Cyberpunk reactive rhomboids retain native hit targets and isolate other visual scopes', async ({
    page,
}) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto(route);
    await page
        .locator('qa-i18n-controls')
        .evaluate((el) => el.runtimeOwner.theme.activate('cyberpunk'));
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    const rail = page.locator('aur-cyberpunk-shell .aur-cyberpunk-nav-rail');
    const isolatedRail = page.locator('#isolated .aur-cyberpunk-nav-rail');
    await expect(isolatedRail).toBeVisible();
    const ordinary = rail.getByRole('link', { name: 'Ordinary link', exact: true });
    const shape = ordinary.locator('..').locator('svg.aur-cyberpunk-tab-shape');
    await expect(rail).toHaveCSS('column-gap', '0px');
    await expect(shape.locator('path')).toHaveAttribute(
        'd',
        'M38 5 Q42 3 49 3 H303 Q318 3 314 15 L285 56 Q280 63 270 63 H17 Q2 63 7 51 L34 10 Q35 7 38 5 Z',
    );
    const size = () => ordinary.evaluate((el) => [el.offsetWidth, el.offsetHeight]);
    const original = await size();
    const fine = await page.evaluate(
        () => matchMedia('(hover: hover) and (pointer: fine)').matches,
    );
    const field = page.locator('#inside-field input');
    const check = page.locator('#inside-form input[type="checkbox"]');
    const independent = page.locator('#other-scope input');
    if (fine) {
        await ordinary.hover();
        await expect(shape).toHaveCSS('scale', '1.05');
        expect(await size()).toEqual(original);
        expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
            true,
        );
        await field.hover();
        await expect(field).toHaveCSS('scale', '1.02');
        await check.hover();
        await expect(check).toHaveCSS('scale', '1.08');
        await independent.hover();
        await expect(independent).toHaveCSS('scale', 'none');
    }
    await ordinary.focus();
    await expect(ordinary).toBeFocused();
    await page.emulateMedia({ reducedMotion: 'reduce' });
    if (fine) await ordinary.hover();
    await expect(shape).toHaveCSS('scale', '1');
    await page.emulateMedia({ forcedColors: 'active' });
    await expect(shape).toHaveCSS('display', 'none');
    await page.setViewportSize({ width: 320, height: 800 });
    await expect(isolatedRail).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
        true,
    );
});

test('HAL NR/1 classic chrome retains scoped token overrides and native focus', async ({
    page,
}) => {
    await page.goto(route);
    const scope = page.locator('#token-scope');
    await expect(scope).toBeVisible();
    const owner = page.locator('qa-i18n-controls');
    const field = page.locator('#inside-field input');
    const outside = page.locator('#other-scope input');
    const original = await outside.evaluate((el) => {
        const style = getComputedStyle(el);
        return [style.borderRadius, style.boxShadow, style.backgroundColor];
    });
    await owner.evaluate((el) => el.runtimeOwner.theme.activate('vintage'));
    await rendered(page);
    const heading = page.locator('.aur-vintage-window');
    const current = page.locator('.aur-vintage-navigation').getByRole('link', {
        name: 'Selected link',
    });
    await expect(heading).toHaveCSS('background-color', 'rgb(192, 192, 192)');
    const panel = page.locator('.aur-vintage-panel');
    await expect(panel).toHaveCSS('box-shadow', /inset/);
    await scope.evaluate((el) => {
        el.style.setProperty('--aur-surface-shadow', 'none');
        el.style.setProperty('--aur-surface', 'rgb(220, 230, 240)');
    });
    await expect(panel).toHaveCSS('box-shadow', 'none');
    await expect(panel).toHaveCSS('background-color', 'rgb(220, 230, 240)');
    await scope.evaluate((el) => {
        el.style.removeProperty('--aur-surface-shadow');
        el.style.removeProperty('--aur-surface');
    });
    await expect(panel).toHaveCSS('box-shadow', /inset/);
    await expect(field).toHaveCSS('border-radius', '0px');
    await expect(field).toHaveCSS('background-color', 'rgb(255, 255, 255)');
    await expect(field).toHaveCSS('box-shadow', /inset/);
    await expect(current).toHaveCSS('background-color', 'rgb(0, 0, 128)');
    await expect(current).toHaveCSS('color', 'rgb(255, 255, 255)');
    await field.evaluate((el) => (el.readOnly = true));
    await expect(field).toHaveCSS('background-color', 'rgb(192, 192, 192)');
    await scope.evaluate((el) => {
        el.style.setProperty('--aur-radius', '7px');
        el.style.setProperty('--aur-control-surface', 'rgb(220, 230, 240)');
        el.style.setProperty('--aur-read-only-surface', 'rgb(210, 220, 230)');
    });
    await expect(field).toHaveCSS('border-radius', '7px');
    await expect(field).toHaveCSS('background-color', 'rgb(210, 220, 230)');
    await field.evaluate((el) => (el.readOnly = false));
    await expect(field).toHaveCSS('background-color', 'rgb(220, 230, 240)');
    await scope.evaluate((el) => {
        el.style.removeProperty('--aur-radius');
        el.style.removeProperty('--aur-control-surface');
        el.style.removeProperty('--aur-read-only-surface');
    });
    await expect(field).toHaveCSS('border-radius', '0px');
    await expect(field).toHaveCSS('background-color', 'rgb(255, 255, 255)');
    await page.emulateMedia({ forcedColors: 'active' });
    await expect(panel).toHaveCSS('box-shadow', 'none');
    await expect(field).toHaveCSS('box-shadow', 'none');
    await page.keyboard.press('Tab');
    await field.focus();
    await expect(field).toBeFocused();
    await expect(field).toHaveCSS('outline-style', 'solid');
    await page.emulateMedia({ forcedColors: 'none' });
    expect(
        await outside.evaluate((el) => {
            const style = getComputedStyle(el);
            return [style.borderRadius, style.boxShadow, style.backgroundColor];
        }),
    ).toEqual(original);
    await owner.evaluate((el) => el.runtimeOwner.theme.activate('default'));
    await rendered(page);
    await expect(field).not.toHaveCSS('border-radius', '0px');
    await expect(field).toHaveCSS('box-shadow', 'none');
});

test('independent official scopes inherit the same base typography as complete shells', async ({
    page,
}) => {
    await page.goto(route);
    const owner = page.locator('qa-i18n-controls');
    const scope = page.locator('#token-scope');
    await expect(scope).toBeVisible();
    for (const id of ['default', 'alternative', 'cyberpunk', 'vintage', 'high-contrast']) {
        await owner.evaluate((el, id) => el.runtimeOwner.theme.activate(id), id);
        const shell = scope.locator(
            ['cyberpunk', 'vintage'].includes(id) ? `.aur-${id}-shell` : '.aur-default-shell',
        );
        await expect(shell).toBeVisible();
        const result = await shell.evaluate((root, id) => {
            const scope = root.closest('#token-scope');
            const independent = document.createElement('div');
            independent.className = `theme-${id}`;
            const inside = document.createElement('span');
            const outside = document.createElement('span');
            const nested = document.createElement('div');
            const nestedText = document.createElement('span');
            nested.className = independent.className;
            independent.append(outside, nested);
            nested.append(nestedText);
            root.append(inside);
            scope.append(independent);
            const typography = (node) => {
                const style = getComputedStyle(node);
                return {
                    fontFamily: style.fontFamily,
                    fontSize: style.fontSize,
                    lineHeight: style.lineHeight,
                };
            };
            try {
                const base = { shell: typography(inside), independent: typography(outside) };
                independent.style.fontFamily = 'monospace';
                const inherited = typography(nestedText).fontFamily;
                independent.style.removeProperty('font-family');
                scope.style.setProperty('--aur-font-family', 'monospace');
                scope.style.setProperty('--aur-font-size', '19px');
                scope.style.setProperty('--aur-line-height', '31px');
                const override = { shell: typography(inside), independent: typography(outside) };
                return { base, inherited, override };
            } finally {
                inside.remove();
                independent.remove();
                for (const name of ['--aur-font-family', '--aur-font-size', '--aur-line-height'])
                    scope.style.removeProperty(name);
            }
        }, id);
        expect(result.base.independent, id).toEqual(result.base.shell);
        expect(result.inherited, id).toBe('monospace');
        expect(result.override.independent, id).toEqual(result.override.shell);
        expect(result.override.independent).toEqual({
            fontFamily: 'monospace',
            fontSize: '19px',
            lineHeight: '31px',
        });
    }
});
