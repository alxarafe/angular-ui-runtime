/** SPDX-License-Identifier: Apache-2.0 */
import {
    InjectionToken,
    inject,
    reflectComponentType,
    type Provider,
    type Type,
} from '@angular/core';
import {
    isEditorKey,
    validateEditorPresentation,
    type EditorPresentation,
} from '../editor/editor-presentation.js';

/** A sparse specialization of one presentation slot. No member catalogue is needed. */
export interface PresentationFamily<T = unknown> {
    readonly common?: Type<T>;
    readonly types?: Readonly<Record<string, Type<T>>>;
    /** Exact presentation identity in the owning injector, never a partial name or a selector. */
    readonly instances?: Readonly<Record<string, Type<T>>>;
}

/** Each key is one independent, atomic presentation slot, not a component catalogue. */
export type PresentationFamilies = Readonly<Record<string, PresentationFamily>> & {
    /** Controlled value presentation; PASSWORD retains its separate value-free port. */
    readonly editor?: PresentationFamily<EditorPresentation>;
};

function entries(value: unknown): readonly (readonly [string, unknown])[] {
    if (
        !value ||
        typeof value !== 'object' ||
        (Object.getPrototypeOf(value) !== Object.prototype && Object.getPrototypeOf(value) !== null)
    )
        throw new Error('Invalid presentation family');
    return Reflect.ownKeys(value).map((key) => {
        const descriptor = Object.getOwnPropertyDescriptor(value, key)!;
        if (
            typeof key !== 'string' ||
            !key.trim() ||
            !descriptor.enumerable ||
            !('value' in descriptor)
        )
            throw new Error('Invalid presentation family entry');
        return [key, descriptor.value] as const;
    });
}

function frame(value: unknown): Type<unknown> {
    const mirror =
        typeof value === 'function' ? reflectComponentType(value as Type<unknown>) : null;
    if (
        !mirror?.isStandalone ||
        mirror.inputs.length !== 0 ||
        mirror.outputs.length !== 0 ||
        mirror.ngContentSelectors.length !== 1 ||
        mirror.ngContentSelectors[0] !== '*'
    )
        throw new Error('Invalid projecting presentation family component');
    return value as Type<unknown>;
}

function snapshotMap(
    value: unknown,
    validate: (component: unknown) => Type<unknown>,
): Readonly<Record<string, Type<unknown>>> {
    return Object.freeze(
        Object.fromEntries(entries(value).map(([key, item]) => [key, validate(item)])),
    );
}

/** Capture only an explicitly supplied specialization. No defaults or providers are invented. */
export function snapshotPresentationFamily(
    value: unknown,
    validate: (component: unknown) => Type<unknown> = frame,
): PresentationFamily | undefined {
    if (value === undefined) return undefined;
    const result: {
        common?: Type<unknown>;
        types?: Readonly<Record<string, Type<unknown>>>;
        instances?: Readonly<Record<string, Type<unknown>>>;
    } = {};
    for (const [key, item] of entries(value)) {
        if (key === 'common') result.common = validate(item);
        else if (key === 'types' || key === 'instances') result[key] = snapshotMap(item, validate);
        else throw new Error('Unknown presentation family specialization');
    }
    return Object.freeze(result);
}

/** Most specific definition of this slot wins within a theme. Other slots remain independent. */
export function resolvePresentationFamily(
    family: PresentationFamily | undefined,
    type: string,
    id: string | undefined,
    existingType?: Type<unknown>,
): Type<unknown> | undefined {
    if (!family) return existingType;
    return id !== undefined && family.instances && Object.hasOwn(family.instances, id)
        ? family.instances[id]
        : family.types && Object.hasOwn(family.types, type)
          ? family.types[type]
          : (existingType ?? family.common);
}

/** Capture each slot independently. The legacy field shorthand shares the same snapshot. */
export function snapshotPresentationFamilies(
    value: unknown,
    legacyFieldFrame?: unknown,
): PresentationFamilies {
    const definitions = value === undefined ? [] : [...entries(value)];
    const field = definitions.find(([key]) => key === 'fieldFrame');
    if (legacyFieldFrame !== undefined) {
        if (field && field[1] !== legacyFieldFrame)
            throw new Error('Duplicate fieldFrame presentation family declaration');
        if (!field) definitions.push(['fieldFrame', legacyFieldFrame]);
    }
    return Object.freeze(
        Object.fromEntries(
            definitions.map(([key, definition]) => {
                const snapshot = snapshotPresentationFamily(
                    definition,
                    key === 'editor' ? validateEditorPresentation : frame,
                );
                if (!snapshot) throw new Error('Missing presentation family definition');
                if (
                    key === 'editor' &&
                    Object.keys(snapshot.types ?? {}).some((type) => !isEditorKey(type))
                )
                    throw new Error('Unknown editor presentation family type');
                return [key, snapshot];
            }),
        ),
    ) as PresentationFamilies;
}

// One optional inherited dependency for every presentation slot, not one token per family.
const PRESENTATION_FAMILY_OVERRIDES = new InjectionToken<readonly PresentationFamilies[]>(
    'AUR local presentation family overrides',
);

/** Specialize independent slots in this injector without registering a theme. */
export function providePresentationFamilies(families: PresentationFamilies): Provider {
    if (families === undefined) throw new Error('Missing local presentation families');
    const snapshot = snapshotPresentationFamilies(families);
    return {
        provide: PRESENTATION_FAMILY_OVERRIDES,
        useFactory: () =>
            Object.freeze([
                snapshot,
                ...(inject(PRESENTATION_FAMILY_OVERRIDES, { optional: true, skipSelf: true }) ??
                    []),
            ]),
    };
}

/** Compatible shorthand for one slot; do not combine providers in the same injector. */
export function provideFieldFrame(family: PresentationFamily): Provider {
    return providePresentationFamilies({ fieldFrame: family });
}

/** Read from the consuming owner, not the injector that created ThemeResolver. */
export function injectPresentationFamilyOverrides(): readonly PresentationFamilies[] | null {
    return inject(PRESENTATION_FAMILY_OVERRIDES, { optional: true });
}
