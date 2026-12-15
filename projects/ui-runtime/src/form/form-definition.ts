import type { EditingInput } from '../state/document-state.js';
/** SPDX-License-Identifier: Apache-2.0 */
import type { InputSignal, Type } from '@angular/core';
import type { OfficialIconName } from '../theme/icons.js';
import type { FieldArtifact } from '../theme/theme-definition.js';
import type { FieldRendererContext, FieldValue } from '../field-types/renderer-context.js';
import type { FormCollection } from '../grid/grid-definition.js';
import type { PresencePresentation } from '../editor/presence-presentation.js';
import type { MenuPresentationType } from '../menu/menu-presentation.js';
import type { MenuOverflowPresentation } from '../menu/menu-overflow-presentation.js';
import type { FormActionsPresentation } from './form-actions-presentation.js';
import type {
    FormGroupPresentation,
    FormSectionPresentation,
} from './form-container-presentation.js';
import type { FormTabsPresentation } from './form-tabs-presentation.js';
import type { FormBodyPresentation } from './form-body-presentation.js';
import type { FormTextPresentation } from './form-text-presentation.js';
import type { ListQueryPresentation } from '../grid/list-query-presentation.js';
import type { ListPaginationPresentation } from '../grid/list-pagination-presentation.js';
import type { ListGridBodyPresentation } from '../grid/list-grid-body.js';
import type { DetailActionsPresentation } from '../grid/detail-actions-presentation.js';
import type { DetailGridBodyPresentation } from '../grid/detail-grid-body.js';
import type { FeedbackMessagesPresentation } from '../feedback/feedback-messages-presentation.js';
import type { FeedbackSummaryPresentation } from '../feedback/feedback-summary-presentation.js';

export type PathSegment =
    | { readonly kind: 'property'; readonly name: string }
    | { readonly kind: 'row'; readonly key: string };
export type ValuePath = readonly PathSegment[];
export interface ContextAction {
    readonly id: string;
    /** Optional semantic artwork; the label remains the accessible action name. */
    readonly icon?: OfficialIconName;
    readonly label: string;
    readonly enabled: boolean;
}
/** Named parameter bound to an eligible field of the current editing document. */
export interface ActionParameterBinding {
    readonly name: string;
    readonly path: ValuePath;
    /** Defaults to true; false permits a validated absent slot to be omitted. */
    readonly required?: boolean;
    /** Defaults to false; true still requires the field definition to allow null. */
    readonly nullable?: boolean;
    /** Explicitly permit a locally parsed value requiring authoritative deferred checks. */
    readonly allowDeferred?: boolean;
}
/** Business parameter metadata belongs to the form catalogue, not the presentation port. */
export interface FormActionDefinition extends ContextAction {
    readonly parameters?: readonly ActionParameterBinding[];
}
export interface FormActionReference {
    readonly id: string;
}
export interface FormField {
    readonly id: string;
    readonly path: ValuePath;
    readonly kind?: 'artifact';
    readonly artifact: FieldArtifact;
    readonly controlId?: never;
    readonly excluded?: boolean;
}
/** Optional-control fields retain the request exclusively in renderer context.control. */
export interface OptionalControlFormField {
    readonly id: string;
    readonly path: ValuePath;
    readonly kind: 'control';
    readonly controlId: string;
    readonly artifact?: never;
    readonly excluded?: boolean;
}
export type FormFieldDefinition = FormField | OptionalControlFormField;
export type FormFieldContexts = Readonly<Record<string, FieldRendererContext>>;
/** Effective field/action catalogue. Applications perform authorization before supplying it. */
export interface FormDefinition {
    readonly collections?: readonly FormCollection[];
    readonly id: string;
    readonly label: string;
    readonly fields: readonly FormFieldDefinition[];
    readonly actions?: readonly FormActionDefinition[];
}
/** Application template identities, rendered after fields and collections in this group. */
export interface FormSlotReference {
    readonly id: string;
}
export interface LayoutGroup {
    readonly slots?: readonly FormSlotReference[];
    readonly collections?: readonly ValuePath[];
    readonly id: string;
    readonly label?: string;
    readonly fields: readonly ValuePath[];
}
export interface LayoutSection {
    readonly id: string;
    readonly label?: string;
    readonly collapsible: boolean;
    readonly initiallyCollapsed: boolean;
    readonly groups: readonly LayoutGroup[];
    readonly actions: readonly FormActionReference[];
}
export interface LayoutTab {
    readonly id: string;
    readonly label?: string;
    readonly sections: readonly LayoutSection[];
    readonly actions: readonly FormActionReference[];
}
export interface FormLayout {
    readonly tabs: readonly LayoutTab[];
    readonly actions: readonly FormActionReference[];
}
export interface FormDiagnostic {
    readonly code:
        | 'unknown-slot'
        | 'duplicate-slot'
        | 'unknown-field'
        | 'duplicate-field'
        | 'excluded-field'
        | 'unknown-action'
        | 'duplicate-action'
        | 'unknown-collection'
        | 'duplicate-collection'
        | 'excluded-collection';
    readonly path?: ValuePath;
    readonly id?: string;
}
export interface FormFieldChange {
    readonly id: string;
    readonly path: ValuePath;
    readonly value: FieldValue;
}
/** Opt-in lossless channel. It never also emits fieldChange for the same edit. */
export interface FormFieldEdit {
    readonly id: string;
    readonly path: ValuePath;
    readonly input: EditingInput;
}
export interface FormFieldPage {
    readonly id: string;
    readonly path: ValuePath;
    readonly direction: import('../selector/choice-options.js').ChoicePageDirection;
}
/** User left an editable opted-in field; the application owns the presentation transition. */
export type FormFieldTouch = Pick<FormFieldEdit, 'id' | 'path'>;
/** Visual state only. This is not a document editing or dirty-state model. */
export interface FormViewState {
    readonly touchedPaths?: readonly ValuePath[];
    readonly submitted?: boolean;
    readonly selectedTab?: string;
    readonly sections?: readonly {
        readonly tabId: string;
        readonly sectionId: string;
        readonly collapsed: boolean;
    }[];
}
export interface FormPresentationContext {
    readonly id: string;
    readonly label: string;
}
/** Presentation wraps host-owned content; it never owns data, tabs or field views. */
export interface FormPresentation {
    readonly context: InputSignal<FormPresentationContext>;
}
export interface ThemeComponents {
    readonly form: Type<FormPresentation>;
    readonly listGrid?: Type<FormPresentation>;
    readonly detailGrid?: Type<FormPresentation>;
    /** Controlled presence presentation, not a projecting frame. */
    readonly presence?: Type<PresencePresentation>;
    /** Controlled typed-menu presentation, independent of shell placement. */
    readonly menu?: MenuPresentationType;
    /** Controlled overflow frame with retained menu content. */
    readonly menuOverflow?: Type<MenuOverflowPresentation>;
    /** Controlled contextual action group. */
    readonly formActions?: Type<FormActionsPresentation>;
    readonly formGroup?: Type<FormGroupPresentation>;
    readonly formSection?: Type<FormSectionPresentation>;
    readonly formTabs?: Type<FormTabsPresentation>;
    readonly formBody?: Type<FormBodyPresentation>;
    /** Passive field help and composition-empty text, without feedback semantics. */
    readonly formText?: Type<FormTextPresentation>;
    readonly listQuery?: Type<ListQueryPresentation>;
    readonly listPagination?: Type<ListPaginationPresentation>;
    readonly listGridBody?: Type<ListGridBodyPresentation>;
    readonly detailRowActions?: Type<DetailActionsPresentation>;
    readonly detailCollectionActions?: Type<DetailActionsPresentation>;
    readonly detailGridBody?: Type<DetailGridBodyPresentation>;
    readonly feedbackMessages?: Type<FeedbackMessagesPresentation>;
    readonly feedbackSummary?: Type<FeedbackSummaryPresentation>;
}
