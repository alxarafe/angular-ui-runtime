/**
 * SPDX-License-Identifier: Apache-2.0
 * Modified for AUR; see NOTICE for provenance and changes.
 */
import { Injectable, Provider, Type, inject, reflectComponentType, signal } from '@angular/core';
import { beginFocusNavigation } from '../structure/user-interaction.js';
import {
    ThemeArtifact,
    ThemeArtifacts,
    ThemeDefinition,
    RegisteredThemeDefinition,
    ThemeId,
    THEME_ARTIFACTS,
    type NavigationInteractionMode,
    type NavigationInteractionPolicy,
    type NavigationInteractionPolicies,
} from './theme-definition.js';
import { snapshotPresentationFamilies, resolvePresentationFamily } from './presentation-family.js';
import type { PresentationFamilies, PresentationFamily } from './presentation-family.js';
import { FIELD_RENDERER_BINDINGS } from '../field-types/renderer-context.js';
import {
    snapshotEditorPresentations,
    isEditorKey,
    type EditorKey,
    type EditorPresentation,
    type EditorResolution,
} from '../editor/editor-presentation.js';
import { AurEditorValuePresentation } from '../editor/editor-value-presentation.js';
import { AurPresencePresentation } from '../editor/presence-presentation.js';
import { AurMenuPresentation, type MenuPresentationType } from '../menu/menu-presentation.js';
import { AurMenuOverflowPresentation } from '../menu/menu-overflow-presentation.js';
import { AurFormActionsPresentation } from '../form/form-actions-presentation.js';
import {
    AurFormGroupPresentation,
    AurFormSectionPresentation,
} from '../form/form-container-presentation.js';
import { AurFormTabsPresentation } from '../form/form-tabs-presentation.js';
import { AurFormBodyPresentation } from '../form/form-body-presentation.js';
import { AurFormTextPresentation } from '../form/form-text-presentation.js';
import { AurListQueryPresentation } from '../grid/list-query-presentation.js';
import { AurListPaginationPresentation } from '../grid/list-pagination-presentation.js';
import { AurListGridBodyPresentation } from '../grid/list-grid-body.js';
import { AurDetailActionsPresentation } from '../grid/detail-actions-presentation.js';
import { AurDetailGridBodyPresentation } from '../grid/detail-grid-body.js';
import { AurFeedbackMessagesPresentation } from '../feedback/feedback-messages-presentation.js';
import { AurFeedbackSummaryPresentation } from '../feedback/feedback-summary-presentation.js';

import {
    OptionalControlDefinition,
    ControlResolution,
    ControlRequest,
    snapshotRequest,
    snapshotDomain,
    covers,
    OptionalControlUnavailableError,
} from './optional-controls.js';

import { DefaultFormPresentation } from '../form/default-form-presentation.js';
import type { ThemeComponents } from '../form/form-definition.js';
import {
    OFFICIAL_ICON_NAMES,
    snapshotIconCollection,
    isIconName,
    InvalidIconNameError,
    IconConfigurationError,
    IconCapabilityUnavailableError,
    UnknownIconError,
    type IconName,
    type IconResolution,
} from './icons.js';

const STYLE_ID = /^[a-z][a-z0-9-]*$/;
// Private provenance, not another registry: preserve omission when normalized
// definitions are reused/spread. A different explicit map never inherits it.
const OMITTED_ICONS = Symbol('AUR original icon omission');
/** Omission is valid; malformed supplied collections must not become empty maps. */
function optionalCollection<T extends object>(value: T | undefined): T | Record<string, never> {
    if (value === undefined) return {};
    if (
        value === null ||
        typeof value !== 'object' ||
        Array.isArray(value) ||
        Object.prototype.toString.call(value) !== '[object Object]'
    )
        throw new Error('Invalid theme collection');
    return value;
}
function snapshotNavigationPolicy(
    value: Partial<NavigationInteractionPolicy> | undefined,
): Partial<NavigationInteractionPolicy> {
    const result: Partial<NavigationInteractionPolicy> = {};
    for (const key of Reflect.ownKeys(optionalCollection(value))) {
        const descriptor = Object.getOwnPropertyDescriptor(value!, key);
        if (
            (key !== 'exclusiveExpansion' &&
                key !== 'closeOnOutsideInteraction' &&
                key !== 'closeOnTerminalActivation') ||
            !descriptor?.enumerable ||
            !('value' in descriptor) ||
            typeof descriptor.value !== 'boolean'
        )
            throw new Error('Invalid navigation interaction policy');
        Object.assign(result, { [key]: descriptor.value });
    }
    return Object.freeze(result);
}
function snapshotNavigationPolicies(
    value: NavigationInteractionPolicies | undefined,
): NavigationInteractionPolicies {
    const result: Partial<Record<NavigationInteractionMode, Partial<NavigationInteractionPolicy>>> =
        {};
    for (const key of Reflect.ownKeys(optionalCollection(value))) {
        const descriptor = Object.getOwnPropertyDescriptor(value!, key);
        if (
            (key !== 'transient' && key !== 'permanent') ||
            !descriptor?.enumerable ||
            !('value' in descriptor) ||
            descriptor.value === undefined
        )
            throw new Error('Invalid navigation interaction mode');
        result[key] = snapshotNavigationPolicy(descriptor.value);
    }
    return Object.freeze(result);
}
export class ThemeRegistry {
    /** Captures the original Default declaration before omitted maps normalize. */
    readonly hasDefaultIcons: boolean;
    readonly all: readonly RegisteredThemeDefinition[];
    private readonly themes = new Map<string, RegisteredThemeDefinition>();
    readonly controls: readonly OptionalControlDefinition[];
    constructor(
        definitions: readonly ThemeDefinition[],
        controls: readonly OptionalControlDefinition[] = [],
    ) {
        let hasDefaultIcons = false;
        const ids = new Set<string>();
        this.controls = Object.freeze(
            controls.map((control) => {
                if (!STYLE_ID.test(control.id) || ids.has(control.id))
                    throw new Error('Invalid or duplicate control identity');
                ids.add(control.id);
                return Object.freeze({
                    id: control.id,
                    domain: snapshotDomain(control.domain),
                    alternatives: Object.freeze([...(control.alternatives ?? [])]),
                });
            }),
        );
        const checked = new Set<string>();
        const visit = (id: string, path: readonly string[]): void => {
            if (path.includes(id)) throw new Error('Control alternative cycle');
            if (checked.has(id)) return;
            const control = this.controls.find((item) => item.id === id);
            if (!control) throw new Error('Unknown control alternative');
            for (const next of control.alternatives ?? []) visit(next, [...path, id]);
            checked.add(id);
        };
        for (const id of ids) visit(id, []);
        for (const definition of definitions) {
            if (
                !STYLE_ID.test(definition.id) ||
                !STYLE_ID.test(definition.cssClass) ||
                this.themes.has(definition.id)
            )
                throw new Error('Invalid or duplicate theme identity');
            const ownIcons = Object.hasOwn(definition, 'icons') ? definition.icons : undefined;
            const omitted =
                Object.hasOwn(definition, OMITTED_ICONS) &&
                Reflect.get(definition, OMITTED_ICONS) === ownIcons;
            const inputIcons = omitted ? undefined : ownIcons;
            if (definition.id === ThemeId.Default) hasDefaultIcons = inputIcons !== undefined;
            const icons = snapshotIconCollection(inputIcons);
            if (
                definition.id === ThemeId.Default &&
                inputIcons !== undefined &&
                OFFICIAL_ICON_NAMES.some((name) => !Object.hasOwn(icons, name))
            )
                throw new IconConfigurationError('Default must provide every official icon');
            const overrides = { ...optionalCollection(definition.overrides) };
            for (const [key, component] of Object.entries(overrides)) {
                if (
                    !THEME_ARTIFACTS.includes(key as ThemeArtifact) ||
                    typeof component !== 'function'
                )
                    throw new Error('Unknown or invalid theme artifact');
                const mirror = reflectComponentType(component as Type<unknown>);
                if (!mirror?.isStandalone)
                    throw new Error('Theme artifacts must be compiled standalone components');
                if (key === ThemeArtifact.FieldPassword) {
                    if (
                        mirror.inputs.length !== 1 ||
                        mirror.inputs[0]?.templateName !== 'context' ||
                        mirror.outputs.length !== 0 ||
                        mirror.ngContentSelectors.length !== 1 ||
                        mirror.ngContentSelectors[0] !== '*'
                    )
                        throw new Error('Invalid password presentation contract');
                    continue;
                }
                if (
                    key.startsWith('field.') &&
                    (!mirror.inputs.some(
                        (input) => input.templateName === FIELD_RENDERER_BINDINGS.context,
                    ) ||
                        !mirror.outputs.some(
                            (output) => output.templateName === FIELD_RENDERER_BINDINGS.valueChange,
                        ))
                )
                    throw new Error('Invalid field renderer contract');
            }
            const suppliedComponents = optionalCollection(definition.components);
            const presence = Object.getOwnPropertyDescriptor(suppliedComponents, 'presence');
            if (
                'presence' in suppliedComponents &&
                (!presence || !('value' in presence) || !presence.enumerable)
            )
                throw new Error('Invalid presence presentation contract');
            const menu = Object.getOwnPropertyDescriptor(suppliedComponents, 'menu');
            if ('menu' in suppliedComponents && (!menu || !('value' in menu) || !menu.enumerable))
                throw new Error('Invalid menu presentation contract');
            const menuOverflow = Object.getOwnPropertyDescriptor(
                suppliedComponents,
                'menuOverflow',
            );
            if (
                'menuOverflow' in suppliedComponents &&
                (!menuOverflow || !('value' in menuOverflow) || !menuOverflow.enumerable)
            )
                throw new Error('Invalid menu overflow presentation contract');
            const formActions = Object.getOwnPropertyDescriptor(suppliedComponents, 'formActions');
            if (
                'formActions' in suppliedComponents &&
                (!formActions || !('value' in formActions) || !formActions.enumerable)
            )
                throw new Error('Invalid form actions presentation contract');
            for (const key of ['formGroup', 'formSection'] as const) {
                const descriptor = Object.getOwnPropertyDescriptor(suppliedComponents, key);
                if (
                    key in suppliedComponents &&
                    (!descriptor || !('value' in descriptor) || !descriptor.enumerable)
                )
                    throw new Error('Invalid form container presentation contract');
            }
            const formTabs = Object.getOwnPropertyDescriptor(suppliedComponents, 'formTabs');
            if (
                'formTabs' in suppliedComponents &&
                (!formTabs || !('value' in formTabs) || !formTabs.enumerable)
            )
                throw new Error('Invalid form tabs presentation contract');
            const formBody = Object.getOwnPropertyDescriptor(suppliedComponents, 'formBody');
            if (
                'formBody' in suppliedComponents &&
                (!formBody || !('value' in formBody) || !formBody.enumerable)
            )
                throw new Error('Invalid form body presentation contract');
            const listQuery = Object.getOwnPropertyDescriptor(suppliedComponents, 'listQuery');
            if (
                'listQuery' in suppliedComponents &&
                (!listQuery || !('value' in listQuery) || !listQuery.enumerable)
            )
                throw new Error('Invalid list query presentation contract');
            const listPagination = Object.getOwnPropertyDescriptor(
                suppliedComponents,
                'listPagination',
            );
            if (
                'listPagination' in suppliedComponents &&
                (!listPagination || !('value' in listPagination) || !listPagination.enumerable)
            )
                throw new Error('Invalid list pagination presentation contract');
            const listGridBody = Object.getOwnPropertyDescriptor(
                suppliedComponents,
                'listGridBody',
            );
            if (
                'listGridBody' in suppliedComponents &&
                (!listGridBody || !('value' in listGridBody) || !listGridBody.enumerable)
            )
                throw new Error('Invalid list grid body presentation contract');
            for (const key of ['detailRowActions', 'detailCollectionActions'] as const) {
                const descriptor = Object.getOwnPropertyDescriptor(suppliedComponents, key);
                if (
                    key in suppliedComponents &&
                    (!descriptor || !('value' in descriptor) || !descriptor.enumerable)
                )
                    throw new Error('Invalid detail actions presentation contract');
            }
            const detailGridBody = Object.getOwnPropertyDescriptor(
                suppliedComponents,
                'detailGridBody',
            );
            if (
                'detailGridBody' in suppliedComponents &&
                (!detailGridBody || !('value' in detailGridBody) || !detailGridBody.enumerable)
            )
                throw new Error('Invalid detail grid body presentation contract');
            const formText = Object.getOwnPropertyDescriptor(suppliedComponents, 'formText');
            if (
                'formText' in suppliedComponents &&
                (!formText || !('value' in formText) || !formText.enumerable)
            )
                throw new Error('Invalid form text presentation contract');
            const feedbackMessages = Object.getOwnPropertyDescriptor(
                suppliedComponents,
                'feedbackMessages',
            );
            if (
                'feedbackMessages' in suppliedComponents &&
                (!feedbackMessages ||
                    !('value' in feedbackMessages) ||
                    !feedbackMessages.enumerable)
            )
                throw new Error('Invalid feedback messages presentation contract');
            const feedbackSummary = Object.getOwnPropertyDescriptor(
                suppliedComponents,
                'feedbackSummary',
            );
            if (
                'feedbackSummary' in suppliedComponents &&
                (!feedbackSummary || !('value' in feedbackSummary) || !feedbackSummary.enumerable)
            )
                throw new Error('Invalid feedback summary presentation contract');
            const components = { ...suppliedComponents };
            for (const [key, component] of Object.entries(components)) {
                const mirror =
                    typeof component === 'function'
                        ? reflectComponentType<unknown>(component)
                        : null;
                if (key === 'feedbackSummary') {
                    if (
                        !mirror?.isStandalone ||
                        !mirror.inputs.some(
                            (input) =>
                                input.templateName === 'context' &&
                                input.propName === 'context' &&
                                input.isSignal,
                        ) ||
                        mirror.ngContentSelectors.length !== 0 ||
                        mirror.outputs.length !== 0 ||
                        typeof component.prototype?.focus !== 'function' ||
                        typeof component.prototype?.activeAction !== 'function'
                    )
                        throw new Error('Invalid feedback summary presentation contract');
                    continue;
                }
                if (key === 'formText') {
                    if (
                        !mirror?.isStandalone ||
                        !mirror.inputs.some(
                            (input) =>
                                input.templateName === 'context' &&
                                input.propName === 'context' &&
                                input.isSignal,
                        ) ||
                        mirror.ngContentSelectors.length !== 0 ||
                        mirror.outputs.length !== 0
                    )
                        throw new Error('Invalid form text presentation contract');
                    continue;
                }
                if (key === 'feedbackMessages') {
                    if (
                        !mirror?.isStandalone ||
                        !mirror.inputs.some(
                            (input) =>
                                input.templateName === 'context' &&
                                input.propName === 'context' &&
                                input.isSignal,
                        ) ||
                        mirror.ngContentSelectors.length !== 0 ||
                        mirror.outputs.length !== 0
                    )
                        throw new Error('Invalid feedback messages presentation contract');
                    continue;
                }
                if (key === 'detailGridBody') {
                    if (
                        !mirror?.isStandalone ||
                        !mirror.inputs.some((input) => input.templateName === 'context') ||
                        mirror.ngContentSelectors.length !== 0 ||
                        typeof component.prototype?.focusRegion !== 'function' ||
                        typeof component.prototype?.activeRegion !== 'function'
                    )
                        throw new Error('Invalid detail grid body presentation contract');
                    continue;
                }
                if (key === 'detailRowActions' || key === 'detailCollectionActions') {
                    if (
                        !mirror?.isStandalone ||
                        !mirror.inputs.some((input) => input.templateName === 'context') ||
                        mirror.ngContentSelectors.length !== 0 ||
                        typeof component.prototype?.focus !== 'function' ||
                        typeof component.prototype?.activeAction !== 'function'
                    )
                        throw new Error('Invalid detail actions presentation contract');
                    continue;
                }
                if (key === 'listGridBody') {
                    if (
                        !mirror?.isStandalone ||
                        !mirror.inputs.some((input) => input.templateName === 'context') ||
                        mirror.ngContentSelectors.length !== 0 ||
                        typeof component.prototype?.focus !== 'function' ||
                        typeof component.prototype?.activeTarget !== 'function'
                    )
                        throw new Error('Invalid list grid body presentation contract');
                    continue;
                }
                if (key === 'listPagination') {
                    if (
                        !mirror?.isStandalone ||
                        !mirror.inputs.some((input) => input.templateName === 'context') ||
                        mirror.ngContentSelectors.length !== 0 ||
                        typeof component.prototype?.focus !== 'function' ||
                        typeof component.prototype?.activeDirection !== 'function'
                    )
                        throw new Error('Invalid list pagination presentation contract');
                    continue;
                }
                if (key === 'listQuery') {
                    if (
                        !mirror?.isStandalone ||
                        !mirror.inputs.some((input) => input.templateName === 'context') ||
                        mirror.ngContentSelectors.length !== 1 ||
                        mirror.ngContentSelectors[0] !== '*' ||
                        typeof component.prototype?.focusApply !== 'function' ||
                        typeof component.prototype?.activeApply !== 'function'
                    )
                        throw new Error('Invalid list query presentation contract');
                    continue;
                }
                if (key === 'formBody') {
                    if (
                        !mirror?.isStandalone ||
                        !mirror.inputs.some((input) => input.templateName === 'context') ||
                        mirror.ngContentSelectors.length !== 1 ||
                        mirror.ngContentSelectors[0] !== '*'
                    )
                        throw new Error('Invalid form body presentation contract');
                    continue;
                }
                if (key === 'formTabs') {
                    if (
                        !mirror?.isStandalone ||
                        !mirror.inputs.some((input) => input.templateName === 'context') ||
                        mirror.ngContentSelectors.length !== 1 ||
                        mirror.ngContentSelectors[0] !== '*' ||
                        typeof component.prototype?.focus !== 'function' ||
                        typeof component.prototype?.activeTab !== 'function'
                    )
                        throw new Error('Invalid form tabs presentation contract');
                    continue;
                }
                if (key === 'formGroup' || key === 'formSection') {
                    if (
                        !mirror?.isStandalone ||
                        !mirror.inputs.some((input) => input.templateName === 'context') ||
                        mirror.ngContentSelectors.length !== 1 ||
                        mirror.ngContentSelectors[0] !== '*' ||
                        (key === 'formSection' &&
                            (typeof component.prototype?.focus !== 'function' ||
                                typeof component.prototype?.activeToggle !== 'function'))
                    )
                        throw new Error('Invalid form container presentation contract');
                    continue;
                }
                if (key === 'formActions') {
                    if (
                        !mirror?.isStandalone ||
                        !mirror.inputs.some((input) => input.templateName === 'context') ||
                        mirror.ngContentSelectors.length !== 0 ||
                        typeof component.prototype?.focus !== 'function' ||
                        typeof component.prototype?.activeAction !== 'function'
                    )
                        throw new Error('Invalid form actions presentation contract');
                    continue;
                }
                if (key === 'menuOverflow') {
                    if (
                        !mirror?.isStandalone ||
                        !mirror.inputs.some((input) => input.templateName === 'context') ||
                        mirror.ngContentSelectors.length !== 1 ||
                        mirror.ngContentSelectors[0] !== '*' ||
                        typeof component.prototype?.focus !== 'function' ||
                        typeof component.prototype?.activeTarget !== 'function'
                    )
                        throw new Error('Invalid menu overflow presentation contract');
                    continue;
                }
                if (key === 'menu') {
                    const exclusive = (component as MenuPresentationType | undefined)
                        ?.exclusiveExpansion;
                    if (
                        exclusive !== undefined &&
                        (!Array.isArray(exclusive) ||
                            exclusive.some(
                                (kind) => !['primary', 'secondary', 'account'].includes(kind),
                            ) ||
                            new Set(exclusive).size !== exclusive.length)
                    )
                        throw new Error('Invalid menu expansion policy');
                    if (
                        !mirror?.isStandalone ||
                        !mirror.inputs.some((input) => input.templateName === 'context') ||
                        mirror.ngContentSelectors.length !== 0 ||
                        typeof component.prototype?.focus !== 'function' ||
                        typeof component.prototype?.activeTarget !== 'function' ||
                        typeof component.prototype?.reconcile !== 'function'
                    )
                        throw new Error('Invalid menu presentation contract');
                    continue;
                }
                if (key === 'presence') {
                    if (
                        !mirror?.isStandalone ||
                        !mirror.inputs.some((input) => input.templateName === 'context') ||
                        typeof component.prototype?.focus !== 'function' ||
                        typeof component.prototype?.reconcile !== 'function' ||
                        (component.prototype?.activeAction !== undefined &&
                            typeof component.prototype.activeAction !== 'function')
                    )
                        throw new Error('Invalid presence presentation contract');
                    continue;
                }
                if (
                    !['form', 'listGrid', 'detailGrid'].includes(key) ||
                    !mirror?.isStandalone ||
                    !mirror.inputs.some((input) => input.templateName === 'context') ||
                    mirror.ngContentSelectors.length !== 1 ||
                    mirror.ngContentSelectors[0] !== '*'
                )
                    throw new Error('Invalid form presentation contract');
            }
            const optional = Object.fromEntries(
                Object.entries(optionalCollection(definition.controls)).map(([id, renderer]) => {
                    if (!ids.has(id)) throw new Error('Unknown optional control');
                    const mirror =
                        typeof renderer?.component === 'function'
                            ? reflectComponentType(renderer.component)
                            : null;
                    if (
                        !mirror?.isStandalone ||
                        !mirror.inputs.some(
                            (input) => input.templateName === FIELD_RENDERER_BINDINGS.context,
                        ) ||
                        !mirror.outputs.some(
                            (output) => output.templateName === FIELD_RENDERER_BINDINGS.valueChange,
                        )
                    )
                        throw new Error('Invalid optional control renderer contract');
                    if (
                        renderer.capabilities !== undefined &&
                        typeof renderer.capabilities !== 'function'
                    )
                        throw new Error('Invalid optional control capabilities');
                    return [
                        id,
                        Object.freeze({
                            component: renderer.component,
                            domain: snapshotDomain(renderer.domain),
                            ...(renderer.capabilities === undefined
                                ? {}
                                : { capabilities: renderer.capabilities }),
                        }),
                    ];
                }),
            );
            const familyDeclaration = (key: 'fieldFrame' | 'presentationFamilies'): unknown => {
                const descriptor = Object.getOwnPropertyDescriptor(definition, key);
                if (
                    key in definition &&
                    (!descriptor || !('value' in descriptor) || !descriptor.enumerable)
                )
                    throw new Error('Invalid presentation family declaration');
                return descriptor?.value;
            };
            const presentationFamilies = snapshotPresentationFamilies(
                familyDeclaration('presentationFamilies'),
                familyDeclaration('fieldFrame'),
            );
            const base = definition.interactionPolicyBase;
            if (base !== undefined && (typeof base !== 'string' || !STYLE_ID.test(base)))
                throw new Error('Invalid interaction policy base');
            const normalized = {
                ...definition,
                interactionPolicyBase: base,
                navigationPolicies: snapshotNavigationPolicies(definition.navigationPolicies),
                overrides: Object.freeze(overrides),
                controls: Object.freeze(optional),
                components: Object.freeze(components),
                icons,
                editors: snapshotEditorPresentations(definition.editors),
                presentationFamilies,
                fieldFrame: Object.hasOwn(presentationFamilies, 'fieldFrame')
                    ? presentationFamilies['fieldFrame']
                    : undefined,
            };
            Reflect.deleteProperty(normalized, OMITTED_ICONS);
            if (inputIcons === undefined)
                Object.defineProperty(normalized, OMITTED_ICONS, {
                    value: icons,
                    enumerable: true,
                });
            this.themes.set(definition.id, Object.freeze(normalized));
        }
        const fallback = this.themes.get(ThemeId.Default);
        if (!fallback || THEME_ARTIFACTS.some((artifact) => !fallback.overrides[artifact]))
            throw new Error('Default theme must provide every artifact');
        for (const theme of this.themes.values()) {
            const visited = new Set<string>();
            let current: RegisteredThemeDefinition | undefined = theme;
            while (current) {
                if (visited.has(current.id))
                    throw new Error('Interaction policy inheritance cycle');
                visited.add(current.id);
                const base: string | undefined = current.interactionPolicyBase;
                current = base === undefined ? undefined : this.find(base);
                if (base !== undefined && !current)
                    throw new Error('Unknown interaction policy base');
            }
        }
        this.hasDefaultIcons = hasDefaultIcons;
        this.all = Object.freeze(
            [...this.themes.values()].sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0)),
        );
    }
    find(id: string): RegisteredThemeDefinition | undefined {
        return this.themes.get(id);
    }
    require(id: string): RegisteredThemeDefinition {
        const theme = this.find(id);
        if (!theme) throw new Error('Unknown theme');
        return theme;
    }
}
@Injectable()
export class ThemeService {
    private readonly registry = inject(ThemeRegistry);
    private readonly selection = signal(this.registry.require(ThemeId.Default));
    readonly current = this.selection.asReadonly();
    activate(id: string): boolean {
        beginFocusNavigation(this);
        const theme = this.registry.find(id);
        this.selection.set(theme ?? this.registry.require(ThemeId.Default));
        return theme !== undefined;
    }
}
@Injectable()
export class ThemeResolver {
    private readonly registry = inject(ThemeRegistry);
    private readonly service = inject(ThemeService);
    /** Resolve sparse policies in the owning scope without changing artifact fallback. */
    resolveNavigationPolicy(
        mode: NavigationInteractionMode,
        application?: Partial<NavigationInteractionPolicy>,
    ): NavigationInteractionPolicy {
        if (mode !== 'transient' && mode !== 'permanent')
            throw new Error('Invalid navigation interaction mode');
        const chain: RegisteredThemeDefinition[] = [];
        let theme: RegisteredThemeDefinition | undefined = this.service.current();
        while (theme) {
            chain.push(theme);
            theme = theme.interactionPolicyBase
                ? this.registry.require(theme.interactionPolicyBase)
                : undefined;
        }
        if (!chain.some((entry) => entry.id === ThemeId.Default))
            chain.push(this.registry.require(ThemeId.Default));
        const transient = mode === 'transient';
        return Object.freeze({
            exclusiveExpansion: transient,
            closeOnOutsideInteraction: transient,
            closeOnTerminalActivation: transient,
            ...Object.assign(
                {},
                ...chain.reverse().map((entry) => entry.navigationPolicies?.[mode]),
            ),
            ...snapshotNavigationPolicy(application),
        });
    }
    resolveEditor(key: EditorKey): EditorResolution {
        if (!isEditorKey(key)) throw new Error('Unknown editor key');
        const selected = this.selectPresentationSlot('editor', key, undefined);
        if (selected)
            return Object.freeze({
                key,
                component: selected.component as Type<EditorPresentation>,
                source: selected.theme === ThemeId.Default ? 'default' : 'active',
            });
        return Object.freeze({ key, component: AurEditorValuePresentation, source: 'legacy' });
    }
    /** Resolve the controlled owner in its own scope; preserve the unscoped catalog API. */
    resolveEditorComponent(
        key: EditorKey,
        id: string | undefined,
        local?: readonly PresentationFamilies[] | null,
    ): Type<EditorPresentation> {
        if (!isEditorKey(key)) throw new Error('Unknown editor key');
        return (this.resolvePresentationSlot('editor', key, id, local) ??
            AurEditorValuePresentation) as Type<EditorPresentation>;
    }
    resolveIcon(name: IconName): IconResolution {
        if (!isIconName(name)) throw new InvalidIconNameError();
        if (!this.registry.hasDefaultIcons) throw new IconCapabilityUnavailableError();
        for (const theme of [this.service.current(), this.registry.require(ThemeId.Default)]) {
            if (Object.hasOwn(theme.icons, name))
                return Object.freeze({ name, component: theme.icons[name]!, theme: theme.id });
        }
        throw new UnknownIconError();
    }
    resolveComponent<K extends keyof ThemeComponents>(key: K): NonNullable<ThemeComponents[K]> {
        if (
            ![
                'form',
                'listGrid',
                'detailGrid',
                'presence',
                'menu',
                'menuOverflow',
                'formActions',
                'formGroup',
                'formSection',
                'formTabs',
                'formBody',
                'listQuery',
                'listPagination',
                'listGridBody',
                'detailRowActions',
                'detailCollectionActions',
                'detailGridBody',
                'feedbackMessages',
                'feedbackSummary',
                'formText',
            ].includes(key)
        )
            throw new Error('Unknown theme component');
        return (this.service.current().components[key] ??
            this.registry.require(ThemeId.Default).components[key] ??
            (key === 'presence'
                ? AurPresencePresentation
                : key === 'menu'
                  ? AurMenuPresentation
                  : key === 'menuOverflow'
                    ? AurMenuOverflowPresentation
                    : key === 'formActions'
                      ? AurFormActionsPresentation
                      : key === 'formGroup'
                        ? AurFormGroupPresentation
                        : key === 'formSection'
                          ? AurFormSectionPresentation
                          : key === 'formTabs'
                            ? AurFormTabsPresentation
                            : key === 'formBody'
                              ? AurFormBodyPresentation
                              : key === 'listQuery'
                                ? AurListQueryPresentation
                                : key === 'listPagination'
                                  ? AurListPaginationPresentation
                                  : key === 'listGridBody'
                                    ? AurListGridBodyPresentation
                                    : key === 'detailRowActions' ||
                                        key === 'detailCollectionActions'
                                      ? AurDetailActionsPresentation
                                      : key === 'detailGridBody'
                                        ? AurDetailGridBodyPresentation
                                        : key === 'feedbackMessages'
                                          ? AurFeedbackMessagesPresentation
                                          : key === 'feedbackSummary'
                                            ? AurFeedbackSummaryPresentation
                                            : key === 'formText'
                                              ? AurFormTextPresentation
                                              : DefaultFormPresentation)) as NonNullable<
            ThemeComponents[K]
        >;
    }
    resolveControl(id: string, instance?: ControlRequest): ControlResolution {
        const requested = this.registry.controls.find((control) => control.id === id);
        if (!requested) throw new Error('Unknown optional control');
        const request = snapshotRequest(
            instance === undefined ? { domain: requested.domain } : instance,
        );
        if (request.domain.semantic !== requested.domain.semantic)
            throw new Error('Incompatible control semantics');
        const ordered: string[] = [];
        const visit = (key: string): void => {
            if (ordered.includes(key)) return;
            ordered.push(key);
            for (const next of this.registry.controls.find((control) => control.id === key)!
                .alternatives ?? [])
                visit(next);
        };
        visit(id);
        for (const theme of [this.service.current(), this.registry.require(ThemeId.Default)]) {
            for (const key of ordered) {
                const definition = this.registry.controls.find((control) => control.id === key)!;
                const renderer = Object.hasOwn(theme.controls, key)
                    ? theme.controls[key]
                    : undefined;
                if (
                    !renderer ||
                    definition.domain.semantic !== request.domain.semantic ||
                    (!instance && !covers(definition.domain, request.domain))
                )
                    continue;
                const capability = renderer.capabilities
                    ? renderer.capabilities(request)
                    : Object.keys(request.presentation ?? {}).length
                      ? undefined
                      : renderer.domain;
                if (capability !== undefined && covers(snapshotDomain(capability), request.domain))
                    return Object.freeze({
                        component: renderer.component,
                        control: key,
                        theme: theme.id,
                    });
            }
        }
        throw new OptionalControlUnavailableError();
    }
    /** Resolve a slot, optionally with its parent slot, within each scope before falling back. */
    resolvePresentationSlot(
        slot: string | readonly string[],
        type: string,
        id: string | undefined,
        local?: readonly PresentationFamilies[] | null,
    ): Type<unknown> | undefined {
        return this.selectPresentationSlot(slot, type, id, local)?.component;
    }
    private selectPresentationSlot(
        slot: string | readonly string[],
        type: string,
        id: string | undefined,
        local?: readonly PresentationFamilies[] | null,
    ): { component: Type<unknown>; theme?: string } | undefined {
        const slots = typeof slot === 'string' ? [slot] : slot;
        const resolve = (families: PresentationFamilies, theme?: RegisteredThemeDefinition) => {
            for (const key of slots) {
                // The old editor catalog is an explicit type specialization in this theme.
                const existingType =
                    key === 'editor' &&
                    theme &&
                    isEditorKey(type) &&
                    Object.hasOwn(theme.editors, type)
                        ? theme.editors[type]
                        : undefined;
                const family = Object.hasOwn(families, key) ? families[key] : undefined;
                const component = resolvePresentationFamily(family, type, id, existingType);
                if (component) return component;
            }
            return undefined;
        };
        if (local) {
            for (const families of local) {
                const component = resolve(families);
                if (component) return { component };
            }
        }
        for (const theme of [this.service.current(), this.registry.require(ThemeId.Default)]) {
            const component = resolve(theme.presentationFamilies, theme);
            if (component) return { component, theme: theme.id };
        }
        return undefined;
    }
    /** Compatible field-specific entry to the same resolution. */
    resolveFieldFrame(
        type: string,
        id: string | undefined,
        local?: readonly PresentationFamily[] | null,
    ): Type<unknown> | undefined {
        return this.resolvePresentationSlot(
            'fieldFrame',
            type,
            id,
            local?.map((fieldFrame) => ({ fieldFrame })),
        );
    }
    resolve<K extends ThemeArtifact>(artifact: K): ThemeArtifacts[K] {
        if (!THEME_ARTIFACTS.includes(artifact)) throw new Error('Unknown theme artifact');
        const component =
            this.service.current().overrides[artifact] ??
            this.registry.require(ThemeId.Default).overrides[artifact];
        if (!component) throw new Error('Missing theme artifact');
        return component as ThemeArtifacts[K];
    }
}
// App-scoped providers keep selection local and make isolated test compositions easy.
export function provideThemeRuntime(
    themes: readonly ThemeDefinition[],
    controls: readonly OptionalControlDefinition[] = [],
): Provider[] {
    return [
        { provide: ThemeRegistry, useFactory: () => new ThemeRegistry(themes, controls) },
        ThemeService,
        ThemeResolver,
    ];
}
