/**
 * SPDX-License-Identifier: Apache-2.0
 * Modified for AUR; see NOTICE for provenance and changes.
 */
import { Type } from '@angular/core';
import type { ThemeComponents } from '../form/form-definition.js';
import { OptionalControlRenderer } from './optional-controls.js';
import { FieldRenderer } from '../field-types/renderer-context.js';
import type { PasswordPresentation } from '../form/password-presentation.js';
import type { IconCollection } from './icons.js';
import type { EditorPresentations } from '../editor/editor-presentation.js';
import type { PresentationFamilies, PresentationFamily } from './presentation-family.js';
export type { PresentationFamilies, PresentationFamily } from './presentation-family.js';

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
    FieldPassword: 'field.PASSWORD',
} as const;
export type ThemeArtifact = (typeof ThemeArtifact)[keyof typeof ThemeArtifact];
/** Ordinary value-carrying field artifacts; password is a separate sensitive contract. */
export type FieldArtifact = Exclude<
    Extract<ThemeArtifact, `field.${string}`>,
    typeof ThemeArtifact.FieldPassword
>;
export type StructureArtifact = Exclude<
    ThemeArtifact,
    FieldArtifact | typeof ThemeArtifact.FieldPassword
>;
export function isFieldArtifact(value: unknown): value is FieldArtifact {
    return (
        typeof value === 'string' &&
        value.startsWith('field.') &&
        value !== ThemeArtifact.FieldPassword &&
        THEME_ARTIFACTS.includes(value as ThemeArtifact)
    );
}
export type ThemeArtifacts = Readonly<
    Record<StructureArtifact, Type<unknown>> &
        Record<FieldArtifact, Type<FieldRenderer>> &
        Record<typeof ThemeArtifact.FieldPassword, Type<PasswordPresentation>>
>;
export const THEME_ARTIFACTS: readonly ThemeArtifact[] = Object.freeze(
    Object.values(ThemeArtifact),
);
export const ThemeId = {
    Default: 'default',
} as const;
export type NavigationInteractionMode = 'transient' | 'permanent';
export interface NavigationInteractionPolicy {
    readonly exclusiveExpansion: boolean;
    readonly closeOnOutsideInteraction: boolean;
    readonly closeOnTerminalActivation: boolean;
}
export type NavigationInteractionPolicies = Readonly<
    Partial<Record<NavigationInteractionMode, Partial<NavigationInteractionPolicy>>>
>;
export interface ThemeDefinition {
    readonly id: string;
    readonly cssClass: string;
    /** Inheritance of interaction policies only, not presentation artifacts. */
    readonly interactionPolicyBase?: string;
    readonly navigationPolicies?: NavigationInteractionPolicies;
    readonly overrides?: Partial<ThemeArtifacts>;
    readonly components?: Partial<ThemeComponents>;
    readonly controls?: Readonly<Record<string, OptionalControlRenderer>>;
    readonly icons?: IconCollection;
    readonly editors?: EditorPresentations;
    /** Sparse independent presentation slots; omission keeps existing representations. */
    readonly presentationFamilies?: PresentationFamilies;
    /** Compatible shorthand for presentationFamilies.fieldFrame. */
    readonly fieldFrame?: PresentationFamily;
}

/** Registry-owned immutable snapshot; omitted input collections are always present. */
export interface RegisteredThemeDefinition extends ThemeDefinition {
    readonly presentationFamilies: PresentationFamilies;
    readonly icons: IconCollection;
    readonly editors: EditorPresentations;
    readonly overrides: Partial<ThemeArtifacts>;
    readonly components: Partial<ThemeComponents>;
    readonly controls: Readonly<Record<string, OptionalControlRenderer>>;
}
