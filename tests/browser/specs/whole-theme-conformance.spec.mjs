import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';

// The token catalogue is shared with the existing installed-package acceptance suite.
const tokens = JSON.parse(readFileSync(new URL('../tokens.json', import.meta.url)));
const theme = 'whole-conformance-external';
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
];
const editorKeys = [...fields.map((key) => 'field.' + key), 'choice-selector', 'optional-control'];
const ports = [
    'form',
    'listGrid',
    'detailGrid',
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
const artifact = (page, key) => page.getByTestId('whole-artifacts').locator('#artifact-' + key);
const editor = (page, key) =>
    page.getByTestId('whole-editors').locator('#external-' + key.replace('.', '-'));
const list = (page) => page.getByTestId('combined-list').locator('aur-list-grid').first();
const raw = (text) => ({ kind: 'raw', text });
const value = (value) => ({ kind: 'value', value });
const path = (name) => [{ kind: 'property', name }];
const edit = (id, input) => ({ id, path: path(id), input });
const faults = new WeakMap();
test.beforeEach(({ page }) => {
    const errors = [];
    faults.set(page, errors);
    page.on('pageerror', (error) => errors.push(error.message));
    page.on('console', (message) => {
        if (message.type() === 'error') errors.push(message.text());
    });
    page.on('request', (request) => {
        if (['fetch', 'xhr'].includes(request.resourceType())) errors.push(request.url());
    });
});
test.afterEach(({ page }) => expect(faults.get(page)).toEqual([]));

async function catalog(page) {
    const result = await read(page, 'whole-resolution');
    expect(result.theme).toBe(theme);
    expect(result.artifacts.map((item) => item.key).sort()).toEqual(
        [
            'shell',
            'navigation',
            'panel',
            'field.PASSWORD',
            ...fields.map((key) => 'field.' + key),
        ].sort(),
    );
    expect(result.editors.map((item) => item.key).sort()).toEqual([...editorKeys].sort());
    expect(result.components.map((item) => item.key).sort()).toEqual([...ports].sort());
    expect(result.artifacts.every((item) => item.own && item.independent)).toBe(true);
    expect(result.editors.every((item) => item.source === 'active' && item.independent)).toBe(true);
    expect(result.components.every((item) => item.own && item.independent)).toBe(true);
    expect(result.icons).toHaveLength(53);
    expect(new Set(result.icons.map((item) => item.key)).size).toBe(53);
    expect(result.icons.every((item) => item.theme === theme && item.independent)).toBe(true);
    expect(
        result.controls
            .map(({ key, control, theme: source, independent }) => ({
                key,
                control,
                source,
                independent,
            }))
            .sort((a, b) => a.key.localeCompare(b.key)),
    ).toEqual([
        { key: 'conformance-flag', control: 'conformance-flag', source: theme, independent: true },
        { key: 'form-flag', control: 'form-flag', source: theme, independent: true },
        { key: 'numeric', control: 'numeric', source: theme, independent: true },
        { key: 'rating', control: 'numeric', source: theme, independent: true },
    ]);
    return result;
}

for (const provider of ['advanced', 'facade']) {
    const url =
        '/default-theme/?scenario=whole-theme-conformance&aggregate-feedback=1&summary-probes=1' +
        (provider === 'facade' ? '&facade=1' : '');
    test(`${provider}: complete external theme owns all public resolutions and mounts their representations`, async ({
        page,
    }) => {
        await page.goto(url);
        await expect(page.getByTestId('whole-resolution')).toContainText(theme);
        const result = await catalog(page);
        const scalar = page.getByTestId('whole-artifacts');
        await expect(scalar.locator('qa-conformance-shell')).toHaveCount(1);
        await expect(scalar.locator('qa-conformance-navigation')).toHaveCount(1);
        await expect(scalar.locator('qa-conformance-panel')).toHaveCount(1);
        for (const key of fields) await expect(artifact(page, key)).toBeVisible();
        for (const selector of [
            'qa-conformance-text',
            'qa-conformance-multiline',
            'qa-conformance-boolean',
            'qa-conformance-choice',
            'qa-conformance-binary',
        ])
            await expect(scalar.locator(selector).first()).toBeAttached();
        await expect(scalar.locator('qa-conformance-text')).toHaveCount(7);
        const controlled = page.getByTestId('whole-editors');
        await expect(controlled.locator('qa-conformance-editor')).toHaveCount(13);
        for (const key of editorKeys)
            await expect(controlled.locator(`[data-editor-key="${key}"]`)).toHaveAttribute(
                'data-channel',
                'lossless',
            );
        for (const selector of [
            'qa-external-form-frame',
            'qa-external-form-body',
            'qa-external-form-tabs',
            'qa-external-form-section',
            'qa-external-form-group',
            'qa-external-form-actions',
            'qa-conformance-list-frame',
            'qa-conformance-detail-frame',
            '[data-testid="host-presence"]',
            '[data-testid="external-menu"]',
            '[data-testid="external-overflow"]',
            'qa-external-list-query',
            'qa-external-list-pagination',
            'qa-list-body-cards',
            '[data-qa-detail-cards]',
            'qa-feedback-messages',
            'qa-conformance-form-text',
            '[data-qa-summary]',
        ])
            await expect(page.locator(selector).first()).toBeAttached();
        const detail = page.getByTestId('combined-grid');
        for (const name of ['Remove Row b', 'Add row to First rows'])
            await expect(
                detail.locator('qa-detail-action-list').filter({ has: button(page, name) }),
            ).toHaveCount(1);
        await expect(page.getByTestId('whole-controls').locator('qa-rating-number')).toHaveCount(1);
        await expect(detail.locator('qa-rating-number').first()).toBeAttached();
        await expect(
            page.getByTestId('whole-controls').locator('qa-conformance-boolean'),
        ).toHaveCount(1);
        await expect(
            page.locator(
                'aur-editor-value-presentation, aur-default-shell, aur-default-navigation, aur-default-panel, aur-default-string, aur-default-number, aur-default-text, aur-default-date, aur-default-time, aur-default-boolean, aur-default-enum, aur-default-binary, qa-rating-stars',
            ),
        ).toHaveCount(0);
        const icons = page.getByTestId('whole-icons');
        await expect(icons.locator('aur-icon[data-icon-status="ready"]')).toHaveCount(53);
        await expect(icons.locator('qa-conformance-icon')).toHaveCount(53);
        expect(
            await icons
                .locator('[data-qa-icon]')
                .evaluateAll((nodes) => nodes.map((node) => node.dataset.qaIcon)),
        ).toEqual(result.icons.map((item) => item.key));
        for (const { key } of result.icons)
            await expect(icons.getByRole('img', { name: key, exact: true })).toHaveCount(1);
        await expect(page.getByTestId('whole-icon-degradations')).toHaveText('0');
    });

    test(`${provider}: whole external theme inherits every token and admits independent application intents`, async ({
        page,
    }) => {
        await page.goto(url);
        await expect(page.getByTestId('whole-resolution')).toContainText(theme);
        await catalog(page);
        const scope = page.getByTestId('whole-theme-scope');
        const names = tokens.map((token) => token.name);
        expect(names).toHaveLength(56);
        expect(new Set(names).size).toBe(56);
        const css = (locator) =>
            locator.evaluate((node, names) => {
                const style = getComputedStyle(node);
                return names.map((name) => style.getPropertyValue(name).trim());
            }, names);
        const inherited = await css(scope);
        expect(names.filter((_, index) => !inherited[index])).toEqual([]);
        expect(await css(artifact(page, 'INTEGER'))).toEqual(inherited);
        expect(await css(editor(page, 'field.INTEGER'))).toEqual(inherited);
        expect(
            await css(page.getByTestId('whole-icons').locator('qa-conformance-icon').first()),
        ).toEqual(inherited);
        const shell = page.getByTestId('whole-artifacts').locator('qa-conformance-shell .shell');
        await expect(shell).toHaveCSS('background-color', 'rgb(239, 246, 241)');
        await expect(artifact(page, 'INTEGER')).toHaveCSS('min-height', '44px');
        await expect(editor(page, 'field.INTEGER')).toHaveCSS('min-height', '44px');
        await scope.evaluate((node) => {
            node.style.setProperty('--aur-background', 'rgb(220, 230, 240)');
            node.style.setProperty('--aur-control-min-height', '52px');
        });
        await expect(shell).toHaveCSS('background-color', 'rgb(220, 230, 240)');
        await expect(artifact(page, 'INTEGER')).toHaveCSS('min-height', '52px');
        await expect(editor(page, 'field.INTEGER')).toHaveCSS('min-height', '52px');
        await scope.evaluate((node) => {
            node.style.removeProperty('--aur-background');
            node.style.removeProperty('--aur-control-min-height');
        });
        await expect(shell).toHaveCSS('background-color', 'rgb(239, 246, 241)');
        await expect(artifact(page, 'INTEGER')).toHaveCSS('min-height', '44px');
        await expect(editor(page, 'field.INTEGER')).toHaveCSS('min-height', '44px');
        const artifactScope = page.getByTestId('whole-artifacts');
        const editorScope = page.getByTestId('whole-editors');
        await button(artifactScope, 'Disable artifacts').click();
        await button(editorScope, 'Toggle disabled').click();
        for (const control of [artifact(page, 'INTEGER'), editor(page, 'field.INTEGER')]) {
            await expect(control).toBeDisabled();
            await expect(control).toHaveCSS('color', 'rgb(71, 94, 88)');
        }
        await scope.evaluate((node) => node.style.setProperty('--aur-disabled-text', '#123456'));
        for (const control of [artifact(page, 'INTEGER'), editor(page, 'field.INTEGER')]) {
            await expect(control).toHaveCSS('color', 'rgb(18, 52, 86)');
        }
        await scope.evaluate((node) => node.style.removeProperty('--aur-disabled-text'));
        await button(artifactScope, 'Allow edits').click();
        await button(editorScope, 'Toggle disabled').click();
        await expect(artifact(page, 'INTEGER')).toBeEnabled();
        await expect(editor(page, 'field.INTEGER')).toBeEnabled();
        // Both channels must preserve exact values and never alter the other's state.
        const exact = '18446744073709551616';
        await artifact(page, 'INTEGER').fill(exact);
        await expect
            .poll(() => read(page, 'artifact-events'))
            .toEqual([{ id: 'INTEGER', path: path('INTEGER'), value: exact }]);
        const draft = '-00018446744073709551617e-';
        await editor(page, 'field.INTEGER').fill(draft);
        await editor(page, 'optional-control').check();
        await expect
            .poll(() => read(page, 'editor-conformance-events'))
            .toEqual([
                { channel: 'lossless', event: edit('field.INTEGER', raw(draft)) },
                { channel: 'lossless', event: edit('optional-control', value(true)) },
            ]);
        const controls = page.getByTestId('whole-controls');
        await controls.getByLabel('Whole form flag', { exact: true }).check();
        await controls
            .getByLabel('Whole numeric control', { exact: true })
            .selectOption({ label: '4' });
        await expect
            .poll(() => read(page, 'whole-control-events'))
            .toEqual([edit('form-flag', value(true)), edit('numeric', value('4'))]);
        await expect(page.getByTestId('whole-control-scalar')).toHaveText('0');
        await button(page.getByTestId('whole-frames'), 'Inspect frame').click();
        await expect.poll(() => read(page, 'frame-actions')).toEqual(['inspect']);
        const menu = page.getByRole('navigation', { name: 'Placed menu', exact: true });
        await button(menu, 'Placed group').click();
        await button(menu, 'Placed action').click();
        await expect
            .poll(() => read(page, 'component-selections'))
            .toEqual([{ menuId: 'placed', itemId: 'action' }]);
        await button(list(page), 'Next page').click();
        await expect
            .poll(async () => (await read(page, 'list-events')).pages)
            .toEqual([{ direction: 'next', offset: 2, pageSize: 2 }]);
        const feedback = page.getByTestId('combined-feedback');
        await feedback
            .locator('aur-feedback-summary')
            .getByRole('button', { name: /Cell failure one/ })
            .click();
        await expect(feedback.getByRole('textbox', { name: /^Editable cell/ })).toBeFocused();
        await expect
            .poll(async () => (await read(page, 'feedback-events')).results)
            .toEqual([true]);
        await expect(artifact(page, 'INTEGER')).toHaveValue(exact);
        await expect(editor(page, 'field.INTEGER')).toHaveValue(draft);
        await expect(page.getByTestId('artifact-unexpected')).toHaveText('0');
        await expect(page.getByTestId('whole-icon-degradations')).toHaveText('0');
        await catalog(page);
    });
}
