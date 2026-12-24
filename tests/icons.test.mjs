import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { Injector } from '@angular/core';
import {
    OFFICIAL_ICON_NAMES,
    isIconName,
    snapshotIconCollection,
    composeIconCollection,
    ThemeRegistry,
    ThemeResolver,
    ThemeService,
    provideThemeRuntime,
    IconConfigurationError,
    IconCapabilityUnavailableError,
    InvalidIconNameError,
    UnknownIconError,
} from '../out-tsc/tests/projects/ui-runtime/src/public-api.js';
import { IconProbe, OtherIconProbe, BadIconProbe } from '../out-tsc/tests/tests/fixtures/icons.js';
import { DEFAULT_THEME } from '../out-tsc/tests/tests/fixtures/theme-components.js';
const complete = () => Object.fromEntries(OFFICIAL_ICON_NAMES.map((name) => [name, IconProbe]));

test('the public contract documents exactly the authoritative official catalog and production icon code has no unsafe markup escape', () => {
    const documented = readFileSync('docs/public/en/themes/contracts/semantic-icons.md', 'utf8');
    const rows = documented
        .split('\n')
        .filter((line) =>
            /^\| (Operations|Navigation|Queries\/selection|States\/feedback|Presence\/editing|Documents\/resources) \(/.test(
                line,
            ),
        );
    const names = rows.flatMap((row) =>
        row
            .split('|')[2]
            .split(',')
            .map((name) => name.trim()),
    );
    assert.deepEqual(names.sort(), [...OFFICIAL_ICON_NAMES].sort());
    for (const file of [
        'projects/ui-runtime/src/theme/aur-icon.ts',
        'projects/ui-runtime/src/theme/icons.ts',
        'packages/themes/default/src/icons.ts',
    ])
        assert.equal(
            /innerHTML|bypassSecurityTrust|foreignObject|<script|https?:\/\//.test(
                readFileSync(file, 'utf8'),
            ),
            false,
            file,
        );
});
test('one authoritative typed official catalog and strict qualified external grammar', () => {
    assert.equal(OFFICIAL_ICON_NAMES.length, 53);
    assert.equal(new Set(OFFICIAL_ICON_NAMES).size, 53);
    assert(Object.isFrozen(OFFICIAL_ICON_NAMES));
    for (const name of OFFICIAL_ICON_NAMES) assert(isIconName(name));
    for (const name of ['com.acme.approve', 'a.b', 'acme.orders.move-up']) assert(isIconName(name));
    for (const name of [
        '',
        'delete',
        'approve',
        'SAVE',
        ' save',
        'aur.save',
        'a..b',
        'a.B',
        'a._b',
        'a.b-',
        'a.constructor',
        'prototype.x',
        '__proto__',
        null,
        2,
    ])
        assert.equal(isIconName(name), false, String(name));
});
test('snapshots reject malformed data and unsafe own keys without invoking accessors', () => {
    let invoked = false;
    const getter = Object.defineProperty({}, 'save', {
        enumerable: true,
        get() {
            invoked = true;
            return IconProbe;
        },
    });
    const inherited = Object.create({ save: IconProbe });
    for (const value of [
        null,
        [],
        new Map(),
        new Set(),
        new Date(),
        false,
        'x',
        inherited,
        getter,
        { save: undefined },
        { save: BadIconProbe },
        { save: () => {} },
        { 'aur.save': IconProbe },
        { [Symbol('icon')]: IconProbe },
        JSON.parse('{"__proto__":{}}'),
        { 'a.prototype.b': IconProbe },
    ])
        assert.throws(() => snapshotIconCollection(value), IconConfigurationError);
    assert.equal(invoked, false);
    const own = Object.assign(Object.create(null), { save: IconProbe });
    const a = snapshotIconCollection(own),
        b = snapshotIconCollection(own);
    own.save = OtherIconProbe;
    assert.equal(a.save, IconProbe);
    assert.equal(Object.getPrototypeOf(a), null);
    assert(Object.isFrozen(a));
    assert.notEqual(a, b);
    assert.equal(Object.isFrozen(IconProbe), false);
    assert.equal(Object.isFrozen(IconProbe.ɵcmp), false);
    assert.notEqual(snapshotIconCollection(), snapshotIconCollection());
});
test('composition deliberately substitutes, validates before merging and never mutates its inputs', () => {
    const base = { save: IconProbe },
        patch = { save: OtherIconProbe, 'acme.approve': IconProbe };
    const composed = composeIconCollection(base, patch);
    patch.save = IconProbe;
    assert.equal(composed.save, OtherIconProbe);
    assert.equal(base.save, IconProbe);
    assert(Object.isFrozen(composed));
    for (const value of [null, [], new Map(), { save: null }])
        assert.throws(() => composeIconCollection(base, value), IconConfigurationError);
});
test('legacy Default omission remains valid, but explicit incomplete catalogs reject eagerly', () => {
    const inheritedDefault = Object.assign(Object.create({ icons: complete() }), DEFAULT_THEME);
    assert.equal(new ThemeRegistry([inheritedDefault]).hasDefaultIcons, false);
    const legacy = new ThemeRegistry([DEFAULT_THEME]);
    assert.equal(legacy.hasDefaultIcons, false);
    assert.equal(new ThemeRegistry(legacy.all).hasDefaultIcons, false);
    assert.equal(new ThemeRegistry([{ ...legacy.require('default') }]).hasDefaultIcons, false);
    assert.throws(
        () => new ThemeRegistry([{ ...legacy.require('default'), icons: {} }]),
        IconConfigurationError,
    );
    assert.deepEqual(Object.keys(legacy.require('default').icons), []);
    for (const icons of [{}, { save: IconProbe }, null])
        assert.throws(
            () => new ThemeRegistry([{ ...DEFAULT_THEME, icons }]),
            IconConfigurationError,
        );
    const injector = Injector.create({
        providers: provideThemeRuntime([
            DEFAULT_THEME,
            { id: 'extra', cssClass: 'theme-extra', icons: complete() },
        ]),
    });
    try {
        injector.get(ThemeService).activate('extra');
        assert.throws(
            () => injector.get(ThemeResolver).resolveIcon('save'),
            IconCapabilityUnavailableError,
        );
        assert.throws(
            () => injector.get(ThemeResolver).resolveIcon('delete'),
            InvalidIconNameError,
        );
        assert(injector.get(ThemeResolver).resolve('shell'));
    } finally {
        injector.destroy();
    }
});
test('all official identities resolve independently; external fallback never searches unrelated themes', () => {
    const icons = { save: OtherIconProbe, 'acme.active': OtherIconProbe };
    const definitions = [
        { ...DEFAULT_THEME, icons: { ...complete(), 'acme.default': IconProbe } },
        { id: 'extra', cssClass: 'theme-extra', icons },
        { id: 'css', cssClass: 'theme-css', icons: {} },
        { id: 'unrelated', cssClass: 'theme-unrelated', icons: { 'acme.unrelated': IconProbe } },
    ];
    const first = Injector.create({ providers: provideThemeRuntime(definitions) });
    const second = Injector.create({ providers: provideThemeRuntime(definitions) });
    first.get(ThemeRegistry);
    second.get(ThemeRegistry);
    icons.save = IconProbe;
    try {
        const resolver = first.get(ThemeResolver),
            service = first.get(ThemeService);
        for (const name of OFFICIAL_ICON_NAMES)
            assert.equal(resolver.resolveIcon(name).component, IconProbe);
        service.activate('extra');
        for (const name of OFFICIAL_ICON_NAMES)
            assert.equal(
                resolver.resolveIcon(name).component,
                name === 'save' ? OtherIconProbe : IconProbe,
            );
        assert.equal(resolver.resolveIcon('acme.active').theme, 'extra');
        assert.equal(resolver.resolveIcon('acme.default').theme, 'default');
        assert.throws(() => resolver.resolveIcon('acme.unrelated'), UnknownIconError);
        assert.equal(second.get(ThemeResolver).resolveIcon('save').component, IconProbe);
        assert.notEqual(
            first.get(ThemeRegistry).require('default').icons,
            second.get(ThemeRegistry).require('default').icons,
        );
        service.activate('css');
        assert.equal(resolver.resolveIcon('save').theme, 'default');
    } finally {
        first.destroy();
        second.destroy();
    }
});
