import assert from 'node:assert/strict';
import test from 'node:test';
import { Injector, runInInjectionContext } from '@angular/core';
import {
    ThemeResolver,
    ThemeService,
    provideFieldFrame,
    providePresentationFamilies,
    provideThemeRuntime,
} from '../out-tsc/tests/projects/ui-runtime/src/public-api.js';
import { injectPresentationFamilyOverrides } from '../out-tsc/tests/projects/ui-runtime/src/theme/presentation-family.js';
import {
    DEFAULT_THEME,
    CommonFieldFrameProbe,
    TypeFieldFrameProbe,
    InstanceFieldFrameProbe,
} from '../out-tsc/tests/tests/fixtures/theme-components.js';

test('local field frame specialization uses the same resolver and inherits missing scopes', () => {
    const root = Injector.create({
        providers: provideThemeRuntime([
            DEFAULT_THEME,
            {
                id: 'framed',
                cssClass: 'theme-framed',
                fieldFrame: { common: CommonFieldFrameProbe },
            },
        ]),
    });
    const config = { types: { 'field.PASSWORD': TypeFieldFrameProbe } };
    const parent = Injector.create({ parent: root, providers: [provideFieldFrame(config)] });
    const child = Injector.create({
        parent,
        providers: [provideFieldFrame({ instances: { customer_name: InstanceFieldFrameProbe } })],
    });
    const sibling = Injector.create({ parent: root, providers: [] });
    try {
        const resolver = root.get(ThemeResolver);
        assert.equal(child.get(ThemeResolver), resolver);
        assert.equal(child.get(ThemeService), root.get(ThemeService));
        const read = (injector) =>
            runInInjectionContext(injector, injectPresentationFamilyOverrides);
        const local = read(child);
        assert(Object.isFrozen(local));
        assert(Object.isFrozen(local[1].fieldFrame.types));
        config.types['field.PASSWORD'] = InstanceFieldFrameProbe;
        assert.equal(
            resolver.resolvePresentationSlot('fieldFrame', 'field.STRING', 'customer_name', local),
            InstanceFieldFrameProbe,
        );
        assert.equal(
            resolver.resolvePresentationSlot('fieldFrame', 'field.PASSWORD', 'secret', local),
            TypeFieldFrameProbe,
        );
        assert.equal(
            resolver.resolvePresentationSlot('fieldFrame', 'field.FUTURE', 'new', local),
            undefined,
        );
        assert.equal(read(sibling), null);
        root.get(ThemeService).activate('framed');
        assert.equal(
            resolver.resolvePresentationSlot('fieldFrame', 'field.FUTURE', 'new', local),
            CommonFieldFrameProbe,
        );
        assert.equal(
            resolver.resolvePresentationSlot(
                'fieldFrame',
                'field.STRING',
                'customer_name',
                read(sibling),
            ),
            CommonFieldFrameProbe,
        );
        assert.equal(
            resolver.resolvePresentationSlot(
                'fieldFrame',
                'field.STRING',
                'customer_name',
                read(parent),
            ),
            CommonFieldFrameProbe,
        );
    } finally {
        sibling.destroy();
        child.destroy();
        parent.destroy();
        root.destroy();
    }
});

test('one local provider inherits missing slots across nested injectors without replacing siblings', () => {
    const root = Injector.create({
        providers: provideThemeRuntime([
            DEFAULT_THEME,
            {
                id: 'framed',
                cssClass: 'theme-framed',
                presentationFamilies: {
                    fieldFrame: { common: CommonFieldFrameProbe },
                    panel: { common: CommonFieldFrameProbe },
                },
            },
        ]),
    });
    const parent = Injector.create({
        parent: root,
        providers: [
            providePresentationFamilies({
                panel: { common: TypeFieldFrameProbe },
                fieldFrame: { types: { 'field.PASSWORD': TypeFieldFrameProbe } },
            }),
        ],
    });
    const child = Injector.create({
        parent,
        providers: [provideFieldFrame({ instances: { same: InstanceFieldFrameProbe } })],
    });
    const sibling = Injector.create({ parent: root, providers: [] });
    try {
        const resolver = root.get(ThemeResolver);
        root.get(ThemeService).activate('framed');
        const read = (injector) =>
            runInInjectionContext(injector, injectPresentationFamilyOverrides);
        const local = read(child);
        assert(Object.isFrozen(local[1]));
        assert.equal(
            resolver.resolvePresentationSlot('fieldFrame', 'field.STRING', 'same', local),
            InstanceFieldFrameProbe,
        );
        assert.equal(
            resolver.resolvePresentationSlot('fieldFrame', 'field.PASSWORD', 'secret', local),
            TypeFieldFrameProbe,
        );
        assert.equal(
            resolver.resolvePresentationSlot('fieldFrame', 'field.FUTURE', 'new', local),
            CommonFieldFrameProbe,
        );
        assert.equal(
            resolver.resolvePresentationSlot('panel', 'panel', 'same', local),
            TypeFieldFrameProbe,
        );
        assert.equal(
            resolver.resolvePresentationSlot('panel', 'panel', 'same', read(sibling)),
            CommonFieldFrameProbe,
        );
        assert.equal(child.get(ThemeResolver), resolver);
    } finally {
        sibling.destroy();
        child.destroy();
        parent.destroy();
        root.destroy();
    }
});
