/** SPDX-License-Identifier: Apache-2.0 */
import {
    reflectComponentType,
    type InputSignal,
    type OutputEmitterRef,
    type Type,
} from '@angular/core';

/** Authoritative official identities. An identity does not implement an operation. */
export const OFFICIAL_ICON_NAMES = Object.freeze([
    'add',
    'remove',
    'edit',
    'save',
    'cancel',
    'copy',
    'undo',
    'redo',
    'refresh',
    'close',
    'move-up',
    'move-down',
    'home',
    'menu',
    'back',
    'forward',
    'first',
    'previous',
    'next',
    'last',
    'expand',
    'collapse',
    'apply-query',
    'search',
    'filter',
    'sort',
    'sort-ascending',
    'sort-descending',
    'select',
    'clear-selection',
    'success',
    'error',
    'warning',
    'info',
    'pending',
    'loading',
    'disabled',
    'read-only',
    'draft',
    'unknown',
    'unset',
    'null',
    'empty',
    'value',
    'clear',
    'reveal',
    'file',
    'folder',
    'upload',
    'download',
    'print',
    'export',
    'attachment',
] as const);
export type OfficialIconName = (typeof OFFICIAL_ICON_NAMES)[number];
export type ExternalIconName = `${string}.${string}`;
export type IconName = OfficialIconName | ExternalIconName;
export interface IconRenderContext {
    readonly name: IconName;
}
export interface IconPresentation {
    readonly context: InputSignal<IconRenderContext>;
    readonly unavailable: OutputEmitterRef<void>;
}
export type IconCollection = Readonly<Partial<Record<IconName, Type<IconPresentation>>>>;
export interface IconResolution {
    readonly name: IconName;
    readonly component: Type<IconPresentation>;
    readonly theme: string;
}
/** A rendering diagnostic, never an action, permission or document event. */
export interface IconDegradation {
    readonly name: IconName;
    readonly failedTheme: string;
    readonly fallback: 'default' | 'none';
}
export class InvalidIconNameError extends Error {
    constructor() {
        super('Invalid semantic icon name');
    }
}
export class IconConfigurationError extends Error {
    constructor(message = 'Invalid icon collection or presentation') {
        super(message);
    }
}
export class IconCapabilityUnavailableError extends Error {
    constructor() {
        super('Default semantic icon catalog is unavailable');
    }
}
export class UnknownIconError extends Error {
    constructor() {
        super('No representation for semantic icon');
    }
}
const official = new Set<string>(OFFICIAL_ICON_NAMES);
const segment = '[a-z][a-z0-9]*(?:-[a-z0-9]+)*';
const external = new RegExp(`^${segment}(?:\\.${segment})+$`);
export function isIconName(value: unknown): value is IconName {
    return (
        typeof value === 'string' &&
        (official.has(value) ||
            (external.test(value) &&
                !value.startsWith('aur.') &&
                !value
                    .split('.')
                    .some((part) => ['constructor', 'prototype', '__proto__'].includes(part))))
    );
}
/** Own data entries only. Never invoke getters or freeze Angular component types. */
export function snapshotIconCollection(value: IconCollection | undefined): IconCollection {
    const snapshot = Object.create(null) as Record<IconName, Type<IconPresentation>>;
    if (value === undefined) return Object.freeze(snapshot);
    if (
        !value ||
        typeof value !== 'object' ||
        ![Object.prototype, null].includes(Object.getPrototypeOf(value))
    )
        throw new IconConfigurationError();
    for (const key of Reflect.ownKeys(value)) {
        if (!isIconName(key)) throw new IconConfigurationError('Invalid icon collection key');
        const descriptor = Object.getOwnPropertyDescriptor(value, key)!;
        if (!Object.hasOwn(descriptor, 'value') || !descriptor.enumerable)
            throw new IconConfigurationError();
        const component = descriptor.value as Type<IconPresentation>;
        const mirror = typeof component === 'function' ? reflectComponentType(component) : null;
        if (
            !mirror?.isStandalone ||
            !mirror.inputs.some((i) => i.templateName === 'context') ||
            !mirror.outputs.some((o) => o.templateName === 'unavailable')
        )
            throw new IconConfigurationError();
        snapshot[key] = component;
    }
    return Object.freeze(snapshot);
}
/** Explicit right-hand substitutions, not accidental last-writer registration. */
export function composeIconCollection(
    base: IconCollection,
    overrides?: IconCollection,
): IconCollection {
    if (base === undefined)
        throw new IconConfigurationError('Icon composition requires a base collection');
    return Object.freeze(
        Object.assign(
            Object.create(null),
            snapshotIconCollection(base),
            snapshotIconCollection(overrides),
        ),
    ) as IconCollection;
}
