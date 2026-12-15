/** SPDX-License-Identifier: Apache-2.0 */
import {
    reflectComponentType,
    type InputSignal,
    type Type,
    type ViewContainerRef,
} from '@angular/core';
import type { EditorBindingIdentity } from './editor-identity.js';
import type { EditorMoneyAdornment } from './money-editor.js';
import type { ChoicePageDirection } from '../selector/choice-options.js';

export const EDITOR_KEYS = Object.freeze([
    'field.BOOLEAN',
    'field.STRING',
    'field.TEXT',
    'field.INTEGER',
    'field.DECIMAL',
    'field.UUID',
    'field.DATE',
    'field.TIME',
    'field.DATETIME',
    'field.ENUM',
    'field.BINARY',
    'choice-selector',
    'optional-control',
] as const);
export type EditorKey = (typeof EDITOR_KEYS)[number];
export type EditorRole = 'value' | 'draft' | 'assistant' | 'previous' | 'next';
declare const surfaceBrand: unique symbol;
/** Host-created in-process token, compared by reference. Never serialize or reuse a retired token. */
export interface EditorSurfaceIdentity {
    readonly [surfaceBrand]: true;
}
export function createEditorSurfaceIdentity(): EditorSurfaceIdentity {
    return Object.freeze({}) as EditorSurfaceIdentity;
}
export interface EditorAccess {
    readonly id: string;
    readonly label: string;
    readonly compactLabel?: boolean;
    readonly dirty?: boolean;
    readonly describedBy: readonly string[];
    readonly invalid: boolean;
    readonly disabled: boolean;
    readonly readOnly: boolean;
}
export interface EditorOption {
    readonly token: string;
    readonly label: string;
    readonly disabled: boolean;
}
interface SurfaceBase {
    readonly identity: EditorSurfaceIdentity;
    readonly access: EditorAccess;
}
export interface EditorRendererSurface extends SurfaceBase {
    readonly kind: 'renderer';
    readonly role: 'value';
}
export type EditorSurface =
    | (SurfaceBase & {
          readonly kind: 'text';
          readonly role: 'value' | 'draft';
          readonly text: string;
          readonly multiline: boolean;
          /** Optional monetary unit, outside the canonical editing text. */
          readonly money?: EditorMoneyAdornment;
          /** Optional exact numeric editing metadata; text and observations remain canonical. */
          readonly numeric?: {
              readonly kind: 'integer' | 'decimal';
              readonly decimalSeparator: string;
              readonly unit?: 'percent';
          };
      })
    | (SurfaceBase & {
          readonly kind: 'boolean';
          readonly role: 'value';
          readonly checked: boolean;
      })
    | (SurfaceBase & {
          readonly kind: 'selection';
          readonly role: 'value';
          readonly selected: string;
          readonly options: readonly EditorOption[];
      })
    | (SurfaceBase & {
          readonly kind: 'native';
          readonly role: 'assistant';
          readonly type: 'date' | 'time';
          readonly text: string;
          readonly min: string;
          readonly max: string;
          readonly step?: string;
      })
    | EditorRendererSurface;
export type EditorObservation =
    | { readonly kind: 'text'; readonly surface: EditorSurfaceIdentity; readonly text: string }
    | {
          readonly kind: 'boolean';
          readonly surface: EditorSurfaceIdentity;
          readonly checked: boolean;
      }
    | {
          readonly kind: 'selection';
          readonly surface: EditorSurfaceIdentity;
          readonly token: string;
      }
    | {
          readonly kind: 'native-input';
          readonly surface: EditorSurfaceIdentity;
          readonly text: string;
      }
    | { readonly kind: 'page'; readonly direction: ChoicePageDirection };
export interface EditorObservationResult {
    /** Admission to the host's intent channel, not validity, persistence or server acceptance. */
    readonly admitted: boolean;
    readonly reconcile: 'none' | 'surface';
}
export interface EditorPaging {
    readonly previous: boolean;
    readonly next: boolean;
    readonly busy: boolean;
    readonly label?: string;
    readonly error?: string;
}
/** Host-owned resolved renderer resource. The presentation cannot choose its implementation. */
export interface EditorRendererAttachment {
    update(context: EditorPresentationContext, surface: EditorRendererSurface): void;
    focus(): boolean;
    active(): boolean;
    reconcile(): void;
    destroy(): void;
}
/** Structural admission only; host resources retain ownership of their implementation. */
export function isEditorRendererAttachment(value: unknown): boolean {
    return (
        value !== null &&
        (typeof value === 'object' || typeof value === 'function') &&
        ['update', 'focus', 'active', 'reconcile', 'destroy'].every(
            (name) => typeof Reflect.get(value, name) === 'function',
        )
    );
}
export interface EditorPresentationContext {
    readonly key: EditorKey;
    readonly binding: EditorBindingIdentity;
    readonly channel: 'scalar' | 'lossless';
    readonly surfaces: readonly EditorSurface[];
    readonly paging?: EditorPaging;
    /** Must be captured at the originating interaction, including deferred page requests. */
    readonly observe: (observation: EditorObservation) => EditorObservationResult;
    /** Only the functional host mounts its already admitted renderer in this owned container. */
    readonly attachRenderer?: (
        target: ViewContainerRef,
        surface: EditorRendererSurface,
    ) => EditorRendererAttachment;
}
export interface EditorPresentation {
    readonly context: InputSignal<EditorPresentationContext>;
    focus(role: EditorRole): boolean;
    reconcile(surface: EditorSurfaceIdentity): void;
    /** Optional role capture for more precise logical focus restoration after replacement. */
    activeRole?(): EditorRole | undefined;
}
export type EditorPresentations = Readonly<Partial<Record<EditorKey, Type<EditorPresentation>>>>;
export interface EditorResolution {
    readonly key: EditorKey;
    readonly component: Type<EditorPresentation>;
    readonly source: 'active' | 'default' | 'legacy';
}
export function isEditorKey(value: unknown): value is EditorKey {
    return typeof value === 'string' && (EDITOR_KEYS as readonly string[]).includes(value);
}
/** Shared admission for the typed editor map and the sparse editor family. */
export function validateEditorPresentation(value: unknown): Type<EditorPresentation> {
    const component = value as Type<EditorPresentation>;
    const mirror = typeof component === 'function' ? reflectComponentType(component) : null;
    if (
        !mirror?.isStandalone ||
        !mirror.inputs.some((input) => input.templateName === 'context') ||
        typeof component.prototype.focus !== 'function' ||
        typeof component.prototype.reconcile !== 'function'
    )
        throw new Error('Invalid editor presentation contract');
    return component;
}
export function snapshotEditorPresentations(
    value: EditorPresentations | undefined,
): EditorPresentations {
    const snapshot: Partial<Record<EditorKey, Type<EditorPresentation>>> = Object.create(null);
    if (value === undefined) return Object.freeze(snapshot);
    if (
        !value ||
        typeof value !== 'object' ||
        ![Object.prototype, null].includes(Object.getPrototypeOf(value))
    )
        throw new Error('Invalid editor presentation collection');
    for (const key of Reflect.ownKeys(value)) {
        const descriptor = Object.getOwnPropertyDescriptor(value, key)!;
        if (!isEditorKey(key) || !('value' in descriptor) || !descriptor.enumerable)
            throw new Error('Unknown or invalid editor key');
        const component = validateEditorPresentation(descriptor.value);
        snapshot[key] = component;
    }
    return Object.freeze(snapshot);
}

/** Detach display data only. Callbacks and opaque resource identities retain their references. */
export function snapshotEditorContext(
    context: EditorPresentationContext,
): EditorPresentationContext {
    const object = (value: unknown) => value !== null && typeof value === 'object';
    const bool = (value: unknown) => typeof value === 'boolean';
    const optionalText = (value: unknown) => value === undefined || typeof value === 'string';
    const dense = (value: unknown): value is readonly unknown[] =>
        Array.isArray(value) &&
        Object.keys(value).length === value.length &&
        Array.from(value).every((item) => item !== undefined);
    if (
        !context ||
        !isEditorKey(context.key) ||
        !object(context.binding) ||
        !['scalar', 'lossless'].includes(context.channel) ||
        typeof context.observe !== 'function' ||
        !dense(context.surfaces) ||
        (context.attachRenderer !== undefined && typeof context.attachRenderer !== 'function')
    )
        throw new Error('Invalid editor presentation context');
    const identities = new Set<object>(),
        ids = new Set<string>();
    const surfaces = context.surfaces.map((surface) => {
        const access = surface?.access;
        if (
            !surface ||
            !object(surface.identity) ||
            identities.has(surface.identity) ||
            !access ||
            typeof access.id !== 'string' ||
            !access.id.trim() ||
            ids.has(access.id) ||
            typeof access.label !== 'string' ||
            (access.compactLabel !== undefined && !bool(access.compactLabel)) ||
            (access.dirty !== undefined && !bool(access.dirty)) ||
            !dense(access.describedBy) ||
            !access.describedBy.every((id) => typeof id === 'string' && !!id.trim()) ||
            ![access.invalid, access.disabled, access.readOnly].every(bool)
        )
            throw new Error('Invalid editor surface');
        identities.add(surface.identity);
        ids.add(access.id);
        const base = {
            identity: surface.identity,
            access: Object.freeze({
                id: access.id,
                label: access.label,
                ...(access.compactLabel !== undefined ? { compactLabel: access.compactLabel } : {}),
                ...(access.dirty !== undefined ? { dirty: access.dirty } : {}),
                describedBy: Object.freeze([...access.describedBy]),
                invalid: access.invalid,
                disabled: access.disabled,
                readOnly: access.readOnly,
            }),
        };
        switch (surface.kind) {
            case 'text':
                if (
                    !['value', 'draft'].includes(surface.role) ||
                    typeof surface.text !== 'string' ||
                    !bool(surface.multiline) ||
                    (surface.numeric !== undefined &&
                        (surface.multiline ||
                            surface.money !== undefined ||
                            !object(surface.numeric) ||
                            !['integer', 'decimal'].includes(surface.numeric.kind) ||
                            (surface.numeric.unit !== undefined &&
                                surface.numeric.unit !== 'percent') ||
                            typeof surface.numeric.decimalSeparator !== 'string' ||
                            !/^[^\p{L}\p{N}\s+\-]$/u.test(surface.numeric.decimalSeparator) ||
                            (surface.numeric.kind === 'integer' &&
                                surface.numeric.decimalSeparator !== '.'))) ||
                    (surface.money !== undefined &&
                        (surface.multiline ||
                            !object(surface.money) ||
                            typeof surface.money.currency !== 'string' ||
                            !/^[A-Z]{3}$/.test(surface.money.currency) ||
                            typeof surface.money.label !== 'string' ||
                            !surface.money.label.trim() ||
                            !['before', 'after'].includes(surface.money.position) ||
                            !Number.isInteger(surface.money.scale) ||
                            surface.money.scale < 0 ||
                            surface.money.scale > 100 ||
                            (surface.money.decimalSeparator !== undefined &&
                                (typeof surface.money.decimalSeparator !== 'string' ||
                                    !/^[^\p{L}\p{N}\s+\-]$/u.test(
                                        surface.money.decimalSeparator,
                                    )))))
                )
                    break;
                return Object.freeze({
                    ...base,
                    kind: surface.kind,
                    role: surface.role,
                    text: surface.text,
                    multiline: surface.multiline,
                    ...(surface.numeric === undefined
                        ? {}
                        : {
                              numeric: Object.freeze({
                                  kind: surface.numeric.kind,
                                  decimalSeparator: surface.numeric.decimalSeparator,
                                  ...(surface.numeric.unit === undefined
                                      ? {}
                                      : { unit: surface.numeric.unit }),
                              }),
                          }),
                    ...(surface.money === undefined
                        ? {}
                        : {
                              money: Object.freeze({
                                  currency: surface.money.currency,
                                  label: surface.money.label,
                                  position: surface.money.position,
                                  scale: surface.money.scale,
                                  ...(surface.money.decimalSeparator === undefined
                                      ? {}
                                      : { decimalSeparator: surface.money.decimalSeparator }),
                              }),
                          }),
                });
            case 'boolean':
                if (surface.role !== 'value' || !bool(surface.checked)) break;
                return Object.freeze({
                    ...base,
                    kind: surface.kind,
                    role: surface.role,
                    checked: surface.checked,
                });
            case 'native':
                if (
                    surface.role !== 'assistant' ||
                    !['date', 'time'].includes(surface.type) ||
                    ![surface.text, surface.min, surface.max].every(
                        (value) => typeof value === 'string',
                    ) ||
                    !optionalText(surface.step)
                )
                    break;
                return Object.freeze({
                    ...base,
                    kind: surface.kind,
                    role: surface.role,
                    type: surface.type,
                    text: surface.text,
                    min: surface.min,
                    max: surface.max,
                    ...(surface.step === undefined ? {} : { step: surface.step }),
                });
            case 'selection': {
                if (
                    surface.role !== 'value' ||
                    typeof surface.selected !== 'string' ||
                    !dense(surface.options)
                )
                    break;
                const tokens = new Set<string>();
                const options = surface.options.map((option) => {
                    if (
                        !option ||
                        typeof option.token !== 'string' ||
                        tokens.has(option.token) ||
                        typeof option.label !== 'string' ||
                        !bool(option.disabled)
                    )
                        throw new Error('Invalid editor option');
                    tokens.add(option.token);
                    return Object.freeze({
                        token: option.token,
                        label: option.label,
                        disabled: option.disabled,
                    });
                });
                if (!tokens.has(surface.selected)) break;
                return Object.freeze({
                    ...base,
                    kind: surface.kind,
                    role: surface.role,
                    selected: surface.selected,
                    options: Object.freeze(options),
                });
            }
            case 'renderer':
                if (surface.role !== 'value' || !context.attachRenderer) break;
                return Object.freeze({ ...base, kind: surface.kind, role: surface.role });
        }
        throw new Error('Invalid editor surface protocol');
    });
    const page = context.paging;
    if (
        page &&
        (![page.previous, page.next, page.busy].every(bool) ||
            !optionalText(page.label) ||
            !optionalText(page.error))
    )
        throw new Error('Invalid editor paging');
    if (page !== undefined && !object(page)) throw new Error('Invalid editor paging');
    return Object.freeze({
        key: context.key,
        binding: context.binding,
        channel: context.channel,
        surfaces: Object.freeze(surfaces),
        observe: context.observe,
        ...(page
            ? {
                  paging: Object.freeze({
                      previous: page.previous,
                      next: page.next,
                      busy: page.busy,
                      ...(page.label === undefined ? {} : { label: page.label }),
                      ...(page.error === undefined ? {} : { error: page.error }),
                  }),
              }
            : {}),
        ...(context.attachRenderer ? { attachRenderer: context.attachRenderer } : {}),
    });
}
