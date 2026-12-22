/** Runs inside each disposable installed consumer, through package exports only. */
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import { readFileSync, realpathSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { Injector, createEnvironmentInjector } from '@angular/core';
const expected = JSON.parse(process.env.AUR_CASE);
const require = createRequire(import.meta.url);
const load = (name) => import(pathToFileURL(require.resolve(name)).href);
const runtime = await load('@alxarafe/ui-runtime');
const runtimePath = require.resolve('@alxarafe/ui-runtime');
const angularPath = require.resolve('@angular/core');
for (const name of expected.packages) {
    const root = realpathSync(join('node_modules', name));
    assert(root.startsWith(resolve('node_modules') + '/'), 'No workspace/source links');
    const local = createRequire(require.resolve(name));
    assert.equal(local.resolve('@angular/core'), angularPath, name);
    if (name !== '@alxarafe/ui-runtime')
        assert.equal(local.resolve('@alxarafe/ui-runtime'), runtimePath, name);
}
const root = Injector.create({ providers: [runtime.provideAurI18n()] });
if (!expected.facade) {
    assert.throws(() => new runtime.ThemeRegistry([]), /every artifact/);
    assert.throws(
        () => new runtime.ThemeRegistry([{ id: 'partial', cssClass: 'partial' }]),
        /every artifact/,
    );
    const session = new runtime.DocumentSession(
        runtime.createDocumentState({ kind: 'object', properties: {} }),
    );
    assert.equal(session.state.dirty, false);
    if (expected.packages.includes('@alxarafe/ui-theme-default')) {
        const defaults = await load('@alxarafe/ui-theme-default');
        const themes = [];
        for (const [name, exp] of expected.themes) themes.push((await load(name))[exp]);
        const env = createEnvironmentInjector(
            runtime.provideThemeRuntime([defaults.DEFAULT_THEME, ...themes]),
            root,
        );
        try {
            for (const theme of [defaults.DEFAULT_THEME, ...themes]) {
                env.get(runtime.ThemeService).activate(theme.id);
                for (const key of runtime.THEME_ARTIFACTS)
                    assert.equal(
                        env.get(runtime.ThemeResolver).resolve(key),
                        theme.overrides?.[key] ?? defaults.DEFAULT_ARTIFACTS[key],
                    );
            }
        } finally {
            env.destroy();
        }
    }
} else {
    const minimal = await load('@alxarafe/aur-minimal');
    const facade = expected.packages.includes('@alxarafe/aur')
        ? await load('@alxarafe/aur')
        : minimal;
    for (const key of Object.keys(minimal)) assert.equal(facade[key], minimal[key], key);
    const defaults = await load('@alxarafe/ui-theme-default');
    for (const api of [runtime, defaults])
        for (const key of Object.keys(api)) assert.equal(facade[key], api[key], key);
    const themes = [];
    for (const [name, exp] of expected.themes) themes.push((await load(name))[exp]);
    const parent = createEnvironmentInjector([facade.provideAur({ themes })], root);
    const child = createEnvironmentInjector([facade.provideAur()], parent);
    const sibling = createEnvironmentInjector([facade.provideAur()], root);
    try {
        const service = parent.get(facade.ThemeService),
            resolver = parent.get(facade.ThemeResolver);
        assert.equal(service.current().id, 'default');
        assert.equal(parent.get(facade.AurI18n), root.get(runtime.AurI18n));
        assert.equal(parent.get(facade.AurFormatter), parent.get(runtime.AurFormatter));
        for (const theme of [defaults.DEFAULT_THEME, ...themes]) {
            assert.equal(service.activate(theme.id), true);
            for (const key of facade.THEME_ARTIFACTS)
                assert.equal(
                    resolver.resolve(key),
                    theme.overrides?.[key] ?? defaults.DEFAULT_ARTIFACTS[key],
                );
            assert.equal(child.get(facade.ThemeService).current().id, 'default');
            assert.equal(sibling.get(facade.ThemeService).current().id, 'default');
        }
        assert.equal(service.activate('absent'), false);
        for (const key of ['form', 'listGrid', 'detailGrid'])
            assert(resolver.resolveComponent(key));
        const css = { id: 'corporate', cssClass: 'theme-corporate' };
        for (const providers of [
            [facade.provideAur(), facade.provideAur()],
            [facade.provideAur({ themes: [defaults.DEFAULT_THEME] })],
            [facade.provideAur({ themes: [css, css] })],
        ])
            assert.throws(() => createEnvironmentInjector(providers, root), /once per|duplicate/);
    } finally {
        child.destroy();
        sibling.destroy();
        parent.destroy();
    }
}
root.destroy();
console.log(
    'INSTALLED API PASS: one runtime/Angular, original tokens, scopes, Default and conflict contracts',
);
