/** SPDX-License-Identifier: Apache-2.0; Modified for AUR; see NOTICE for provenance and changes. */
import {
    ThemeArtifact,
    ThemeId,
    type ThemeArtifacts,
    type ThemeDefinition,
    AurEditorValuePresentation,
    AurPresencePresentation,
    AurMenuPresentation,
    AurMenuOverflowPresentation,
    AurFormActionsPresentation,
    AurFormGroupPresentation,
    AurFormSectionPresentation,
    AurFormTabsPresentation,
    AurFormBodyPresentation,
    AurFormTextPresentation,
    AurListQueryPresentation,
    AurListPaginationPresentation,
    AurListGridBodyPresentation,
    AurDetailActionsPresentation,
    AurDetailGridBodyPresentation,
    AurFeedbackMessagesPresentation,
    AurFeedbackSummaryPresentation,
    type EditorKey,
    type EditorPresentation,
} from '@alxarafe/ui-runtime';
import type { Type } from '@angular/core';
export { AurEditorValuePresentation as DefaultEditorPresentation } from '@alxarafe/ui-runtime';
export { AurPresencePresentation as DefaultPresencePresentation } from '@alxarafe/ui-runtime';
export { AurMenuPresentation as DefaultMenuPresentation } from '@alxarafe/ui-runtime';
export { AurMenuOverflowPresentation as DefaultMenuOverflowPresentation } from '@alxarafe/ui-runtime';
export { AurFormActionsPresentation as DefaultFormActionsPresentation } from '@alxarafe/ui-runtime';
export {
    AurFormGroupPresentation as DefaultFormGroupPresentation,
    AurFormSectionPresentation as DefaultFormSectionPresentation,
} from '@alxarafe/ui-runtime';
export { AurFormTabsPresentation as DefaultFormTabsPresentation } from '@alxarafe/ui-runtime';
export { AurFormBodyPresentation as DefaultFormBodyPresentation } from '@alxarafe/ui-runtime';
export { AurFormTextPresentation as DefaultFormTextPresentation } from '@alxarafe/ui-runtime';
export { AurListQueryPresentation as DefaultListQueryPresentation } from '@alxarafe/ui-runtime';
export { AurListPaginationPresentation as DefaultListPaginationPresentation } from '@alxarafe/ui-runtime';
export { AurListGridBodyPresentation as DefaultListGridBodyPresentation } from '@alxarafe/ui-runtime';
export { AurDetailActionsPresentation as DefaultDetailActionsPresentation } from '@alxarafe/ui-runtime';
export { AurDetailGridBodyPresentation as DefaultDetailGridBodyPresentation } from '@alxarafe/ui-runtime';
export { AurFeedbackMessagesPresentation as DefaultFeedbackMessagesPresentation } from '@alxarafe/ui-runtime';
export { AurFeedbackSummaryPresentation as DefaultFeedbackSummaryPresentation } from '@alxarafe/ui-runtime';
export const DEFAULT_EDITORS = Object.freeze({
    'field.BOOLEAN': AurEditorValuePresentation,
    'field.STRING': AurEditorValuePresentation,
    'field.TEXT': AurEditorValuePresentation,
    'field.INTEGER': AurEditorValuePresentation,
    'field.DECIMAL': AurEditorValuePresentation,
    'field.UUID': AurEditorValuePresentation,
    'field.DATE': AurEditorValuePresentation,
    'field.TIME': AurEditorValuePresentation,
    'field.DATETIME': AurEditorValuePresentation,
    'field.ENUM': AurEditorValuePresentation,
    'field.BINARY': AurEditorValuePresentation,
    'choice-selector': AurEditorValuePresentation,
    'optional-control': AurEditorValuePresentation,
} satisfies Record<EditorKey, Type<EditorPresentation>>);
import { DefaultShell, DefaultNavigation, DefaultPanel } from './structure.js';
import { DEFAULT_ICONS } from './icons.js';
export { DEFAULT_ICONS, DefaultIcon } from './icons.js';
import {
    DefaultBooleanRenderer,
    DefaultStringRenderer,
    DefaultTextRenderer,
    DefaultNumberRenderer,
    DefaultDateRenderer,
    DefaultTimeRenderer,
    DefaultEnumRenderer,
    DefaultBinaryRenderer,
} from './fields.js';

export { DefaultShell, DefaultNavigation, DefaultPanel };
export {
    DefaultBooleanRenderer,
    DefaultStringRenderer,
    DefaultTextRenderer,
    DefaultNumberRenderer,
    DefaultDateRenderer,
    DefaultTimeRenderer,
    DefaultEnumRenderer,
    DefaultBinaryRenderer,
};

export const DEFAULT_ARTIFACTS = Object.freeze({
    [ThemeArtifact.Shell]: DefaultShell,
    [ThemeArtifact.Navigation]: DefaultNavigation,
    [ThemeArtifact.Panel]: DefaultPanel,
    [ThemeArtifact.FieldBoolean]: DefaultBooleanRenderer,
    [ThemeArtifact.FieldString]: DefaultStringRenderer,
    [ThemeArtifact.FieldText]: DefaultTextRenderer,
    [ThemeArtifact.FieldInteger]: DefaultNumberRenderer,
    [ThemeArtifact.FieldDecimal]: DefaultNumberRenderer,
    [ThemeArtifact.FieldUuid]: DefaultStringRenderer,
    [ThemeArtifact.FieldDate]: DefaultDateRenderer,
    [ThemeArtifact.FieldTime]: DefaultTimeRenderer,
    [ThemeArtifact.FieldDatetime]: DefaultStringRenderer,
    [ThemeArtifact.FieldEnum]: DefaultEnumRenderer,
    [ThemeArtifact.FieldBinary]: DefaultBinaryRenderer,
} satisfies ThemeArtifacts);

export const DEFAULT_THEME: ThemeDefinition = Object.freeze({
    id: ThemeId.Default,
    cssClass: 'theme-default',
    overrides: DEFAULT_ARTIFACTS,
    icons: DEFAULT_ICONS,
    editors: DEFAULT_EDITORS,
    components: Object.freeze({
        presence: AurPresencePresentation,
        menu: AurMenuPresentation,
        menuOverflow: AurMenuOverflowPresentation,
        formActions: AurFormActionsPresentation,
        formGroup: AurFormGroupPresentation,
        formSection: AurFormSectionPresentation,
        formTabs: AurFormTabsPresentation,
        formBody: AurFormBodyPresentation,
        formText: AurFormTextPresentation,
        listQuery: AurListQueryPresentation,
        listPagination: AurListPaginationPresentation,
        listGridBody: AurListGridBodyPresentation,
        detailRowActions: AurDetailActionsPresentation,
        detailCollectionActions: AurDetailActionsPresentation,
        detailGridBody: AurDetailGridBodyPresentation,
        feedbackMessages: AurFeedbackMessagesPresentation,
        feedbackSummary: AurFeedbackSummaryPresentation,
    }),
});
