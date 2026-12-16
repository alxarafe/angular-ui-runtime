import {
    WholeThemeConformanceTestbed,
    WHOLE_THEME,
    WHOLE_FALLBACK_THEMES,
} from './whole-theme-conformance';
import {
    ComponentConformanceTestbed,
    COMPONENT_CONFORMANCE_THEME,
    FRAME_CONFORMANCE_THEME,
    GRID_FRAME_CONFORMANCE_THEME,
    GRID_PORT_CONFORMANCE_THEME,
} from './component-conformance';
import {
    EditorConformanceTestbed,
    EDITOR_CONFORMANCE_THEME,
    EDITOR_ARTIFACT_THEME,
    EDITOR_CONFORMANCE_CONTROLS,
} from './editor-conformance';
import { ArtifactConformanceTestbed, ARTIFACT_CONFORMANCE_THEME } from './artifact-conformance';
import { EditorHostsTestbed, EDITOR_HOST_THEMES } from './editor-hosts';
import { EditorPortsTestbed, EDITOR_PORT_THEMES } from './editor-ports';
import { TokenTestbed, TOKEN_THEMES } from './tokens';
import { createComponent } from '@angular/core';
import { I18nControls } from './i18n-controls';
import { I18nTestbed } from './i18n';
import { RegionalTestbed } from './regional';
import {
    OptionalEditorTestbed,
    OPTIONAL_EDITOR_THEMES,
    OPTIONAL_EDITOR_CONTROLS,
} from './optional-editor';
import { ScalarEditorTestbed } from './scalar-editor';
import { CommonActionsTestbed } from './common-actions';
import { ActionFamilyTestbed, ACTION_FAMILY_THEME } from './action-family';
import { NavigationFamilyTestbed, NAVIGATION_FAMILY_THEMES } from './navigation-family';
import { CommonSurfacesTestbed } from './common-surfaces';
import { CommonGridsTestbed } from './common-grids';
import { CommonTabsTestbed } from './common-tabs';
import { CommonFeedbackTestbed } from './common-feedback';
import { FeedbackFamilyTestbed, FEEDBACK_FAMILY_THEME, TEXT_FAMILY_THEME } from './feedback-family';
import { ManualFieldTestbed } from './manual-field';
import { PasswordFieldTestbed, PASSWORD_EXTERNAL_THEME } from './password-field';
import { FieldFamilyTestbed, FIELD_FAMILY_THEMES } from './field-family';
import { IntegratedTestbed } from './integrated';
import { NestedEditorTestbed } from './nested-editor';
import { ListPortsTestbed } from './list-ports';
import { LIST_QUERY_THEME } from './list-query-presentation';
import { LIST_PAGINATION_THEME } from './list-pagination-presentation';
import { LIST_BODY_THEME } from './list-grid-body-presentation';
import { FeedbackTestbed } from './feedback';
import { FormSlotsTestbed } from './form-slots';
import { FORM_EXTERNAL_THEMES } from './form-external-presentations';
import { EditorTestbed } from './editor';
import { SelectorTestbed } from './selector';
import { MenusTestbed, MENU_THEMES } from './menus';
import { DocumentProtectionTestbed } from './document-protection';
import { DocumentSaveTestbed } from './document-save';
import { StateTestbed } from './state';
import { ValidationTestbed } from './validation';
import { DocumentValidationTestbed } from './document-validation';
import { FormTestbed, FORM_THEMES, FORM_CONTROLS } from './form';
import { GridTestbed, GRID_THEMES } from './grid';
import {
    GridIntegrationTestbed,
    GRID_INTEGRATION_THEME,
    FEEDBACK_INTEGRATION_THEME,
} from './grid-integration';
import { GridRetentionTestbed } from './grid-retention';
import { bootstrapApplication } from '@angular/platform-browser';
import {
    provideThemeRuntime,
    provideAur,
    type ThemeDefinition,
    type OptionalControlDefinition,
} from '@alxarafe/aur';
const composePresentation = (
    themes: readonly ThemeDefinition[],
    controls: readonly OptionalControlDefinition[],
) =>
    new URLSearchParams(location.search).has('facade')
        ? [provideAur({ themes: themes.filter((theme) => theme.id !== 'default'), controls })]
        : provideThemeRuntime(themes, controls);
import { NavigationTestbed } from './navigation';
import { DefaultThemeTestbed, DEFAULT_PACKAGE_THEMES } from './default-theme';

const save = new URLSearchParams(location.search).get('scenario') === 'document-save';
const form = new URLSearchParams(location.search).get('scenario') === 'form';
const state = new URLSearchParams(location.search).get('scenario') === 'state';
const validation = new URLSearchParams(location.search).get('scenario') === 'validation';
const documentValidation =
    new URLSearchParams(location.search).get('scenario') === 'document-validation';
const gridIntegration = new URLSearchParams(location.search).get('scenario') === 'grid-integration';
const grid = gridIntegration || new URLSearchParams(location.search).get('scenario') === 'grid';
const menus = new URLSearchParams(location.search).get('scenario') === 'menus';
const editor = new URLSearchParams(location.search).get('scenario') === 'editor';
const selector = new URLSearchParams(location.search).get('scenario') === 'selector';
const slots = new URLSearchParams(location.search).get('scenario') === 'form-slots';
const feedback = new URLSearchParams(location.search).get('scenario') === 'feedback';
const listPorts = new URLSearchParams(location.search).get('scenario') === 'list-ports';
const optionalEditor = new URLSearchParams(location.search).get('scenario') === 'optional-editor';
const scalarEditor = new URLSearchParams(location.search).get('scenario') === 'scalar-editor';
const integrated = new URLSearchParams(location.search).get('scenario') === 'integrated';
const nestedEditor = new URLSearchParams(location.search).get('scenario') === 'nested-editor';
const regional = new URLSearchParams(location.search).get('scenario') === 'regional';
const tokens = new URLSearchParams(location.search).get('scenario') === 'tokens';
const editorHosts = new URLSearchParams(location.search).get('scenario') === 'editor-hosts';
const editorPorts = new URLSearchParams(location.search).get('scenario') === 'editor-ports';
const wholeConformance =
    new URLSearchParams(location.search).get('scenario') === 'whole-theme-conformance';
const componentConformance =
    new URLSearchParams(location.search).get('scenario') === 'component-conformance';
const gridPortConformance =
    componentConformance && new URLSearchParams(location.search).has('grid-ports');
const editorConformance =
    new URLSearchParams(location.search).get('scenario') === 'editor-conformance';
const artifactConformance =
    new URLSearchParams(location.search).get('scenario') === 'artifact-conformance';
const defaultTestbed =
    new URLSearchParams(location.search).get('scenario') === 'manual-field'
        ? ManualFieldTestbed
        : new URLSearchParams(location.search).get('scenario') === 'password-field'
          ? PasswordFieldTestbed
          : new URLSearchParams(location.search).get('scenario') === 'common-actions'
            ? CommonActionsTestbed
            : new URLSearchParams(location.search).get('scenario') === 'common-surfaces'
              ? CommonSurfacesTestbed
              : new URLSearchParams(location.search).get('scenario') === 'common-grids'
                ? CommonGridsTestbed
                : new URLSearchParams(location.search).get('scenario') === 'common-tabs'
                  ? CommonTabsTestbed
                  : new URLSearchParams(location.search).get('scenario') === 'common-feedback'
                    ? CommonFeedbackTestbed
                    : new URLSearchParams(location.search).get('scenario') === 'action-family'
                      ? ActionFamilyTestbed
                      : new URLSearchParams(location.search).get('scenario') === 'navigation-family'
                        ? NavigationFamilyTestbed
                        : new URLSearchParams(location.search).get('scenario') === 'feedback-family'
                          ? FeedbackFamilyTestbed
                          : DefaultThemeTestbed;
const manualOptional =
    defaultTestbed === ManualFieldTestbed &&
    new URLSearchParams(location.search).has('optional-controls');
bootstrapApplication(
    wholeConformance
        ? WholeThemeConformanceTestbed
        : componentConformance
          ? ComponentConformanceTestbed
          : editorHosts
            ? EditorHostsTestbed
            : editorPorts
              ? EditorPortsTestbed
              : tokens
                ? TokenTestbed
                : regional
                  ? RegionalTestbed
                  : nestedEditor
                    ? NestedEditorTestbed
                    : integrated
                      ? IntegratedTestbed
                      : listPorts
                        ? ListPortsTestbed
                        : feedback
                          ? FeedbackTestbed
                          : slots
                            ? FormSlotsTestbed
                            : selector
                              ? SelectorTestbed
                              : editor || scalarEditor || optionalEditor
                                ? optionalEditor
                                    ? OptionalEditorTestbed
                                    : scalarEditor
                                      ? ScalarEditorTestbed
                                      : EditorTestbed
                                : menus
                                  ? MenusTestbed
                                  : new URLSearchParams(location.search).get('scenario') ===
                                      'document-protection'
                                    ? DocumentProtectionTestbed
                                    : save
                                      ? DocumentSaveTestbed
                                      : documentValidation
                                        ? DocumentValidationTestbed
                                        : validation
                                          ? ValidationTestbed
                                          : state
                                            ? StateTestbed
                                            : grid
                                              ? gridIntegration
                                                  ? GridIntegrationTestbed
                                                  : GridTestbed
                                              : form
                                                ? FormTestbed
                                                : new URLSearchParams(location.search).get(
                                                        'scenario',
                                                    ) === 'navigation'
                                                  ? NavigationTestbed
                                                  : new URLSearchParams(location.search).get(
                                                          'scenario',
                                                      ) === 'i18n'
                                                    ? I18nTestbed
                                                    : new URLSearchParams(location.search).get(
                                                            'scenario',
                                                        ) === 'grid-retention'
                                                      ? GridRetentionTestbed
                                                      : artifactConformance
                                                        ? ArtifactConformanceTestbed
                                                        : editorConformance
                                                          ? EditorConformanceTestbed
                                                          : new URLSearchParams(
                                                                  location.search,
                                                              ).get('scenario') === 'field-family'
                                                            ? FieldFamilyTestbed
                                                            : defaultTestbed,
    {
        providers: composePresentation(
            wholeConformance
                ? [
                      DEFAULT_PACKAGE_THEMES[0]!,
                      ...GRID_THEMES.filter((theme) => theme.id !== 'default'),
                      EDITOR_CONFORMANCE_THEME,
                      EDITOR_ARTIFACT_THEME,
                      ARTIFACT_CONFORMANCE_THEME,
                      COMPONENT_CONFORMANCE_THEME,
                      FRAME_CONFORMANCE_THEME,
                      GRID_FRAME_CONFORMANCE_THEME,
                      GRID_PORT_CONFORMANCE_THEME,
                      WHOLE_THEME,
                      ...WHOLE_FALLBACK_THEMES,
                  ]
                : componentConformance
                  ? [
                        ...(gridPortConformance ? GRID_THEMES : DEFAULT_PACKAGE_THEMES),
                        EDITOR_CONFORMANCE_THEME,
                        COMPONENT_CONFORMANCE_THEME,
                        FRAME_CONFORMANCE_THEME,
                        ...(gridPortConformance
                            ? [GRID_FRAME_CONFORMANCE_THEME, GRID_PORT_CONFORMANCE_THEME]
                            : []),
                    ]
                  : editorHosts
                    ? EDITOR_HOST_THEMES
                    : editorPorts
                      ? EDITOR_PORT_THEMES
                      : tokens
                        ? [...DEFAULT_PACKAGE_THEMES, ...TOKEN_THEMES]
                        : optionalEditor
                          ? OPTIONAL_EDITOR_THEMES
                          : menus
                            ? MENU_THEMES
                            : regional ||
                                grid ||
                                state ||
                                validation ||
                                documentValidation ||
                                save ||
                                editor ||
                                selector ||
                                slots ||
                                feedback ||
                                listPorts ||
                                integrated ||
                                nestedEditor ||
                                scalarEditor
                              ? slots
                                  ? [...GRID_THEMES, ...FORM_EXTERNAL_THEMES]
                                  : listPorts || gridIntegration
                                    ? [
                                          ...GRID_THEMES,
                                          LIST_QUERY_THEME,
                                          LIST_PAGINATION_THEME,
                                          LIST_BODY_THEME,
                                          ...(gridIntegration
                                              ? [GRID_INTEGRATION_THEME, FEEDBACK_INTEGRATION_THEME]
                                              : []),
                                      ]
                                    : GRID_THEMES
                              : form || manualOptional
                                ? FORM_THEMES
                                : artifactConformance
                                  ? [...DEFAULT_PACKAGE_THEMES, ARTIFACT_CONFORMANCE_THEME]
                                  : editorConformance
                                    ? [
                                          ...DEFAULT_PACKAGE_THEMES,
                                          EDITOR_CONFORMANCE_THEME,
                                          EDITOR_ARTIFACT_THEME,
                                      ]
                                    : defaultTestbed === ActionFamilyTestbed
                                      ? [...DEFAULT_PACKAGE_THEMES, ACTION_FAMILY_THEME]
                                      : defaultTestbed === NavigationFamilyTestbed
                                        ? [...DEFAULT_PACKAGE_THEMES, ...NAVIGATION_FAMILY_THEMES]
                                        : defaultTestbed === FeedbackFamilyTestbed
                                          ? [
                                                ...DEFAULT_PACKAGE_THEMES,
                                                TEXT_FAMILY_THEME,
                                                FEEDBACK_FAMILY_THEME,
                                            ]
                                          : defaultTestbed === PasswordFieldTestbed
                                            ? [...DEFAULT_PACKAGE_THEMES, PASSWORD_EXTERNAL_THEME]
                                            : new URLSearchParams(location.search).get(
                                                    'scenario',
                                                ) === 'field-family'
                                              ? [...DEFAULT_PACKAGE_THEMES, ...FIELD_FAMILY_THEMES]
                                              : DEFAULT_PACKAGE_THEMES,
            wholeConformance
                ? [...EDITOR_CONFORMANCE_CONTROLS, ...FORM_CONTROLS]
                : editorConformance || componentConformance
                  ? gridPortConformance
                      ? [...EDITOR_CONFORMANCE_CONTROLS, ...FORM_CONTROLS]
                      : EDITOR_CONFORMANCE_CONTROLS
                  : tokens || editorHosts
                    ? FORM_CONTROLS
                    : optionalEditor
                      ? OPTIONAL_EDITOR_CONTROLS
                      : regional ||
                          grid ||
                          form ||
                          manualOptional ||
                          state ||
                          validation ||
                          documentValidation ||
                          save ||
                          editor ||
                          selector ||
                          slots ||
                          feedback ||
                          listPorts ||
                          integrated ||
                          nestedEditor ||
                          scalarEditor
                        ? FORM_CONTROLS
                        : [],
        ),
    },
)
    .then((application) => {
        if (new URLSearchParams(location.search).get('i18n') === '1') {
            const host = document.createElement('qa-i18n-controls');
            Object.defineProperty(host, 'runtimeOwner', {
                get: () => application.components[0]?.instance,
            });
            document.body.append(host);
            const controls = createComponent(I18nControls, {
                environmentInjector: application.injector,
                hostElement: host,
            });
            application.attachView(controls.hostView);
        }
    })
    .catch((error) => {
        console.error(error);
        throw error;
    });
