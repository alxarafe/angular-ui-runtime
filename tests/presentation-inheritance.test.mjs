import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const read = (file) => readFileSync(file, 'utf8');

test('common field styles use public roles rather than concrete field identities', () => {
    const css = ['default', 'cyberpunk', 'vintage'].map((theme) =>
        read(`packages/themes/${theme}/theme.css`),
    );
    for (const text of css) assert(!text.includes('.aur-default-field'));
    assert(css[0].includes('.aur-field-presentation.aur-field-compact'));
    assert(css[1].includes('.aur-control-group'));
    assert(css[1].includes('.aur-field-controls'));
    assert(css[2].includes('.aur-field-controls'));
    assert(!/aur-editor-value-presentation\s*,\s*aur-document-input/.test(css[1]));
    assert(!/aur-document-input\s*,\s*aur-document-control/.test(css[2]));
});

test('single-line field geometry includes independent and delegated native renderers', () => {
    const outlet = read('projects/ui-runtime/src/editor/editor-presentation-outlet.ts');
    const css = read('packages/themes/default/theme.css');
    assert.match(outlet, /class:\s*'aur-editor-controls'/);
    const geometry = css
        .split('/* Single-line native field controls')[1]
        .split('/* Native table')[0];
    assert.match(
        geometry,
        /:is\(\s*\.aur-field-controls\s+\*,\s*\.aur-editor-controls\s+\*,\s*\[data-aur-editor-role\]\s*\)\s*\{/,
    );
    assert.match(geometry, /input:not\(\s*\[type='checkbox'\]/);
    assert(!geometry.includes("[type='password']"));
    assert(!geometry.includes("[type='email']"));
    assert.match(geometry, /block-size:\s*max\(/);
});

test('password and ordinary field presentations share a value-free base', () => {
    const fields = read('packages/themes/default/src/fields.ts');
    const password = read('packages/themes/default/src/password.ts');
    assert(fields.includes('aur-control-group aur-field-controls aur-field-presentation'));
    assert.match(fields, /\bclass\s+FieldRendererBase\s+extends\s+DefaultFieldPresentationBase\b/);
    assert.match(
        password,
        /\bclass\s+DefaultPasswordPresentation\s+extends\s+DefaultFieldPresentationBase\b/,
    );
    assert(!password.includes('extends FieldRendererBase'));
    assert(!password.includes('valueChange'));
    assert(!password.includes('styles:'));
});

test('ordinary actions share neutral geometry and expose public roles rather than component identities', () => {
    const base = read('projects/ui-runtime/src/theme/visual-styles.ts');
    assert(base.includes('export const visualActionLayoutStyles'));
    for (const file of [
        'form/form-actions-presentation.ts',
        'grid/detail-actions-presentation.ts',
        'grid/list-query-presentation.ts',
        'grid/list-pagination-presentation.ts',
        'grid/list-grid-body.ts',
    ]) {
        const source = read(`projects/ui-runtime/src/${file}`);
        assert.match(source, /styles:\s*\[\s*visualActionLayoutStyles,/);
        assert.match(source, /class="aur-action-button(?: [^"]+)?"/);
    }
    const css = read('packages/themes/default/theme.css');
    assert(css.includes('.aur-control-group .aur-action-button'));
    const summary = read('projects/ui-runtime/src/feedback/feedback-summary-presentation.ts');
    assert.match(summary, /styles:\s*\[\s*visualActionLayoutStyles,/);
    assert(summary.includes('class="aur-action-context-color"'));
    const vintage = read('packages/themes/vintage/theme.css');
    assert(!vintage.includes('button[data-aur-summary-action]'));
    assert(vintage.includes('button.aur-action-context-color'));
    const classic = vintage.split('/* Classic controls:')[1].split('/* Classic tables')[0];
    // Critical CSS does not understand native nesting. Each explicit state
    // must keep exactly the same exclusion predicate; no host-name lists.
    const filters = [...classic.matchAll(/button:not\(([^)]+)\)/g)].map((match) =>
        match[1].replace(/\s+/g, ' ').trim(),
    );
    assert.equal(filters.length, 7);
    assert.deepEqual(
        [...new Set(filters)],
        ['.aur-vintage-menu-face, [role], [aria-pressed], [aria-selected], [aria-current]'],
    );
    assert(!classic.includes('&'));
    for (const theme of ['default', 'alternative', 'cyberpunk', 'vintage', 'high-contrast'])
        assert(!read(`packages/themes/${theme}/theme.css`).includes('qa-future-action'));
});

test('surface chrome is shared by public roles rather than named form or feedback containers', () => {
    const form = read('projects/ui-runtime/src/form/default-form-presentation.ts');
    assert(form.includes('aur-form-surface aur-surface-frame aur-surface-raised'));
    assert(form.includes('@layer aur-surface-fallback'));
    const group = read('projects/ui-runtime/src/form/form-container-presentation.ts');
    assert(group.includes('class="aur-surface-inset"'));
    const summary = read('projects/ui-runtime/src/feedback/feedback-summary-presentation.ts');
    assert(summary.includes('aur-control-group aur-surface-raised'));
    assert(summary.includes('class="aur-surface-inset aur-feedback-group"'));
    const defaultCss = read('packages/themes/default/theme.css');
    assert(defaultCss.includes('.aur-surface-frame {'));
    assert(defaultCss.includes('.aur-surface-raised {'));
    for (const theme of ['cyberpunk', 'vintage']) {
        const css = read(`packages/themes/${theme}/theme.css`);
        assert(css.includes('.aur-surface-frame'));
        assert(!css.includes('aur-default-form-presentation .aur-form-surface'));
    }
    const vintage = read('packages/themes/vintage/theme.css');
    assert(vintage.includes('.aur-surface-inset'));
    assert(!vintage.includes('.aur-default-panel'));
    for (const theme of ['default', 'alternative', 'cyberpunk', 'vintage', 'high-contrast'])
        assert(!read(`packages/themes/${theme}/theme.css`).includes('qa-future-surface'));
});

test('native grid geometry is shared and theme table chrome uses opted-in roles', () => {
    const base = read('projects/ui-runtime/src/theme/visual-styles.ts');
    assert(base.includes('export const visualGridTableStyles'));
    for (const name of ['list-grid-body', 'detail-grid-body']) {
        const source = read(`projects/ui-runtime/src/grid/${name}.ts`);
        assert.match(
            source,
            /styles:\s*\[\s*(?:visualActionLayoutStyles,\s*)?visualGridTableStyles,/,
        );
        assert(source.includes('class="scroll aur-grid-scroll"'));
        assert(source.includes('class="aur-grid-table"'));
        assert(!source.includes('border-collapse:collapse'));
    }
    const detail = read('projects/ui-runtime/src/grid/detail-grid-body.ts');
    assert(detail.includes('var(--aur-cell-padding, 0.35rem 0.5rem)'));
    const group = read('projects/ui-runtime/src/form/form-container-presentation.ts');
    assert(group.includes('class="aur-section-heading"'));
    const css = read('packages/themes/default/theme.css');
    assert(css.includes(':where(.aur-grid-table)'));
    assert(css.includes(':where(.aur-grid-scroll)'));
    for (const theme of ['cyberpunk', 'vintage']) {
        const themed = read(`packages/themes/${theme}/theme.css`);
        assert(themed.includes('table.aur-grid-table'));
        assert(!themed.includes('aur-list-grid-body, aur-detail-grid-body-presentation'));
        assert(!themed.includes('aur-form-group-presentation fieldset'));
    }
    for (const theme of ['default', 'alternative', 'cyberpunk', 'vintage', 'high-contrast'])
        assert(!read(`packages/themes/${theme}/theme.css`).includes('qa-future-grid'));
});

test('native tab chrome specializes the family rather than the form implementation', () => {
    const tabs = read('projects/ui-runtime/src/form/form-tabs-presentation.ts');
    const form = read('projects/ui-runtime/src/form/form-composition.ts');
    assert(tabs.includes('aur-control-group aur-tabs'));
    assert(form.includes('class="aur-tab-panels"'));
    for (const theme of ['default', 'cyberpunk', 'vintage']) {
        const css = read(`packages/themes/${theme}/theme.css`);
        assert(css.includes(".aur-tabs > [role='tablist']"));
        assert(!css.includes('aur-form-tabs-presentation'));
        assert(!css.includes('qa-future-tabs'));
    }
    const vintage = read('packages/themes/vintage/theme.css');
    assert(vintage.includes('.aur-tabs > .aur-tab-panels'));
    assert(!vintage.includes('[data-aur-form-panels]'));
    const cyberpunk = read('packages/themes/cyberpunk/theme.css');
    assert.equal(
        (cyberpunk.match(/\.aur-cyberpunk-nav-rail \{\n    display: flex;/g) ?? []).length,
        1,
    );
    assert(cyberpunk.includes('.aur-cyberpunk-nav-rail .aur-cyberpunk-rail-control'));
    for (const file of ['navigation-tree.html', 'menu-tree.html', 'menu.ts']) {
        const source = read(`packages/themes/cyberpunk/src/${file}`);
        assert(source.includes('[class.aur-cyberpunk-rail-control]="top()"'));
    }
});

test('feedback appearance follows explicit family and semantic scope rather than component names or sibling order', () => {
    const messages = read('projects/ui-runtime/src/feedback/feedback-messages-presentation.ts');
    const summary = read('projects/ui-runtime/src/feedback/feedback-summary-presentation.ts');
    assert(messages.includes('aur-control-group aur-feedback-messages'));
    assert(messages.includes("'[attr.data-aur-feedback-scope]': 'context().scope'"));
    assert(messages.includes('[class.aur-surface-inset]="!!joinedText()"'));
    assert(summary.includes('aur-surface-raised aur-feedback-summary'));
    assert(summary.includes('[attr.data-aur-feedback-kind]="group.kind"'));
    assert(!summary.includes('section:first-of-type'));
    assert(!summary.includes('section:nth-of-type'));
    const vintage = read('packages/themes/vintage/theme.css');
    const feedback = vintage
        .split('/* HAL NR/1 feedback.')[1]
        .split('/* The real projected footer')[0];
    assert(feedback.includes(".aur-feedback-messages[data-aur-feedback-scope='list-loading']"));
    assert(feedback.includes(".aur-feedback-group[data-aur-feedback-kind='errors']"));
    assert(feedback.includes(".aur-feedback-group[data-aur-feedback-kind='deferred']"));
    assert(!feedback.includes('aur-feedback-messages-presentation'));
    assert(!feedback.includes('aur-feedback-summary-presentation'));
    assert(!feedback.includes('aur-list-grid'));
    assert(!feedback.includes('nth-of-type'));
    assert(!feedback.includes('first-of-type'));
    const base = read('packages/themes/default/theme.css');
    assert(base.includes(':where(.aur-feedback-summary)'));
    assert(base.includes(":where(.aur-feedback-group[data-aur-feedback-kind='errors'])"));
    for (const theme of ['default', 'alternative', 'cyberpunk', 'vintage', 'high-contrast'])
        assert(!read(`packages/themes/${theme}/theme.css`).includes('qa-future-feedback'));
});

test('manual theme scope reuses the active service and the existing Default palette capture', () => {
    const scope = read('projects/ui-runtime/src/structure/theme-scope.ts');
    assert(scope.includes('inject(ThemeService)'));
    assert(scope.includes('theme.current().cssClass'));
    assert(scope.includes('<ng-content />'));
    assert(!scope.includes('providers:'));
    assert(!scope.includes('ThemeShellOutlet'));
    assert(!scope.includes('--theme-background:'));
    assert(read('projects/ui-runtime/src/public-api.ts').includes('export { ThemeScope }'));
    const css = read('packages/themes/default/theme.css');
    assert.match(css, /aur-default-shell,\s*aur-theme-scope\s*\{/);
    assert.match(css, /\.aur-default-shell,\s*:where\(\.aur-theme-scope\)\s*\{/);
    for (const name of [
        'common-actions',
        'common-grids',
        'common-surfaces',
        'common-tabs',
        'common-feedback',
        'password-field',
    ]) {
        const source = read(`apps/testbed/src/${name}.ts`).split("selector: 'qa-testbed',")[1];
        assert(source.includes('<aur-theme-scope'));
        assert(!source.includes('styles:'));
    }
});

test('direct field hosts reuse the existing resolver and do not frame nested editors twice', () => {
    const source = (path) => read(`projects/ui-runtime/src/${path}`);
    const selector = source('selector/choice-selector.ts');
    const form = source('form/form-outlets.ts');
    const advanced = source('editor/editor-presentation-outlet.ts');
    const retained = source('structure/retained-field-frame-outlet.ts');
    assert(selector.includes('RetainedFieldFrameOutlet'));
    assert(form.includes("inputBinding('fieldFrameOwned', () => true)"));
    for (const host of ['scalar-editor', 'document-input', 'document-control'])
        assert(source(`editor/${host}.ts`).includes('[fieldFrameOwned]="true"'));
    assert.match(advanced, /resolvePresentationSlot\(\s*'fieldFrame'/);
    assert.match(retained, /resolvePresentationSlot\(\s*'fieldFrame'/);
    assert(advanced.includes('new RetainedPresentationFrame()'));
    assert(retained.includes('new RetainedPresentationFrame()'));
    assert(!retained.includes('providers:'));
    assert(!advanced.includes('providers:'));
});

test('projecting families share one inherited token and one resolver, including panels', () => {
    const source = (path) => read(`projects/ui-runtime/src/${path}`);
    const family = source('theme/presentation-family.ts');
    const resolver = source('theme/theme-runtime.ts');
    assert.equal([...family.matchAll(/new InjectionToken/g)].length, 1);
    assert.match(family, /return providePresentationFamilies\(\{ fieldFrame: family \}\)/);
    assert.match(resolver, /resolveFieldFrame\([\s\S]*?return this.resolvePresentationSlot\(/);
    for (const path of [
        'form/password-field.ts',
        'form/form-outlets.ts',
        'editor/editor-presentation-outlet.ts',
        'structure/retained-field-frame-outlet.ts',
        'structure/theme-outlets.ts',
    ]) {
        const owner = source(path);
        assert(owner.includes('injectPresentationFamilyOverrides()'));
        assert(owner.includes('resolvePresentationSlot('));
    }
    assert(
        source('structure/theme-outlets.ts').includes(
            'this.specialized() ?? this.resolver.resolve(ThemeArtifact.Panel)',
        ),
    );
});

test('surface owners share the parent slot and retain the existing functional frame fallback', () => {
    const form = read('projects/ui-runtime/src/form/form-outlets.ts').split(
        'export class FormFieldOutlet',
    )[0];
    const panel = read('projects/ui-runtime/src/structure/theme-outlets.ts');
    assert.match(form, /resolvePresentationSlot\(\s*'surface',\s*type,\s*this\.context\(\)\.id/);
    assert.match(panel, /resolvePresentationSlot\(\s*\['panel', 'surface'\]/);
    assert.match(form, /specialized \?\? this\.resolver\.resolveComponent\(type\)/);
    assert.match(
        form,
        /bindings: specialized \? \[\] : \[inputBinding\('context', this\.context\)\]/,
    );
    assert.equal([...form.matchAll(/target\.createComponent\(/g)].length, 1);
});
