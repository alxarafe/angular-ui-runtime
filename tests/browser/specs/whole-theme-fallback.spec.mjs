import { test, expect } from '@playwright/test';

const whole = 'whole-conformance-external';
const fields = [
    'BOOLEAN',
    'STRING',
    'TEXT',
    'INTEGER',
    'DECIMAL',
    'UUID',
    'DATE',
    'TIME',
    'DATETIME',
    'ENUM',
    'BINARY',
].map((key) => 'field.' + key);
const frames = ['form', 'listGrid', 'detailGrid'];
const ports = [
    ...frames,
    'presence',
    'menu',
    'menuOverflow',
    'formActions',
    'formGroup',
    'formSection',
    'formTabs',
    'formBody',
    'listQuery',
    'listPagination',
    'listGridBody',
    'detailRowActions',
    'detailCollectionActions',
    'detailGridBody',
    'feedbackMessages',
    'feedbackSummary',
    'formText',
];
const read = async (page, id) => JSON.parse(await page.getByTestId(id).textContent());
const button = (owner, name) => owner.getByRole('button', { name, exact: true });
const scalar = (page) => page.locator('#artifact-INTEGER');
const raw = (page) => page.locator('#external-field-INTEGER');
const flag = (page) => page.locator('#whole-control-form-flag');
const list = (page) => page.getByTestId('combined-list').locator('aur-list-grid').first();
const placed = (page) => page.getByRole('navigation', { name: 'Placed menu', exact: true });
const summary = (page) => page.getByTestId('combined-feedback').locator('aur-feedback-summary');
const cell = (page) =>
    page.getByTestId('combined-feedback').getByRole('textbox', { name: /^Editable cell/ });
const same = async (locator, handle) =>
    expect(await locator.evaluate((node, old) => node === old, handle)).toBe(true);
const activate = (page, variant) =>
    button(page, variant === whole ? 'Whole external theme' : 'whole-fallback-' + variant).evaluate(
        (node) => node.click(),
    );
const snapshot = async (page) =>
    Object.fromEntries(
        await Promise.all(
            [
                'artifact-values',
                'artifact-events',
                'editor-conformance-inputs',
                'editor-conformance-events',
                'editor-conformance-pages',
                'frame-input',
                'frame-edits',
                'frame-changes',
                'frame-actions',
                'component-selections',
                'component-links',
                'list-state',
                'list-events',
                'grid-data',
                'grid-event',
                'feedback-state',
                'feedback-events',
                'whole-control-events',
            ].map(async (id) => [id, await page.getByTestId(id).textContent()]),
        ),
    );

// Expected omissions are defined by the acceptance scenario, not the registration under test.
function expected(variant, icons) {
    const entries = (keys, omitted, neutral = []) =>
        Object.fromEntries(
            keys.map((key) => [
                key,
                omitted.includes(key)
                    ? neutral.includes(key)
                        ? 'neutral'
                        : 'default'
                    : 'external',
            ]),
        );
    const artifacts = ['shell', 'navigation', 'panel', 'field.PASSWORD', ...fields];
    const editors = [...fields, 'choice-selector', 'optional-control'];
    const unavailable = ['icons-controls', 'mixed'].includes(variant);
    return {
        theme: variant === whole ? whole : 'whole-fallback-' + variant,
        artifacts: entries(
            artifacts,
            variant === 'artifacts' ? artifacts : variant === 'mixed' ? ['field.INTEGER'] : [],
        ),
        editors: entries(
            editors,
            variant === 'editors' ? editors : variant === 'mixed' ? ['field.INTEGER'] : [],
        ),
        components: entries(
            ports,
            variant === 'components'
                ? ports
                : variant === 'mixed'
                  ? ['menu', 'listPagination', 'feedbackSummary']
                  : [],
            frames,
        ),
        icons: entries(
            icons,
            variant === 'icons-controls' ? icons : variant === 'mixed' ? ['save'] : [],
        ),
        controls: {
            'conformance-flag': { source: 'external', control: 'conformance-flag' },
            'form-flag': unavailable
                ? { source: 'unavailable', control: null }
                : { source: 'external', control: 'form-flag' },
            numeric: { source: 'external', control: 'numeric' },
            rating: { source: 'external', control: 'numeric' },
        },
    };
}
async function resolution(page, variant, icons) {
    await expect
        .poll(() => read(page, 'whole-fallback-resolution'))
        .toEqual(expected(variant, icons));
}
async function initial(page) {
    await expect(page.getByTestId('whole-fallback-resolution')).toContainText(whole);
    await expect(
        page.getByTestId('whole-icons').locator('aur-icon[data-icon-status="ready"]'),
    ).toHaveCount(53);
    const icons = await page
        .getByTestId('whole-icons')
        .locator('[data-qa-icon]')
        .evaluateAll((nodes) => nodes.map((node) => node.dataset.qaIcon));
    expect(icons).toHaveLength(53);
    expect(new Set(icons).size).toBe(53);
    await resolution(page, whole, icons);
    return icons;
}

for (const provider of ['advanced', 'facade']) {
    test.describe(provider, () => {
        const faults = new WeakMap();
        test.beforeEach(async ({ page }) => {
            const errors = [];
            faults.set(page, errors);
            page.on('pageerror', (error) => errors.push(error.message));
            page.on('console', (message) => {
                if (message.type() === 'error') errors.push(message.text());
            });
            await page.goto(
                '/default-theme/?scenario=whole-theme-conformance&aggregate-feedback=1&summary-probes=1' +
                    (provider === 'facade' ? '&facade=1' : ''),
            );
        });
        test.afterEach(async ({ page }) => expect(faults.get(page)).toEqual([]));

        test('artifact and editor omissions resolve independently and retain exact consumer state', async ({
            page,
        }) => {
            const icons = await initial(page);
            const value = '18446744073709551616';
            const draft = '-00018446744073709551617e-';
            await scalar(page).fill(value);
            await raw(page).fill(draft);
            await expect.poll(() => read(page, 'editor-conformance-events')).toHaveLength(1);
            await expect.poll(() => read(page, 'artifact-events')).toHaveLength(1);
            const before = await snapshot(page);
            const originalRaw = await raw(page).elementHandle();
            const originalScalar = await scalar(page).elementHandle();
            await raw(page).focus();
            await activate(page, 'artifacts');
            await resolution(page, 'artifacts', icons);
            await expect(
                page.getByTestId('whole-artifacts').locator('aur-default-shell'),
            ).toHaveCount(1);
            await expect(
                page.getByTestId('whole-artifacts').locator('qa-conformance-shell'),
            ).toHaveCount(0);
            await expect(scalar(page)).toHaveValue(value);
            await expect(raw(page)).toBeFocused();
            await same(raw(page), originalRaw);
            expect(await originalScalar.evaluate((node) => node.isConnected)).toBe(false);
            expect(await snapshot(page)).toEqual(before);
            await activate(page, whole);
            await resolution(page, whole, icons);
            await same(raw(page), originalRaw);
            await expect(raw(page)).toBeFocused();
            await activate(page, 'editors');
            await resolution(page, 'editors', icons);
            await expect(
                page.getByTestId('whole-editors').locator('qa-conformance-editor'),
            ).toHaveCount(0);
            await expect(
                page.getByTestId('whole-editors').locator('aur-editor-value-presentation'),
            ).toHaveCount(13);
            await expect(raw(page)).toHaveValue(draft);
            await expect(raw(page)).toBeFocused();
            expect(await originalRaw.evaluate((node) => node.isConnected)).toBe(false);
            await activate(page, whole);
            await resolution(page, whole, icons);
            await expect(raw(page)).toBeFocused();
            await button(page.getByTestId('whole-editors'), 'Replay observation').click();
            await expect(page.getByTestId('editor-conformance-replay')).toHaveText('false');
            expect(await snapshot(page)).toEqual(before);
            await raw(page).fill('18446744073709551618e-');
            await expect.poll(() => read(page, 'editor-conformance-events')).toHaveLength(2);
            await expect(scalar(page)).toHaveValue(value);
        });

        test('all component omissions retain slots and editors and retire captured intents', async ({
            page,
        }) => {
            const icons = await initial(page);
            const slot = page
                .getByTestId('whole-frames')
                .getByLabel('Frame-owned draft', { exact: true });
            await slot.fill('Consumer-owned unsaved draft');
            const menu = placed(page);
            await button(menu, 'Placed group').click();
            await button(menu, 'Capture external menu').click();
            await button(page, 'More menus').click();
            await button(page, 'Capture external overflow').click();
            await button(list(page), 'Capture pagination callback').click();
            await summary(page)
                .getByRole('button', { name: /Cell failure one/ })
                .click();
            await expect(cell(page)).toBeFocused();
            await expect
                .poll(async () => (await read(page, 'feedback-events')).results)
                .toEqual([true]);
            await button(summary(page), 'Capture summary request').click();
            await cell(page).focus();
            const oldCell = await cell(page).elementHandle();
            const oldSlot = await slot.elementHandle();
            const before = await snapshot(page);
            for (const variant of ['components', whole]) {
                await activate(page, variant);
                await resolution(page, variant, icons);
                const external = variant === whole;
                await expect(page.getByTestId('external-menu')).toHaveCount(external ? 2 : 0);
                await expect(page.getByTestId('external-overflow')).toHaveCount(external ? 1 : 0);
                await expect(list(page).locator('qa-external-list-pagination')).toHaveCount(
                    external ? 1 : 0,
                );
                await expect(summary(page).locator('[data-qa-summary]')).toHaveCount(
                    external ? 1 : 0,
                );
                await expect(button(page, 'More menus')).toHaveAttribute('aria-expanded', 'true');
                await expect(button(placed(page), 'Placed action')).toBeVisible();
                await expect(cell(page)).toBeFocused();
                await same(cell(page), oldCell);
                await same(slot, oldSlot);
                await expect(slot).toHaveValue('Consumer-owned unsaved draft');
                for (const name of ['Replay menu', 'Replay overflow']) {
                    await button(page, name).evaluate((node) => node.click());
                    await expect(page.getByTestId('component-replay')).toHaveText('false');
                }
                expect(await page.evaluate(() => window.__qaListPage('next'))).toBe(false);
                await button(
                    page.getByTestId('combined-feedback'),
                    'Replay captured request',
                ).evaluate((node) => node.click());
                await expect(page.getByTestId('summary-replay')).toHaveText(
                    external ? '2:false' : '1:false',
                );
                expect(await snapshot(page)).toEqual(before);
            }
            await button(placed(page), 'Placed action').click();
            await expect
                .poll(() => read(page, 'component-selections'))
                .toEqual([{ menuId: 'placed', itemId: 'action' }]);
            await button(list(page), 'Next page').click();
            await expect
                .poll(async () => (await read(page, 'list-events')).pages)
                .toEqual([{ direction: 'next', offset: 2, pageSize: 2 }]);
        });

        test('icon omission and unavailable optional renderer have distinct intentional fallback semantics', async ({
            page,
        }) => {
            const icons = await initial(page);
            const exact = raw(page);
            await exact.fill('  exact retained draft  ');
            await expect.poll(() => read(page, 'editor-conformance-events')).toHaveLength(1);
            const original = await exact.elementHandle();
            const numeric = page.locator('#whole-control-numeric');
            const oldNumeric = await numeric.elementHandle();
            await flag(page).check();
            await expect.poll(() => read(page, 'whole-control-events')).toHaveLength(1);
            const prior = await snapshot(page);
            await exact.focus();
            await activate(page, 'icons-controls');
            await resolution(page, 'icons-controls', icons);
            await expect(
                page.getByTestId('whole-icons').locator('qa-conformance-icon'),
            ).toHaveCount(0);
            await expect(
                page.getByTestId('whole-icons').locator('aur-icon[data-icon-status="ready"]'),
            ).toHaveCount(53);
            await expect(page.getByTestId('whole-icon-degradations')).toHaveText('0');
            await expect(flag(page)).toHaveJSProperty('tagName', 'SELECT');
            await expect(flag(page)).toHaveValue('0'); // exact boolean true, not the string "true"
            await expect(
                page.getByTestId('whole-controls').locator('[data-scope="control-fallback"]'),
            ).toHaveCount(1);
            await same(exact, original);
            await same(numeric, oldNumeric);
            await expect(exact).toBeFocused();
            expect(await snapshot(page)).toEqual(prior);
            await flag(page).selectOption('1'); // exact boolean false
            await expect
                .poll(() => read(page, 'whole-control-events'))
                .toEqual([
                    {
                        id: 'form-flag',
                        path: [{ kind: 'property', name: 'form-flag' }],
                        input: { kind: 'value', value: true },
                    },
                    {
                        id: 'form-flag',
                        path: [{ kind: 'property', name: 'form-flag' }],
                        input: { kind: 'value', value: false },
                    },
                ]);
            await activate(page, whole);
            await resolution(page, whole, icons);
            await expect(flag(page)).toHaveJSProperty('type', 'checkbox');
            await expect(flag(page)).not.toBeChecked();
            await expect(page.getByTestId('whole-control-scalar')).toHaveText('0');
            await same(numeric, oldNumeric);
            await same(exact, original);
            await expect(exact).toHaveValue('  exact retained draft  ');
            await expect(
                page.getByTestId('whole-icons').locator('qa-conformance-icon'),
            ).toHaveCount(53);
        });

        test('mixed sparse registration falls back only for the omitted keys and restores the complete theme', async ({
            page,
        }) => {
            const icons = await initial(page);
            const other = page.locator('#external-field-DECIMAL');
            await other.fill('9223372036854775808.000000001e-');
            await expect.poll(() => read(page, 'editor-conformance-events')).toHaveLength(1);
            const old = await other.elementHandle();
            const before = await snapshot(page);
            await other.focus();
            await activate(page, 'mixed');
            await resolution(page, 'mixed', icons);
            await expect(
                page.getByTestId('whole-artifacts').locator('qa-conformance-shell'),
            ).toHaveCount(1);
            await expect(
                page.getByTestId('whole-editors').locator('qa-conformance-editor'),
            ).toHaveCount(12);
            await expect(page.getByTestId('external-menu')).toHaveCount(0);
            await expect(page.getByTestId('external-overflow')).toHaveCount(1);
            await expect(list(page).locator('qa-list-body-cards')).toHaveCount(1);
            await expect(list(page).locator('qa-external-list-pagination')).toHaveCount(0);
            await expect(summary(page).locator('[data-qa-summary]')).toHaveCount(0);
            await expect(
                page.getByTestId('whole-icons').locator('qa-conformance-icon'),
            ).toHaveCount(52);
            await expect(flag(page)).toHaveJSProperty('tagName', 'SELECT');
            await same(other, old);
            await expect(other).toBeFocused();
            expect(await snapshot(page)).toEqual(before);
            await activate(page, whole);
            await resolution(page, whole, icons);
            await expect(
                page.getByTestId('whole-editors').locator('qa-conformance-editor'),
            ).toHaveCount(13);
            await expect(page.getByTestId('external-menu')).toHaveCount(2);
            await expect(
                page.getByTestId('whole-icons').locator('qa-conformance-icon'),
            ).toHaveCount(53);
            await same(other, old);
            await expect(other).toBeFocused();
            expect(await snapshot(page)).toEqual(before);
        });
    });
}
