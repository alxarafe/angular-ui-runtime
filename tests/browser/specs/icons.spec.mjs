import { test, expect } from '@playwright/test';
import { mkdirSync, writeFileSync, readFileSync } from 'node:fs';
const open = async (page, path = '/icons/') => {
    await page.goto(path);
    await expect(page.locator('.sample')).toHaveCount(53);
};
const activate = async (page, id) => {
    await page.evaluate((id) => window.iconQA.theme.activate(id), id);
};
const fail = async (page, selector) => {
    await page.locator(selector).evaluate((el) => el.renderer.unavailable.emit());
};

test('H I M: unknown requests and invalid accessibility configuration reject instead of degrading', async ({
    page,
}) => {
    for (const [invalid, message] of [
        ['unknown', 'No representation for semantic icon'],
        ['missing-label', 'Meaningful icons require'],
        ['blank', 'Meaningful icons require'],
        ['mode', 'Invalid icon accessibility mode'],
    ]) {
        const errors = [];
        const listener = (error) => errors.push(error.message);
        const consoleListener = (entry) => {
            if (entry.type() === 'error') errors.push(entry.text());
        };
        page.on('pageerror', listener);
        page.on('console', consoleListener);
        await page.goto('/icons/?invalid=' + invalid);
        await expect.poll(() => errors.some((text) => text.includes(message))).toBe(true);
        await expect(page.locator('aur-icon[data-icon-status="fallback"]')).toHaveCount(0);
        page.off('pageerror', listener);
        page.off('console', consoleListener);
    }
});

test('A B E: all 53 official identities have distinct original drawings, CSS-only fallback and full substitution', async ({
    page,
}, info) => {
    await open(page);
    const names = await page.evaluate(() => [...window.iconQA.names]);
    expect(new Set(names).size).toBe(53);
    const paths = await page
        .locator('.sample path')
        .evaluateAll((nodes) => nodes.map((el) => el.getAttribute('d')));
    expect(paths).toHaveLength(53);
    expect(new Set(paths).size).toBe(53);
    expect(paths.every(Boolean)).toBe(true);
    await expect(page.locator('.catalog').getByRole('img')).toHaveCount(0);
    await expect(page.locator('.sample svg').first()).toHaveAttribute('focusable', 'false');
    mkdirSync('/artifacts/icons', { recursive: true });
    await page
        .locator('.catalog')
        .screenshot({ path: `/artifacts/icons/catalog-${info.project.name}.png` });
    writeFileSync(
        `/artifacts/icons/catalog-${info.project.name}.json`,
        JSON.stringify(
            names.map((name, i) => ({ name, path: paths[i] })),
            null,
            2,
        ),
    );
    await activate(page, 'icon-css');
    await expect(page.locator('.sample aur-default-icon')).toHaveCount(53);
    await activate(page, 'icon-full');
    await expect(page.locator('.sample qa-svg-icon')).toHaveCount(53);
});

test('C D F K P: partial and facade overrides, external identities, advanced APF consumption and legacy capability', async ({
    page,
}) => {
    await open(page, '/icons/?override=1');
    await expect(page.locator('#meaningful qa-svg-icon')).toHaveCount(1);
    await open(page, '/icons/?advanced=1');
    await activate(page, 'icon-partial');
    await expect(page.locator('[data-icon-name="save"] qa-svg-icon')).toHaveCount(1);
    await expect(page.locator('[data-icon-name="edit"] aur-default-icon')).toHaveCount(1);
    await expect(page.getByRole('img', { name: 'acme.svg', exact: true })).toBeVisible();
    await expect(page.locator('#meaningful')).toHaveAttribute('role', 'img');
    await expect(page.locator('#legacy-exact')).toHaveValue('9223372036854775807.000e-');
    await page.locator('qa-legacy-island').evaluate((el) => el.owner.tryIcon());
    await expect(page.locator('qa-legacy-island p')).toContainText(
        'Default semantic icon catalog is unavailable',
    );
});

test('G N P: original raster/font/CSS/component assets load from installed APF fixture under an application subpath', async ({
    page,
}) => {
    const requests = [];
    page.on('response', (response) => {
        if (/original\.(png|webp)|\.ttf/.test(response.url()))
            requests.push({ url: response.url(), status: response.status() });
    });
    await open(page, '/icons/subpath/?advanced=1');
    for (const name of ['acme.png', 'acme.webp']) {
        const image = page.getByRole('img', { name, exact: true }).locator('img');
        await expect.poll(() => image.evaluate((el) => el.complete && el.naturalWidth)).toBe(24);
    }
    await page.evaluate(() => document.fonts.ready);
    expect(await page.evaluate(() => document.fonts.check('16px aur-qa-original'))).toBe(true);
    expect(
        requests.some(
            (r) => r.url.includes('/icons/subpath/assets/icons/original.png') && r.status === 200,
        ),
    ).toBe(true);
    expect(
        requests.some(
            (r) => r.url.includes('/icons/subpath/assets/icons/original.webp') && r.status === 200,
        ),
    ).toBe(true);
    expect(
        requests.some(
            (r) => r.url.includes('/icons/subpath/') && r.url.includes('.ttf') && r.status === 200,
        ),
    ).toBe(true);
    await expect(page.getByRole('img', { name: 'acme.missing', exact: true })).toHaveAttribute(
        'data-icon-status',
        'unavailable',
    );
    await expect(
        page.getByRole('img', { name: 'acme.missing', exact: true }).locator('.fallback'),
    ).toHaveText('acme.missing');
    await expect(page.locator('#technologies qa-css-icon')).toHaveCount(1);
    await expect(page.locator('#technologies qa-component-icon')).toHaveCount(1);
});

test('J L M O Q: independent injectors, accessible names, CSS and theme/language changes retain exact document, native focus and caret', async ({
    page,
}, info) => {
    await open(page);
    await expect(page.locator('#owner')).toHaveAccessibleName('Add row');
    expect(await page.locator('#owner').ariaSnapshot()).toBe('- button "Add row"');
    await expect(page.locator('#decorative')).toHaveAttribute('aria-hidden', 'true');
    const field = page.getByRole('textbox', { name: 'Exact draft', exact: true });
    await field.focus();
    await field.evaluate((el) => el.setSelectionRange(1, 7));
    await page.evaluate(() => {
        const q = window.iconQA;
        window.iconSnapshot = {
            session: q.session,
            state: q.session.state,
            save: q.session.save,
            reads: q.validationProbe.reads,
            field: document.activeElement,
        };
    });
    for (const id of ['icon-partial', 'icon-full', 'icon-shared', 'icon-css', 'default']) {
        await activate(page, id);
        await expect(page.locator('#meaningful')).toHaveAttribute('aria-label', 'Add row');
        await expect(field).toBeFocused();
    }
    await page.evaluate(() => window.iconQA.i18n.setLanguage('es'));
    await expect(page.locator('#owner')).toHaveAccessibleName('Añadir fila');
    await expect(page.locator('#meaningful')).toHaveAccessibleName('Añadir fila');
    expect(
        await page.evaluate(() => {
            const q = window.iconQA,
                s = window.iconSnapshot;
            return (
                q.session === s.session &&
                q.session.state === s.state &&
                q.session.save === s.save &&
                q.validationProbe.reads === s.reads &&
                document.activeElement === s.field &&
                s.field.selectionStart === 1 &&
                s.field.selectionEnd === 7
            );
        }),
    ).toBe(true);
    await expect(page.locator('#intent-count')).toHaveText('0');
    await page.locator('#island-a').evaluate((el) => el.owner.theme.activate('icon-partial'));
    await expect(page.locator('#island-a qa-svg-icon')).toHaveCount(1);
    await expect(page.locator('#island-b aur-default-icon')).toHaveCount(1);
    await fail(page, '#island-a qa-svg-icon');
    await expect(page.locator('#island-a aur-icon')).toHaveAttribute(
        'data-icon-status',
        'fallback',
    );
    await expect(page.locator('#island-b aur-icon')).toHaveAttribute('data-icon-status', 'ready');
    await expect(page.locator('#local')).toHaveCSS('color', 'rgb(30, 60, 90)');
    await expect(page.locator('#local')).toHaveCSS('font-size', '32px');
    await expect(page.locator('#independent')).toHaveCSS('font-size', '16px');
    await page.emulateMedia({ forcedColors: 'active' });
    const adjustment = await page
        .locator('#local svg')
        .evaluate((el) => getComputedStyle(el).forcedColorAdjust);
    expect(['auto', 'preserve-parent-color']).toContain(adjustment);
    const forcedColor = await page.locator('#local').evaluate((el) => getComputedStyle(el).color);
    await expect(page.locator('#local svg')).toHaveCSS('stroke', forcedColor);
    await expect
        .poll(() =>
            page.locator('#local svg').evaluate((el) => getComputedStyle(el).stroke !== 'none'),
        )
        .toBe(true);
    await page.locator('#owner').focus();
    await activate(page, 'icon-partial');
    await page.evaluate(() => window.iconQA.requested.set('edit'));
    await expect(page.locator('#owner')).toBeFocused();
    await activate(page, 'default');
    await expect(page.locator('#owner')).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(page.locator('#legacy-exact')).toBeFocused();
    writeFileSync(
        `/artifacts/icons/accessibility-${info.project.name}.json`,
        JSON.stringify(
            {
                buttonName: 'Add row / Añadir fila',
                decorativeHidden: true,
                keyboard: true,
                forcedColors: true,
                forcedColorAdjustment: adjustment,
                cssInheritance: true,
                sessionFocusCaretPreserved: true,
            },
            null,
            2,
        ),
    );
});

test('N: fallback diagnostics, successive failures, changed identity and shared renderer reuse have bounded local lifetimes', async ({
    page,
}) => {
    await open(page, '/icons/?fail-default=1');
    await activate(page, 'icon-partial');
    await fail(page, '#meaningful qa-svg-icon');
    await expect(page.locator('#meaningful')).toHaveAttribute('data-icon-status', 'fallback');
    await fail(page, '#meaningful qa-css-icon');
    await expect(page.locator('#meaningful')).toHaveAttribute('data-icon-status', 'unavailable');
    await expect(page.locator('#meaningful .fallback')).toHaveText('Add row');
    expect(await page.evaluate(() => window.iconQA.diagnostics().map((d) => d.fallback))).toEqual([
        'default',
        'none',
    ]);
    await page.evaluate(() => window.iconQA.requested.set('edit'));
    await expect(page.locator('#meaningful')).toHaveAttribute('data-icon-status', 'ready');
    await page.evaluate(() => window.iconQA.requested.set('save'));
    await expect(page.locator('#meaningful qa-svg-icon')).toHaveCount(1);
    await activate(page, 'icon-shared');
    await page.locator('#meaningful qa-svg-icon').evaluate((el) => (window.sharedIcon = el));
    await page.evaluate(() => window.iconQA.requested.set('edit'));
    await expect
        .poll(() =>
            page.locator('#meaningful qa-svg-icon').evaluate((el) => el.renderer.context().name),
        )
        .toBe('edit');
    expect(
        await page.locator('#meaningful qa-svg-icon').evaluate((el) => el === window.sharedIcon),
    ).toBe(true);
    const count = await page.evaluate(() => window.iconQA.diagnostics().length);
    await page.locator('#meaningful qa-svg-icon').evaluate((el) => {
        el.renderer.unavailable.emit();
        window.iconQA.theme.activate('default');
    });
    await expect(page.locator('#meaningful aur-default-icon')).toHaveCount(1);
    expect(await page.evaluate(() => window.iconQA.diagnostics().length)).toBe(count);
    await activate(page, 'icon-partial');
    await page.evaluate(() => window.iconQA.requested.set('save'));
    await fail(page, '#decorative qa-svg-icon');
    await fail(page, '#decorative qa-css-icon');
    await expect(page.locator('#decorative')).toHaveAttribute('data-icon-status', 'unavailable');
    await expect(page.locator('#decorative .fallback')).toHaveCount(0);
    await activate(page, 'icon-css-shape');
    await expect(page.locator('#meaningful qa-css-icon')).toHaveCount(1);
    const beforeSharedFailure = await page.evaluate(() => window.iconQA.diagnostics().length);
    await fail(page, '#meaningful qa-css-icon');
    await expect(page.locator('#meaningful')).toHaveAttribute('data-icon-status', 'unavailable');
    expect(await page.evaluate(() => window.iconQA.diagnostics().length)).toBe(
        beforeSharedFailure + 1,
    );
    expect(await page.evaluate(() => window.iconQA.diagnostics().at(-1))).toEqual({
        name: 'save',
        failedTheme: 'icon-css-shape',
        fallback: 'none',
    });
    expect(await page.evaluate(() => window.iconQA.diagnostics().every(Object.isFrozen))).toBe(
        true,
    );
    await expect(page.locator('#decorative')).toHaveAttribute('data-icon-status', 'ready');
    await activate(page, 'default');
    await expect(page.locator('#meaningful')).toHaveAttribute('data-icon-status', 'unavailable');
});

test('official themes keep the historical visual presentation without introducing icon consumers', async ({
    page,
}, info) => {
    test.skip(
        info.project.name !== 'desktop',
        'Numerical comparisons include both viewport sets once.',
    );
    const evidence = [];
    for (const viewport of ['desktop', 'mobile'])
        for (const theme of ['default', 'alternative', 'cyberpunk', 'vintage', 'high-contrast'])
            for (const capture of ['viewport', 'full-page']) {
                const bytes = [
                    `/artifacts/icons/before/${viewport}/${theme}/${capture}.png`,
                    `/artifacts/testbed/optional-themes/${viewport}/${theme}/${capture}.png`,
                ].map((p) => 'data:image/png;base64,' + readFileSync(p).toString('base64'));
                const result = await page.evaluate(async (sources) => {
                    const images = await Promise.all(
                        sources.map(
                            (src) =>
                                new Promise((resolve) => {
                                    const i = new Image();
                                    i.onload = () => resolve(i);
                                    i.src = src;
                                }),
                        ),
                    );
                    const shapes = images.map((i) => [i.width, i.height]);
                    if (JSON.stringify(shapes[0]) !== JSON.stringify(shapes[1]))
                        return { shapes, comparable: false };
                    const pixels = images.map((i) => {
                        const c = document.createElement('canvas');
                        c.width = i.width;
                        c.height = i.height;
                        const x = c.getContext('2d');
                        x.drawImage(i, 0, 0);
                        return x.getImageData(0, 0, c.width, c.height).data;
                    });
                    let changedPixels = 0,
                        maximumDelta = 0;
                    for (let i = 0; i < pixels[0].length; i += 4) {
                        let delta = 0;
                        for (let k = 0; k < 4; k++)
                            delta = Math.max(delta, Math.abs(pixels[0][i + k] - pixels[1][i + k]));
                        if (delta) {
                            changedPixels++;
                            maximumDelta = Math.max(maximumDelta, delta);
                        }
                    }
                    return { shapes, comparable: true, changedPixels, maximumDelta };
                }, bytes);
                evidence.push({ viewport, theme, capture, ...result });
                expect(result.comparable).toBe(true);
                expect(result.changedPixels).toBeLessThanOrEqual(1);
                expect(result.maximumDelta).toBeLessThanOrEqual(1);
            }
    writeFileSync(
        '/artifacts/icons/official-visual-comparison.json',
        JSON.stringify(evidence, null, 2),
    );
});
