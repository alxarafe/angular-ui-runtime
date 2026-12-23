/** Technical bootstrap marker. No business or metadata API is defined yet. */
export const UI_RUNTIME_VERSION = '0.9.0-beta.2-dev.1';
export { formatAurValue } from './i18n/value-format.js';
export type { AurValueFormat } from './i18n/value-format.js';
export { createAurMoneyProfile } from './i18n/money-profile.js';
export type {
    AurMoneyOptions,
    AurMoneyDecimalPolicy,
    AurMoneyProfile,
} from './i18n/money-profile.js';
export { AurFormatter } from './i18n/i18n.js';
export { AurFormattedValue } from './i18n/value-formatter.js';

export * from './theme/theme-definition.js';
export * from './theme/theme-runtime.js';
export { provideFieldFrame, providePresentationFamilies } from './theme/presentation-family.js';
export * from './theme/icons.js';
export { AurIcon } from './theme/aur-icon.js';
export { AurActionHint } from './theme/action-hint.js';
export { AurActionFace, AurPassiveFace, actionFaceId } from './theme/action-face.js';
export type { ActionFaceIdentity, PassiveFaceIdentity } from './theme/action-face.js';
export * from './field-types/renderer-context.js';
export { EDITOR_KEYS, createEditorSurfaceIdentity } from './editor/editor-presentation.js';
export type {
    EditorKey,
    EditorRole,
    EditorSurfaceIdentity,
    EditorAccess,
    EditorOption,
    EditorSurface,
    EditorRendererSurface,
    EditorRendererAttachment,
    EditorObservation,
    EditorObservationResult,
    EditorPaging,
    EditorPresentationContext,
    EditorPresentation,
    EditorPresentations,
    EditorResolution,
} from './editor/editor-presentation.js';
export { AurEditorValuePresentation } from './editor/editor-value-presentation.js';
export { AurEditorPresentationOutlet } from './editor/editor-presentation-outlet.js';
export { AurEditorRendererOutlet } from './editor/editor-renderer-outlet.js';
export { AurPresencePresentation } from './editor/presence-presentation.js';
export { AurPresencePresentationOutlet } from './editor/presence-presentation-outlet.js';
export type {
    PresenceState,
    PresenceAction,
    PresenceActionPresentation,
    PresencePresentationContext,
    PresencePresentation,
} from './editor/presence-presentation.js';
export {
    createEditorBindingIdentity,
    type EditorBindingIdentity,
} from './editor/editor-identity.js';
export * from './structure/theme-ports.js';
export {
    ThemeShellOutlet,
    ThemeNavigationOutlet,
    ThemePanelOutlet,
} from './structure/theme-outlets.js';

export { ThemeScope } from './structure/theme-scope.js';
export * from './structure/link-activation.js';

export type {
    ControlDomain,
    ControlRequest,
    ControlPresentation,
    OptionalControlDefinition,
    OptionalControlRenderer,
    ControlResolution,
} from './theme/optional-controls.js';

export type {
    PathSegment,
    ValuePath,
    ContextAction,
    ActionParameterBinding,
    FormActionDefinition,
    FormActionReference,
    FormField,
    OptionalControlFormField,
    FormFieldDefinition,
    FormFieldContexts,
    FormDefinition,
    LayoutGroup,
    LayoutSection,
    LayoutTab,
    FormLayout,
    FormDiagnostic,
    FormFieldChange,
    FormViewState,
    FormPresentationContext,
    FormPresentation,
    ThemeComponents,
} from './form/form-definition.js';
export { composeForm, formPathKey } from './form/compose-form.js';
export type {
    ComposedGroup,
    ComposedSection,
    ComposedTab,
    FormComposition as FormCompositionResult,
} from './form/compose-form.js';
export { FormComposition } from './form/form-composition.js';
export { SemanticField } from './form/semantic-field.js';
export { PasswordField } from './form/password-field.js';
export type {
    PasswordPresentation,
    PasswordPresentationContext,
} from './form/password-presentation.js';
export { resolveDocumentAction, resolveDetailGridAction } from './editor/document-actions.js';
export type {
    DocumentActionRequest,
    DetailGridActionRequest,
    DocumentActionResult,
    DocumentActionDiagnostic,
    DocumentActionDiagnosticCode,
    DocumentActionIntent,
} from './editor/document-actions.js';
export type {
    DetailGridActionSelection,
    DetailGridRowActionDefinition,
} from './grid/detail-business-actions.js';
export type { ListGridActionScope, ListGridActionSelection } from './grid/list-business-actions.js';
export type { ListGridRow } from './grid/grid-definition.js';
export { ListGrid, DetailGrid } from './grid/grid.js';
export { AurListQueryPresentation } from './grid/list-query-presentation.js';
export type {
    ListQueryPresentation,
    ListQueryPresentationContext,
} from './grid/list-query-presentation.js';
export { AurListPaginationPresentation } from './grid/list-pagination-presentation.js';
export type {
    ListPaginationPresentation,
    ListPaginationPresentationContext,
} from './grid/list-pagination-presentation.js';
export { AurListGridBodyPresentation } from './grid/list-grid-body.js';
export type {
    ListGridBodyPresentation,
    ListGridBodyPresentationContext,
    ListGridBodyRow,
    ListGridBodyIntent,
    ListGridBodyFocusTarget,
    ListGridFocusTarget,
    ListGridRangeStep,
} from './grid/list-grid-body.js';
export { AurDetailActionsPresentation } from './grid/detail-actions-presentation.js';
export type {
    DetailActionId,
    DetailAction,
    DetailActionsPresentationContext,
    DetailActionsPresentation,
} from './grid/detail-actions-presentation.js';
export { AurDetailGridBodyPresentation } from './grid/detail-grid-body.js';
export { AurDetailGridPlacement } from './grid/detail-grid-placement.js';
export type {
    DetailGridBodyPresentation,
    DetailGridBodyContext,
    DetailGridBodyRow,
    DetailGridPlacement,
} from './grid/detail-grid-body.js';
export type {
    GridColumn,
    GridRow,
    ListGridContext,
    DetailGridColumn,
    DetailGridRow,
    DetailGridContext,
    DetailGridChange,
    FormCollection,
    FormCollectionContexts,
} from './grid/grid-definition.js';

export { exactNumericEqual } from './state/exact-numeric.js';
export type { NumericSemantics } from './state/exact-numeric.js';
export { validateField } from './validation/validate-field.js';
export { validateDocument } from './validation/validate-document.js';
export type {
    ApplicationDocumentValidator,
    ApplicationValidationIssue,
    DocumentValidationIssue,
    ValidationFieldDefinition,
    FieldValidationPlan,
    ObjectValidationPlan,
    CollectionValidationPlan,
    ValidationPlanNode,
    DocumentValidationRequest,
    DocumentValidationState,
    DocumentFieldValidation,
    DocumentStructureDiagnosticCode,
    DocumentStructureDiagnostic,
    DocumentDiagnostic,
    DocumentValidationResult,
} from './validation/validate-document.js';
export type {
    IntegerBound,
    IntegerFieldDefinition,
    DecimalBound,
    DecimalFieldDefinition,
    TextConstraints,
    PatternConstraint,
    DeferredCheck,
    PatternDiagnostic,
    PatternDiagnosticCode,
    StringFieldDefinition,
    TextFieldDefinition,
    BooleanFieldDefinition,
    EnumFieldDefinition,
    BinaryFieldDefinition,
    UuidFieldDefinition,
    DateFieldDefinition,
    TimeFieldDefinition,
    DateTimeFieldDefinition,
    TemporalBound,
    TemporalConstraints,
    LocalValidationCode,
    DefinitionDiagnosticCode,
    ValidationIssue,
    DefinitionDiagnostic,
    FieldValidationResult,
    FieldValidationRequest,
} from './validation/validate-field.js';
export {
    createDocumentState,
    applyDocumentChange,
    resetDocumentState,
} from './state/document-state.js';
export type {
    ValueSlot,
    EditingInput,
    FieldEquality,
    DocumentField,
    DocumentObject,
    DocumentRow,
    DocumentCollection,
    DocumentNode,
    DocumentState,
    DocumentChange,
} from './state/document-state.js';

export { DocumentSession } from './state/document-session.js';
export type {
    DocumentSaveIssue,
    DocumentSubmission,
    DocumentSaveOutcome,
    DocumentSaveState,
    DocumentSubmitResult,
} from './state/document-session.js';
export type { DiscardRequest, ConfirmDiscard, DiscardResult } from './state/document-session.js';
export { NavigationProtection, protectBeforeUnload } from './state/navigation-protection.js';
export type { BeforeUnloadTarget } from './state/navigation-protection.js';
export { AurMenuPresentation, closeMenuBranch } from './menu/menu-presentation.js';
export { AurMenuPresentationOutlet } from './menu/menu-presentation-outlet.js';
export { AurFormActionsPresentation } from './form/form-actions-presentation.js';
export { AurFormTextPresentation } from './form/form-text-presentation.js';
export type {
    FormTextPresentation,
    FormTextPresentationContext,
    FormTextScope,
} from './form/form-text-presentation.js';
export { AurFormBodyPresentation } from './form/form-body-presentation.js';
export type {
    FormBodyPresentation,
    FormBodyPresentationContext,
} from './form/form-body-presentation.js';
export { AurFormTabsPresentation } from './form/form-tabs-presentation.js';
export type {
    FormTabsPresentation,
    FormTabsPresentationContext,
    FormTabPresentationItem,
} from './form/form-tabs-presentation.js';
export {
    AurFormGroupPresentation,
    AurFormSectionPresentation,
} from './form/form-container-presentation.js';
export type {
    FormGroupPresentation,
    FormGroupPresentationContext,
    FormSectionPresentation,
    FormSectionPresentationContext,
} from './form/form-container-presentation.js';
export type {
    FormActionsPresentation,
    FormActionsPresentationContext,
} from './form/form-actions-presentation.js';
export { AurMenuOverflowPresentation } from './menu/menu-overflow-presentation.js';
export type {
    MenuOverflowPresentation,
    MenuOverflowPresentationContext,
    MenuOverflowFocusTarget,
} from './menu/menu-overflow-presentation.js';
export type {
    MenuPresentation,
    MenuPresentationType,
    MenuPresentationContext,
    MenuPresentationItem,
    MenuPresentationActivation,
    MenuPresentationIntent,
    MenuFocusTarget,
} from './menu/menu-presentation.js';
export { snapshotMenus, composeMenus } from './menu/menu-definition.js';
export type {
    MenuKind,
    MenuItem,
    MenuDefinition,
    MenuPlacement,
    MenuSelection,
    MenuLinkActivation,
    MenuLinkActivationHandler,
    MenuDiagnostic,
    ComposedMenu,
    MenuComposition,
} from './menu/menu-definition.js';
export {
    bindDocumentEditor,
    presentDocumentEditor,
    applyDocumentFieldIntent,
    applyDocumentCollectionIntent,
} from './editor/document-bindings.js';
export type {
    DocumentBindingOptions,
    DocumentErrorPresentation,
    DocumentEditorSnapshot,
    EditorFeedback,
} from './editor/document-bindings.js';
export type { FormFieldEdit } from './form/form-definition.js';
export type { DetailGridEdit } from './grid/grid-definition.js';
export { ChoiceSelector } from './selector/choice-selector.js';
export type { ChoiceSelectorContext } from './selector/choice-selector.js';
export type {
    ChoiceOption,
    ChoiceSelectorOptions,
    ChoicePageDirection,
} from './selector/choice-options.js';
export type { FormFieldPage } from './form/form-definition.js';
export type { FormFieldTouch } from './form/form-definition.js';
export type { DetailGridTouch } from './grid/grid-definition.js';
export { updateFormInteraction } from './form/form-interaction.js';
export type { FormInteractionIntent } from './form/form-interaction.js';
export type { DetailGridPage } from './grid/grid-definition.js';

export { FormSlot } from './form/form-slot.js';
export type { FormSlotContext } from './form/form-slot.js';
export type { FormSlotReference } from './form/form-definition.js';

export { FeedbackSummary } from './feedback/feedback-summary.js';
export type { FeedbackReveal } from './feedback/feedback-summary.js';
export { AurFeedbackMessagesPresentation } from './feedback/feedback-messages-presentation.js';
export { AurFeedbackSummaryPresentation } from './feedback/feedback-summary-presentation.js';
export type {
    FeedbackSummaryActionId,
    FeedbackSummaryItem,
    FeedbackSummaryGroup,
    FeedbackSummaryPresentationContext,
    FeedbackSummaryPresentation,
} from './feedback/feedback-summary-presentation.js';
export type {
    FeedbackMessagesScope,
    FeedbackMessagePresentationItem,
    FeedbackMessagesPresentationContext,
    FeedbackMessagesPresentation,
} from './feedback/feedback-messages-presentation.js';

export type {
    ListSelectionChange,
    ListSelectionRangeChange,
    ListPaging,
    ListPageChange,
    ListQueryInput,
    ListQuery,
    ListQueryChange,
} from './grid/list-ports.js';

export { AurI18n, provideAurI18n, AUR_EN_CATALOG, AUR_ES_CATALOG } from './i18n/i18n.js';
export type {
    AurCatalog,
    AurI18nOptions,
    AurMessage,
    AurMessageDescriptor,
    AurFeedbackMessage,
    AurMessageParameters,
    AurPluralCategory,
} from './i18n/contracts.js';

export { resolveAurMoneyProfile } from './i18n/money-source.js';
export type {
    AurMoneyCurrencyReference,
    AurMoneySourceOptions,
    AurMoneyResolution,
} from './i18n/money-source.js';

export { AurNavigationContainer } from './menu/navigation-container.js';
