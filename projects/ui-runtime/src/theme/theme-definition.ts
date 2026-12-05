/**
 * SPDX-License-Identifier: Apache-2.0
 * Modified for AUR; see NOTICE for provenance and changes.
 */
import { Type } from '@angular/core';
import type { ThemeComponents } from '../form/form-definition.js';
import { OptionalControlRenderer } from './optional-controls.js';
import { FieldRenderer } from '../field-types/renderer-context.js';
import type { IconCollection } from './icons.js';
import type { EditorPresentations } from '../editor/editor-presentation.js';

export const ThemeArtifact = {
    Shell: 'shell',
    Navigation: 'navigation',
    Panel: 'panel',
    FieldBoolean: 'field.BOOLEAN',
    FieldString: 'field.STRING',
    FieldText: 'field.TEXT',
    FieldInteger: 'field.INTEGER',
    FieldDecimal: 'field.DECIMAL',
    FieldUuid: 'field.UUID',
    FieldDate: 'field.DATE',
    FieldTime: 'field.TIME',
    FieldDatetime: 'field.DATETIME',
    FieldEnum: 'field.ENUM',
    FieldBinary: 'field.BINARY',
} as const;
export type ThemeArtifact = (typeof ThemeArtifact)[keyof typeof ThemeArtifact];
export type FieldArtifact = Extract<ThemeArtifact, `field.${string}`>;
export type StructureArtifact = Exclude<ThemeArtifact, FieldArtifact>;
export type ThemeArtifacts = Readonly<
    Record<StructureArtifact, Type<unknown>> & Record<FieldArtifact, Type<FieldRenderer>>
>;
export const THEME_ARTIFACTS: readonly ThemeArtifact[] = Object.freeze(
    Object.values(ThemeArtifact),
);
export const ThemeId = {
    Default: 'default',
} as const;
export interface ThemeDefinition {
    readonly id: string;
    readonly cssClass: string;
    readonly overrides?: Partial<ThemeArtifacts>;
    readonly components?: Partial<ThemeComponents>;
    readonly controls?: Readonly<Record<string, OptionalControlRenderer>>;
    readonly icons?: IconCollection;
    readonly editors?: EditorPresentations;
}

/** Registry-owned immutable snapshot; omitted input collections are always present. */
export interface RegisteredThemeDefinition extends ThemeDefinition {
    readonly icons: IconCollection;
    readonly editors: EditorPresentations;
    readonly overrides: Partial<ThemeArtifacts>;
    readonly components: Partial<ThemeComponents>;
    readonly controls: Readonly<Record<string, OptionalControlRenderer>>;
}
