import { openDefaultNavigation } from './default-navigation.mjs';
import { test as base, expect } from '@playwright/test';
import { mkdirSync, writeFileSync } from 'node:fs';
const test = base.extend({
    errors: [
        async ({ page }, use) => {
            const errors = [];
            page.on('pageerror', (error) => errors.push(error.message));
            page.on('console', (message) => {
                if (message.type() === 'error') errors.push(message.text());
            });
            page.on('requestfailed', (request) =>
                errors.push(`${request.url()}: ${request.failure()?.errorText}`),
            );
            page.on('response', (response) => {
                if (response.status() >= 400) errors.push(`${response.status()} ${response.url()}`);
            });
            await use(errors);
            expect(errors).toEqual([]);
        },
        { auto: true },
    ],
});
const start = async (page, mode) => {
    await page.goto(`/default-theme/?scenario=navigation&mode=${mode}`);
    await expect(page.getByRole('heading', { name: 'Neutral link activation QA' })).toBeVisible();
    await openDefaultNavigation(page);
    await page.evaluate(() => {
        window.navigationDocument = document;
        window.navigationNode = document.getElementById('navigation-draft');
    });
};
const count = (page, value) =>
    expect(page.getByTestId('navigation-count')).toHaveText(String(value));

test('native, observing and late callbacks retain ordinary href behavior', async ({ page }) => {
    for (const mode of ['native', 'observe', 'late']) {
        await start(page, mode);
        await page.getByLabel('Navigation draft').fill('Exact unsaved state');
        await page.getByRole('link', { name: 'Fragment link', exact: true }).click();
        await expect(page).toHaveURL(/#native-fragment$/);
        await count(page, mode === 'native' ? 0 : 1);
        await expect(page.getByTestId('link-cancelled')).toHaveText('false');
        await expect(page.getByTestId('action-count')).toHaveText('0');
        expect(await page.evaluate(() => window.navigationDocument === document)).toBe(true);
        // A query link is a real document navigation when not cancelled, with no library reload.
        const response = page.waitForNavigation();
        await page.getByRole('link', { name: 'Internal query link' }).click();
        await response;
        await expect(page).toHaveURL(/destination=first#native-fragment$/);
        expect(await page.evaluate(() => window.navigationDocument === undefined)).toBe(true);
    }
});

test('consumer SPA policy owns history, Enter, cancellation and unsaved state', async ({
    page,
}) => {
    await start(page, 'spa');
    const initial = page.url();
    await page.getByLabel('Navigation draft').fill('9223372036854775807 unsaved');
    const link = page.getByRole('link', { name: 'Internal query link' });
    await link.click();
    await count(page, 1);
    await expect(page.getByTestId('link-cancelled')).toHaveText('true');
    await expect(page).toHaveURL(/destination=first#native-fragment$/);
    expect(
        await page.evaluate(
            () =>
                window.navigationDocument === document &&
                window.navigationNode === document.getElementById('navigation-draft'),
        ),
    ).toBe(true);
    await page.goBack();
    await expect(page).toHaveURL(initial);
    await expect(page.getByTestId('navigation-route')).toHaveText(initial);
    await page.goForward();
    await expect(page).toHaveURL(/destination=first#native-fragment$/);
    await expect(page.getByTestId('navigation-route')).toHaveText(page.url());
    await link.focus();
    await page.keyboard.press('Enter');
    await count(page, 2);
    await expect(page.getByTestId('action-count')).toHaveText('0');
    await expect(page.getByLabel('Navigation draft')).toHaveValue('9223372036854775807 unsaved');
    await start(page, 'reject');
    const rejected = page.url();
    await page.getByRole('link', { name: 'Internal query link' }).click();
    await count(page, 1);
    await expect(page).toHaveURL(rejected);
    await expect(page.getByTestId('link-cancelled')).toHaveText('true');
    expect(await page.evaluate(() => window.navigationDocument === document)).toBe(true);
});

test('modified clicks, auxiliary/context gestures, target and download remain native', async ({
    page,
    context,
}, info) => {
    await start(page, 'spa');
    const gestures = [];
    // Observe DOM cancellation after the component handler, without changing browser defaults.
    const link = page.getByRole('link', { name: 'Fragment link', exact: true });
    await link.evaluate((anchor) => {
        window.nativeGestures = [];
        for (const type of ['click', 'auxclick', 'contextmenu'])
            anchor.addEventListener(type, (event) => {
                window.nativeGestures.push({
                    type,
                    button: event.button,
                    prevented: event.defaultPrevented,
                });
            });
    });
    for (const modifier of ['Control', 'Meta', 'Shift', 'Alt']) {
        await link.click({ modifiers: [modifier] });
        await count(page, 0);
        gestures.push({ modifier, url: page.url() });
        for (const popup of context.pages().filter((candidate) => candidate !== page))
            await popup.close();
    }
    await link.click({ button: 'middle' });
    await link.click({ button: 'right' });
    await page.keyboard.press('Escape');
    await count(page, 0);
    const events = await page.evaluate(() => window.nativeGestures);
    expect(events.some((event) => event.type === 'auxclick' && event.button === 1)).toBe(true);
    expect(events.some((event) => event.type === 'contextmenu')).toBe(true);
    expect(events.every((event) => !event.prevented)).toBe(true);
    for (const popup of context.pages().filter((candidate) => candidate !== page))
        await popup.close();
    await openDefaultNavigation(page);
    const popupPromise = page.waitForEvent('popup');
    await page.getByRole('link', { name: 'New tab link' }).click();
    const popup = await popupPromise;
    await popup.waitForLoadState();
    expect(popup.url()).toContain('mode=native');
    await popup.close();
    await openDefaultNavigation(page);
    const downloadPromise = page.waitForEvent('download');
    await page.getByRole('link', { name: 'Download file' }).click();
    expect((await downloadPromise).suggestedFilename()).toBe('navigation.txt');
    await count(page, 0);
    await expect(page.getByTestId('action-count')).toHaveText('0');
    const directory = `/artifacts/testbed/navigation/${info.project.name}`;
    mkdirSync(directory, { recursive: true });
    writeFileSync(
        `${directory}/native-gestures.json`,
        JSON.stringify(
            {
                gestures,
                events,
                platform: 'Linux Chromium; Meta modifier exercised, not physical macOS',
            },
            null,
            2,
        ),
    );
});

test('ordered hierarchy, current/disabled entries, actions and keyboard semantics stay distinct', async ({
    page,
}) => {
    await start(page, 'spa');
    const nav = page.getByRole('navigation', { name: 'Application sections' });
    await expect(nav).toHaveCount(1);
    await expect(nav.getByRole('link')).toHaveText([
        'Current page',
        'Internal query link',
        'Fragment link',
        'External link',
        'New tab link',
        'Download file',
    ]);
    const current = nav.getByRole('link', { name: 'Current page' });
    await expect(current).toHaveAttribute('aria-current', 'page');
    await expect(nav.getByText('Navigation group', { exact: true })).not.toHaveAttribute('href');
    const disabled = nav.getByText('Disabled link', { exact: true });
    await expect(disabled).toHaveAttribute('aria-disabled', 'true');
    const initial = page.url();
    await disabled.click();
    await expect(page).toHaveURL(initial);
    await current.focus();
    await page.keyboard.press('Tab');
    await expect(nav.getByRole('link', { name: 'Internal query link' })).toBeFocused();
    await page.keyboard.press('Shift+Tab');
    await expect(current).toBeFocused();
    await nav.getByRole('button', { name: 'Consumer action' }).focus();
    await page.keyboard.press('Enter');
    await expect(page.getByTestId('action-count')).toHaveText('1');
    await count(page, 0);
});

test('High Contrast navigation uses scoped tokens without changing link or action semantics', async ({
    page,
}) => {
    await start(page, 'spa');
    const owner = page.locator('qa-testbed');
    const shell = page.locator('aur-theme-shell');
    const nav = page.getByRole('navigation');
    const ordinary = nav.getByRole('link', { name: 'Fragment link', exact: true });
    const current = nav.getByRole('link', { name: 'Current page', exact: true });
    const action = nav.getByRole('button', { name: 'Consumer action' });
    const disabled = nav.getByText('Disabled link', { exact: true });
    await shell.locator('#native-fragment').evaluate((heading) => {
        const link = document.createElement('a');
        link.id = 'consumer-link';
        link.href = '#native-fragment';
        link.textContent = 'Consumer link';
        heading.after(link);
    });
    const consumer = shell.locator('#consumer-link');
    const read = (locator) =>
        locator.evaluate((node) => {
            const css = getComputedStyle(node);
            return [css.textDecorationLine, css.fontWeight];
        });
    const consumerBefore = await read(consumer);
    const actionBefore = await read(action);
    const ordinaryBefore = await read(ordinary);
    const currentBefore = await read(current);
    const activate = async (id) => {
        await page.locator(`[data-navigation-theme="${id}"]`).evaluate((button) => button.click());
        await expect(page.getByTestId('navigation-theme')).toHaveText(id);
        await openDefaultNavigation(page);
    };
    await expect(ordinary).toHaveCSS('text-decoration-line', 'none');
    await activate('high-contrast');
    await expect(ordinary).toHaveCSS('text-decoration-line', 'underline');
    await expect(ordinary).toHaveCSS('font-weight', '700');
    await expect(current).toHaveCSS('text-decoration-line', 'underline');
    await expect(current).toHaveCSS('font-weight', '700');
    await expect(current).toHaveAttribute('aria-current', 'page');
    await expect(disabled).toHaveAttribute('aria-disabled', 'true');
    await expect(disabled).not.toHaveAttribute('href');
    expect(await read(action)).toEqual(actionBefore);
    expect(await read(consumer)).toEqual(consumerBefore);
    await owner.evaluate((node) => {
        node.style.setProperty('--aur-navigation-link-decoration', 'overline');
        node.style.setProperty('--aur-navigation-link-weight', '500');
    });
    await expect(ordinary).toHaveCSS('text-decoration-line', 'overline');
    await expect(ordinary).toHaveCSS('font-weight', '500');
    await expect(current).toHaveCSS('text-decoration-line', 'overline');
    await expect(current).toHaveCSS('font-weight', '700');
    await ordinary.evaluate((node) => {
        node.style.setProperty('--aur-navigation-link-weight', '600');
    });
    await expect(ordinary).toHaveCSS('font-weight', '600');
    await expect(nav.getByRole('link', { name: 'External link' })).toHaveCSS('font-weight', '500');
    expect(await read(action)).toEqual(actionBefore);
    expect(await read(consumer)).toEqual(consumerBefore);
    await ordinary.evaluate((node) => node.style.removeProperty('--aur-navigation-link-weight'));
    await owner.evaluate((node) => {
        node.style.removeProperty('--aur-navigation-link-decoration');
        node.style.removeProperty('--aur-navigation-link-weight');
    });
    await expect(ordinary).toHaveCSS('font-weight', '700');
    await ordinary.focus();
    await page.keyboard.press('Enter');
    await count(page, 1);
    await expect(page.getByTestId('action-count')).toHaveText('0');
    await action.focus();
    await page.keyboard.press('Enter');
    await expect(page.getByTestId('action-count')).toHaveText('1');
    await count(page, 1);
    await activate('default');
    await expect.poll(() => read(ordinary)).toEqual(ordinaryBefore);
    await expect.poll(() => read(current)).toEqual(currentBefore);
    expect(await read(action)).toEqual(actionBefore);
    expect(await read(consumer)).toEqual(consumerBefore);
});

test('all five packaged themes forward one link request without losing owned state or focus', async ({
    page,
}, info) => {
    await start(page, 'spa');
    const draft = page.getByLabel('Navigation draft');
    await draft.fill('Application-owned exact edit');
    let expected = 0;
    for (const theme of [
        'default',
        'alternative',
        'cyberpunk',
        'vintage',
        'high-contrast',
        'default',
        'cyberpunk',
        'high-contrast',
        'default',
    ]) {
        await draft.focus();
        await page
            .locator(`[data-navigation-theme="${theme}"]`)
            .evaluate((button) => button.click());
        await expect(page.getByTestId('navigation-theme')).toHaveText(theme);
        await expect(draft).toBeFocused();
        await expect(draft).toHaveValue('Application-owned exact edit');
        await expect(page.getByTestId('navigation-draft-state')).toHaveText(
            'Application-owned exact edit',
        );
        await openDefaultNavigation(page);
        await expect(page.getByRole('navigation')).toHaveCount(1);
        if (theme === 'vintage') await page.locator('aur-vintage-navigation summary').click();
        await page.getByRole('link', { name: 'Internal query link' }).click();
        await count(page, ++expected);
        await expect(page.getByTestId('action-count')).toHaveText('0');
        expect(
            await page.evaluate(
                () =>
                    window.navigationDocument === document &&
                    window.navigationNode === document.getElementById('navigation-draft'),
            ),
        ).toBe(true);
    }
    const directory = `/artifacts/testbed/navigation/${info.project.name}`;
    mkdirSync(directory, { recursive: true });
    await page.screenshot({ path: `${directory}/consumer.png`, fullPage: true });
});

test('external links are native unless explicitly cancelled by the consumer', async ({ page }) => {
    await start(page, 'reject');
    const initial = page.url();
    await page.getByRole('link', { name: 'External link' }).click();
    await count(page, 1);
    await expect(page).toHaveURL(initial);
    await expect(page.getByTestId('link-last')).toHaveText(
        JSON.stringify({
            itemId: 'external',
            href: 'https://external.example/landing?query=exact#end',
        }),
    );
    await start(page, 'observe');
    // A deterministic HTTP destination; the runtime/navigation engine is not mocked.
    await page.route('https://external.example/**', (route) =>
        route.fulfill({ contentType: 'text/html', body: '<h1>External destination</h1>' }),
    );
    await page.getByRole('link', { name: 'External link' }).click();
    await expect(page).toHaveURL('https://external.example/landing?query=exact#end');
    await expect(page.getByRole('heading', { name: 'External destination' })).toBeVisible();
});

for (const [id, label] of [
    ['default', 'Default'],
    ['alternative', 'Alternative'],
])
    test(`${label} compact navigation is a native keyboard disclosure`, async ({ page }, info) => {
        await page.goto('/default-theme/?scenario=navigation&mode=spa');
        await expect(
            page.getByRole('heading', { name: 'Neutral link activation QA' }),
        ).toBeVisible();
        if (id !== 'default') {
            await page.locator(`[data-navigation-theme="${id}"]`).click();
            await expect(page.getByTestId('navigation-theme')).toHaveText(id);
        }
        await expect(page.locator('aur-theme-shell')).toHaveClass(`theme-${id}`);
        const toggle = page.locator('aur-default-shell .aur-default-navigation-toggle');
        const nav = page.locator('aur-default-shell aur-default-navigation nav');
        if (info.project.name === 'mobile') {
            await expect(toggle).toBeVisible();
            await expect(nav).toBeHidden();
            await toggle.focus();
            await toggle.press('Enter');
            await expect(nav).toBeVisible();
            const link = nav.getByRole('link', { name: 'Internal query link' });
            await link.focus();
            await link.press('Escape');
            await expect(nav).toBeHidden();
            await expect(toggle).toBeFocused();
            await toggle.press('Space');
            await expect(nav).toBeVisible();
            await toggle.press('Space');
            await expect(nav).toBeHidden();
            await toggle.press('Enter');
            await expect(nav).toBeVisible();

            const compactViewport = page.viewportSize();
            await page.setViewportSize({ width: 900, height: compactViewport.height });
            await expect(toggle).toBeHidden();
            await expect(nav).toBeVisible();
            await page.setViewportSize(compactViewport);
            await expect(toggle).toBeVisible();
            await expect(nav).toBeVisible();

            await toggle.press('Space');
            await expect(nav).toBeHidden();
            await page.setViewportSize({ width: 900, height: compactViewport.height });
            await expect(toggle).toBeHidden();
            await expect(nav).toBeVisible();
            await page.setViewportSize(compactViewport);
            await expect(toggle).toBeVisible();
            await expect(nav).toBeHidden();
        } else {
            await expect(toggle).toBeHidden();
            await expect(nav).toBeVisible();
        }
        expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
            true,
        );
    });

test('Cyberpunk circular navigation follows committed current state, retains focus and native intents', async ({
    page,
}) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/default-theme/?scenario=navigation&mode=rotate');
    await page.locator('[data-navigation-theme="cyberpunk"]').click();
    await expect(page.getByTestId('navigation-theme')).toHaveText('cyberpunk');
    await openDefaultNavigation(page);
    const rail = page.locator('.aur-cyberpunk-nav-rail');
    const order = () =>
        rail.locator(':scope > li').evaluateAll((nodes) => nodes.map((node) => node.dataset.navId));
    await expect.poll(order).toEqual(['one', 'two', 'three', 'four', 'action']);
    const third = rail.getByRole('link', { name: 'Module three', exact: true });
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await third.focus();
    await page.keyboard.press('Enter');
    await expect.poll(order).toEqual(['three', 'four', 'action', 'one', 'two']);
    await expect(third).toBeFocused();
    await expect(third).toHaveAttribute('aria-current', 'page');
    await expect(page.getByTestId('navigation-count')).toHaveText('1');
    // Record a running Web Animation during the next committed rotation.
    await rail.evaluate((el) => {
        const original = Element.prototype.animate;
        window.cyberpunkAnimations = 0;
        Element.prototype.animate = function (...args) {
            if (el.contains(this)) window.cyberpunkAnimations++;
            return original.apply(this, args);
        };
    });
    await rail.getByRole('link', { name: 'Module four', exact: true }).click();
    await expect.poll(order).toEqual(['four', 'action', 'one', 'two', 'three']);
    await expect.poll(() => page.evaluate(() => window.cyberpunkAnimations)).toBeGreaterThan(0);
    await expect(page.getByTestId('navigation-count')).toHaveText('2');
    await page.emulateMedia({ reducedMotion: 'reduce' });
    const before = await page.evaluate(() => window.cyberpunkAnimations);
    await rail.getByRole('link', { name: 'Module two', exact: true }).click();
    await expect.poll(order).toEqual(['two', 'three', 'four', 'action', 'one']);
    expect(await page.evaluate(() => window.cyberpunkAnimations)).toBe(before);
    await rail.getByRole('button', { name: 'Consumer action', exact: true }).click();
    await expect(page.getByTestId('action-count')).toHaveText('1');
    await expect(page.getByTestId('navigation-count')).toHaveText('3');
    await expect.poll(order).toEqual(['two', 'three', 'four', 'action', 'one']);
    await page.setViewportSize({ width: 390, height: 844 });
    const toggle = page.locator('.aur-cyberpunk-navigation-toggle');
    // Wait for the responsive disclosure to settle before interacting with it.
    await expect(toggle).toBeVisible();
    await expect(rail).toBeHidden();
    await toggle.click();
    await expect(rail).toBeVisible();
    const current = rail.getByRole('link', { name: 'Module two', exact: true });
    await current.focus();
    await expect(current).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(toggle).toBeFocused();
    await expect(rail).not.toBeVisible();
    await page.keyboard.press('Space');
    await expect(rail).toBeVisible();
    await rail.getByRole('link', { name: 'Module one', exact: true }).focus();
    await page.keyboard.press('Enter');
    await expect.poll(order).toEqual(['one', 'two', 'three', 'four', 'action']);
    await expect(toggle).toBeFocused();
    await expect(rail).not.toBeVisible();
});

test('HAL NR/1 native menu disclosures preserve keyboard, link and action semantics', async ({
    page,
}) => {
    await start(page, 'spa');
    await page.locator('[data-navigation-theme="vintage"]').click();
    await expect(page.getByTestId('navigation-theme')).toHaveText('vintage');
    const nav = page.locator('aur-vintage-navigation');
    const group = nav.locator('summary').filter({ hasText: 'Navigation group' });
    const branch = group.locator('..');
    const link = nav.getByRole('link', { name: 'Internal query link' });
    const action = nav.getByRole('button', { name: 'Consumer action' });
    await expect(branch).toHaveJSProperty('open', false);
    await expect(link).toBeHidden();
    await group.focus();
    await page.keyboard.press('Enter');
    await expect(branch).toHaveJSProperty('open', true);
    await page.keyboard.press('Tab');
    await expect(link).toBeFocused();
    await page.keyboard.press('Enter');
    await count(page, 1);
    await expect(page.getByTestId('link-cancelled')).toHaveText('true');
    await expect(page.getByTestId('action-count')).toHaveText('0');
    await expect(nav.getByText('Disabled link', { exact: true })).toHaveAttribute(
        'aria-disabled',
        'true',
    );
    await expect(nav.getByRole('link', { name: 'Disabled link' })).toHaveCount(0);
    await expect(nav.getByRole('link', { name: 'Current page' })).toHaveAttribute(
        'aria-current',
        'page',
    );
    await action.focus();
    await page.keyboard.press('Enter');
    await expect(page.getByTestId('action-count')).toHaveText('1');
    await count(page, 1);
    await page.keyboard.press('Escape');
    await expect(branch).toHaveJSProperty('open', false);
    await expect(group).toBeFocused();
    await expect(action).toBeHidden();
    await group.click();
    await expect(branch).toHaveJSProperty('open', true);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
        true,
    );
    await group.click();
    await expect(branch).toHaveJSProperty('open', false);
});
