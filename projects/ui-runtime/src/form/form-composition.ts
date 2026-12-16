import { visualScopeStyles, visualControlStyles } from '../theme/visual-styles.js';
import { AurI18n } from '../i18n/i18n.js';
/** SPDX-License-Identifier: Apache-2.0 */
import {
    Component,
    DestroyRef,
    ElementRef,
    Injector,
    afterNextRender,
    computed,
    contentChildren,
    inject,
    input,
    output,
    signal,
    viewChild,
    viewChildren,
} from '@angular/core';
import { FormSlot, FormSlotOutlet } from './form-slot.js';
import { FormActionsOutlet, type FormActionScope } from './form-actions-outlet.js';
import type { FormActionsState } from './form-actions-gate.js';
import type { EditorBindingIdentity } from '../editor/editor-identity.js';
import { formActionParameterKeys } from './action-parameters.js';
import {
    formCollectionBusinessContext,
    type DetailBusinessActionOwner,
    type DetailGridActionSelection,
} from '../grid/detail-business-actions.js';
import {
    FormGroupOutlet,
    FormSectionOutlet,
    type FormSectionScope,
} from './form-container-outlets.js';
import type { FormSectionState } from './form-section-gate.js';
import { FormTabsOutlet } from './form-tabs-outlet.js';
import { FormBodyOutlet } from './form-body-outlet.js';
import { FormTextOutlet } from './form-text-outlet.js';
import type { FormTabsState } from './form-tabs-gate.js';
import { FormRevealLifetime, revealCollection, isOwnedFormField } from './form-reveal.js';
import { beginFocusNavigation } from '../structure/user-interaction.js';
import { ThemeService } from '../theme/theme-runtime.js';
import { validateFormContexts } from './form-contexts.js';
import {
    composeForm,
    formPathKey,
    type ComposedSection,
    type ComposedTab,
} from './compose-form.js';
import type {
    ContextAction,
    FormDefinition,
    FormFieldContexts,
    FormFieldChange,
    FormFieldEdit,
    FormFieldPage,
    FormFieldTouch,
    FormLayout,
    FormViewState,
    ValuePath,
} from './form-definition.js';

import { FormFrame, FormFieldOutlet, type FieldOwnerAdmission } from './form-outlets.js';
import { DetailGrid } from '../grid/grid.js';
import {
    validateGrid,
    type FormCollectionContexts,
    type DetailGridChange,
    type DetailGridEdit,
    type DetailGridPage,
    type DetailGridTouch,
} from '../grid/grid-definition.js';
/** Application data is input/output only; the host owns solely visual navigation state. */
@Component({
    selector: 'aur-form',
    imports: [
        FormFrame,
        FormFieldOutlet,
        DetailGrid,
        FormSlotOutlet,
        FormActionsOutlet,
        FormGroupOutlet,
        FormSectionOutlet,
        FormTabsOutlet,
        FormBodyOutlet,
        FormTextOutlet,
    ],
    host: { '[class]': 'theme.current().cssClass' },
    template: `
        <aur-form-frame [context]="{ id: definition().id, label: definition().label }">
            <form [attr.aria-labelledby]="domId('heading')" (submit)="$event.preventDefault()">
                <aur-form-body-outlet
                    [context]="{
                        id: definition().id,
                        label: definition().label,
                        headingId: domId('heading'),
                    }"
                >
                    <div data-aur-form-body style="display: contents">
                        <aur-form-actions-outlet
                            [scope]="['root']"
                            [source]="actionSource"
                            (selected)="actionSelected.emit($event)"
                        />
                        @if (composition().tabs.length) {
                            <aur-form-tabs-outlet
                                [source]="tabsSource"
                                (selected)="selectTab($event)"
                            >
                                <div
                                    class="aur-tab-panels"
                                    data-aur-form-panels
                                    style="display: contents"
                                >
                                    @for (tab of composition().tabs; track tab.id) {
                                        <div
                                            role="tabpanel"
                                            [id]="domId('panel', tab.id)"
                                            [attr.aria-labelledby]="domId('tab', tab.id)"
                                            [hidden]="selectedTab() !== tab.id"
                                            tabindex="0"
                                        >
                                            <aur-form-actions-outlet
                                                [scope]="['tab', tab.id]"
                                                [source]="actionSource"
                                                (selected)="actionSelected.emit($event)"
                                            />
                                            @if (!tab.sections.length && !tab.actions.length) {
                                                <aur-form-text-outlet
                                                    [context]="{
                                                        scope: 'empty-tab',
                                                        text: i18n.translate({
                                                            id: 'aur.form.emptyTab',
                                                        }),
                                                    }"
                                                />
                                            }
                                            @for (section of tab.sections; track section.id) {
                                                <aur-form-section-outlet
                                                    [scope]="[tab.id, section.id]"
                                                    [source]="sectionSource"
                                                    (collapsedChange)="
                                                        setSectionCollapsed(
                                                            tab.id,
                                                            section.id,
                                                            $event
                                                        )
                                                    "
                                                >
                                                    <div
                                                        [id]="
                                                            domId(
                                                                'section-content',
                                                                tab.id,
                                                                section.id
                                                            )
                                                        "
                                                        [hidden]="collapsed(tab.id, section)"
                                                    >
                                                        <aur-form-actions-outlet
                                                            [scope]="[
                                                                'section',
                                                                tab.id,
                                                                section.id,
                                                            ]"
                                                            [source]="actionSource"
                                                            (selected)="actionSelected.emit($event)"
                                                        />
                                                        @if (
                                                            !section.groups.length &&
                                                            !section.actions.length
                                                        ) {
                                                            <aur-form-text-outlet
                                                                [context]="{
                                                                    scope: 'empty-section',
                                                                    text: i18n.translate({
                                                                        id: 'aur.form.emptySection',
                                                                    }),
                                                                }"
                                                            />
                                                        }
                                                        @for (
                                                            group of section.groups;
                                                            track group.id
                                                        ) {
                                                            <aur-form-group-outlet
                                                                [context]="{
                                                                    id: domId(
                                                                        'group',
                                                                        tab.id,
                                                                        section.id,
                                                                        group.id
                                                                    ),
                                                                    label: group.label ?? group.id,
                                                                }"
                                                            >
                                                                <div
                                                                    data-aur-form-group-content
                                                                    style="display: contents"
                                                                >
                                                                    @for (
                                                                        field of group.fields;
                                                                        track field.id
                                                                    ) {
                                                                        <aur-form-field
                                                                            data-aur-form-field
                                                                            [attr.data-aur-form-wide]="
                                                                                field.artifact ===
                                                                                'field.TEXT'
                                                                                    ? ''
                                                                                    : null
                                                                            "
                                                                            [field]="field"
                                                                            [context]="
                                                                                boundContexts()[
                                                                                    field.id
                                                                                ]!
                                                                            "
                                                                            [readOnly]="readOnly()"
                                                                            [ownerAdmission]="
                                                                                fieldOwnerAdmission
                                                                            "
                                                                            (fieldChange)="
                                                                                fieldChange.emit(
                                                                                    $event
                                                                                )
                                                                            "
                                                                            (fieldEdit)="
                                                                                fieldEdit.emit(
                                                                                    $event
                                                                                )
                                                                            "
                                                                            (fieldPage)="
                                                                                fieldPage.emit(
                                                                                    $event
                                                                                )
                                                                            "
                                                                            (fieldTouched)="
                                                                                fieldTouched.emit(
                                                                                    $event
                                                                                )
                                                                            "
                                                                        />
                                                                    }
                                                                    @for (
                                                                        collection of group.collections;
                                                                        track collection.id
                                                                    ) {
                                                                        <aur-detail-grid
                                                                            [context]="
                                                                                boundCollections()[
                                                                                    collection.id
                                                                                ]!
                                                                            "
                                                                            [readOnly]="readOnly()"
                                                                            [businessActionOwner]="{
                                                                                scope: [
                                                                                    definition().id,
                                                                                    tab.id,
                                                                                    section.id,
                                                                                    group.id,
                                                                                ],
                                                                                source: collectionBusinessSource,
                                                                                readOnly:
                                                                                    collectionReadOnlySource,
                                                                            }"
                                                                            (actionSelected)="
                                                                                collectionActionSelected.emit(
                                                                                    $event
                                                                                )
                                                                            "
                                                                            (gridChange)="
                                                                                collectionChange.emit(
                                                                                    $event
                                                                                )
                                                                            "
                                                                            (gridEdit)="
                                                                                collectionEdit.emit(
                                                                                    $event
                                                                                )
                                                                            "
                                                                            (gridPage)="
                                                                                collectionPage.emit(
                                                                                    $event
                                                                                )
                                                                            "
                                                                            (gridTouched)="
                                                                                collectionTouched.emit(
                                                                                    $event
                                                                                )
                                                                            "
                                                                        />
                                                                    }
                                                                    @for (
                                                                        slot of group.slots;
                                                                        track slot.id
                                                                    ) {
                                                                        <aur-form-slot
                                                                            data-aur-form-slot
                                                                            [attr.data-aur-slot]="
                                                                                slot.id
                                                                            "
                                                                            [template]="
                                                                                slotTemplates().get(
                                                                                    slot.id
                                                                                )!
                                                                            "
                                                                            [readOnly]="readOnly()"
                                                                        />
                                                                    }
                                                                    @if (
                                                                        !group.slots.length &&
                                                                        !group.fields.length &&
                                                                        !group.collections.length
                                                                    ) {
                                                                        <aur-form-text-outlet
                                                                            [context]="{
                                                                                scope: 'empty-group',
                                                                                text: i18n.translate(
                                                                                    {
                                                                                        id: 'aur.form.emptyGroup',
                                                                                    }
                                                                                ),
                                                                            }"
                                                                        />
                                                                    }
                                                                </div>
                                                            </aur-form-group-outlet>
                                                        }
                                                    </div>
                                                </aur-form-section-outlet>
                                            }
                                        </div>
                                    }
                                </div>
                            </aur-form-tabs-outlet>
                        }
                        @if (composition().unplaced.length) {
                            <aur-form-group-outlet
                                [context]="{
                                    id: domId('fallback-fields'),
                                    label: i18n.translate({
                                        id: layout()
                                            ? 'aur.form.additionalFields'
                                            : 'aur.form.fields',
                                    }),
                                }"
                            >
                                <div data-aur-form-group-content style="display: contents">
                                    @for (field of composition().unplaced; track field.id) {
                                        <aur-form-field
                                            data-aur-form-field
                                            [attr.data-aur-form-wide]="
                                                field.artifact === 'field.TEXT' ? '' : null
                                            "
                                            [field]="field"
                                            [context]="boundContexts()[field.id]!"
                                            [readOnly]="readOnly()"
                                            [ownerAdmission]="fieldOwnerAdmission"
                                            (fieldChange)="fieldChange.emit($event)"
                                            (fieldEdit)="fieldEdit.emit($event)"
                                            (fieldPage)="fieldPage.emit($event)"
                                            (fieldTouched)="fieldTouched.emit($event)"
                                        />
                                    }
                                </div>
                            </aur-form-group-outlet>
                        }
                        @for (
                            collection of composition().unplacedCollections;
                            track collection.id
                        ) {
                            <aur-detail-grid
                                [context]="boundCollections()[collection.id]!"
                                [readOnly]="readOnly()"
                                [businessActionOwner]="{
                                    scope: [definition().id],
                                    source: collectionBusinessSource,
                                    readOnly: collectionReadOnlySource,
                                }"
                                (actionSelected)="collectionActionSelected.emit($event)"
                                (gridChange)="collectionChange.emit($event)"
                                (gridEdit)="collectionEdit.emit($event)"
                                (gridPage)="collectionPage.emit($event)"
                                (gridTouched)="collectionTouched.emit($event)"
                            />
                        }
                        @if (
                            !composition().tabs.length &&
                            !composition().unplaced.length &&
                            !composition().unplacedCollections.length
                        ) {
                            <aur-form-text-outlet
                                [context]="{
                                    scope: 'empty-form',
                                    text: i18n.translate({ id: 'aur.form.empty' }),
                                }"
                            />
                        }
                    </div>
                </aur-form-body-outlet>
            </form>
        </aur-form-frame>
    `,
    styles: [
        `
            :host,
            aur-form-frame,
            form {
                display: block;
                min-width: 0;
            }
            [hidden] {
                display: none !important;
            }
            [role='tablist'] {
                display: flex;
                flex-wrap: wrap;
                gap: var(--aur-action-gap, var(--aur-space-2, 0.5rem));
                margin: 1rem 0;
            }
            button {
                min-height: var(
                    --aur-control-min-height,
                    var(--_aur-theme-control-min-height, auto)
                );
                max-width: 100%;
                white-space: normal;
                overflow-wrap: anywhere;
                padding: var(--aur-control-padding, 0.5rem);
                margin: 0.25rem;
                font: inherit;
                cursor: pointer;
            }
            [role='tab'][aria-selected='true'] {
                color: var(
                    --aur-selected-text,
                    var(--aur-control-text, var(--aur-text, ButtonText))
                );
                font-weight: bold;
                border-bottom: 0.25rem solid currentColor;
            }
            :focus-visible {
                outline: var(--aur-focus-width, var(--_aur-theme-focus-width, 3px)) solid
                    var(--aur-focus-color, currentColor);
                outline-offset: var(--aur-focus-offset, var(--_aur-theme-focus-offset, 2px));
            }
            fieldset {
                min-width: 0;
                margin: var(--aur-group-gap, var(--aur-space-3, 0.75rem)) 0;
            }
            aur-form-field {
                display: block;
                min-width: 0;
                margin: var(--aur-field-gap, var(--aur-space-3, 0.75rem)) 0;
            }
            [data-aur-form-group-content] > aur-form-field {
                flex: 1 1 var(--aur-form-field-basis, 18rem);
                max-width: 100%;
                --_aur-form-editor-width: 100%;
            }
            [data-aur-form-group-content] > aur-form-field[data-aur-form-wide],
            [data-aur-form-group-content] > aur-detail-grid,
            [data-aur-form-group-content] > aur-form-slot,
            [data-aur-form-group-content] > aur-form-text-outlet {
                flex: 1 1 100%;
                min-width: 0;
                max-width: 100%;
            }
            li,
            legend,
            h2,
            h3 {
                overflow-wrap: anywhere;
            }
        `,
        visualScopeStyles,
        visualControlStyles,
    ],
})
export class FormComposition {
    protected readonly i18n = inject(AurI18n);
    readonly collectionContexts = input<FormCollectionContexts>({});
    readonly collectionChange = output<DetailGridChange>();
    readonly collectionActionSelected = output<DetailGridActionSelection>();
    protected readonly boundCollections = computed(() => {
        const contexts = this.collectionContexts();
        for (const collection of this.definition().collections ?? []) {
            if (collection.excluded) continue;
            const context = Object.hasOwn(contexts, collection.id)
                ? contexts[collection.id]
                : undefined;
            if (
                !context ||
                context.id !== collection.id ||
                formPathKey(context.path) !== formPathKey(collection.path)
            )
                throw new Error('Missing or inconsistent collection context');
            validateGrid(context, true);
        }
        return contexts;
    });
    readonly definition = input.required<FormDefinition>();
    readonly contexts = input.required<FormFieldContexts>();
    /** Logical document lifetime for root, tab and section action admission. */
    readonly editingIdentity = input<EditorBindingIdentity>();
    readonly layout = input<FormLayout>();
    readonly readOnly = input(false);
    /** When supplied, the application updates this value in response to viewStateChange. */
    readonly viewState = input<FormViewState>();
    readonly viewStateChange = output<FormViewState>();
    readonly fieldChange = output<FormFieldChange>();
    readonly fieldEdit = output<FormFieldEdit>();
    readonly collectionEdit = output<DetailGridEdit>();
    readonly fieldPage = output<FormFieldPage>();
    readonly collectionPage = output<DetailGridPage>();
    readonly fieldTouched = output<FormFieldTouch>();
    readonly collectionTouched = output<DetailGridTouch>();
    readonly actionSelected = output<string>();
    private readonly slots = contentChildren(FormSlot);
    protected readonly slotTemplates = computed(() => {
        const templates = new Map<string, FormSlot['template']>();
        for (const slot of this.slots()) {
            const id = slot.aurFormSlot();
            if (typeof id !== 'string' || !id.trim()) throw new Error('Invalid form slot identity');
            if (templates.has(id)) throw new Error('Duplicate form slot identity');
            templates.set(id, slot.template);
        }
        return templates;
    });
    readonly composition = computed(() =>
        composeForm(this.definition(), this.layout(), [...this.slotTemplates().keys()]),
    );
    protected readonly boundContexts = computed(() => {
        validateFormContexts(this.definition(), this.contexts());
        return this.contexts();
    });
    protected readonly theme = inject(ThemeService);
    private readonly fieldOutlets = viewChildren(FormFieldOutlet);
    private readonly detailGrids = viewChildren(DetailGrid);
    private readonly localState = signal<FormViewState>({});
    private readonly state = computed(() => this.viewState() ?? this.localState());
    private readonly root = inject<ElementRef<HTMLElement>>(ElementRef);
    private readonly injector = inject(Injector);
    private readonly destroyRef = inject(DestroyRef);
    readonly selectedTab = computed(
        () =>
            this.composition().tabs.find((tab) => tab.id === this.state().selectedTab)?.id ??
            this.composition().tabs[0]?.id,
    );
    protected domId(...parts: string[]): string {
        return 'aur-form-' + encodeURIComponent(JSON.stringify([this.definition().id, ...parts]));
    }
    private update(state: FormViewState): void {
        this.localState.set(state);
        this.viewStateChange.emit(state);
    }
    selectTab(id: string): void {
        if (this.composition().tabs.some((tab) => tab.id === id))
            this.update({ ...this.state(), selectedTab: id });
    }
    collapsed(tabId: string, section: ComposedSection): boolean {
        return (
            section.collapsible &&
            (this.state().sections?.find(
                (item) => item.tabId === tabId && item.sectionId === section.id,
            )?.collapsed ??
                section.initiallyCollapsed)
        );
    }
    private expand(tab: ComposedTab, section: ComposedSection, collapsed: boolean): void {
        this.update({
            ...this.state(),
            selectedTab: tab.id,
            sections: [
                ...(this.state().sections ?? []).filter(
                    (item) => item.tabId !== tab.id || item.sectionId !== section.id,
                ),
                { tabId: tab.id, sectionId: section.id, collapsed },
            ],
        });
    }
    toggleSection(tabId: string, section: ComposedSection): void {
        const tab = this.composition().tabs.find((tab) => tab.id === tabId);
        if (tab && section.collapsible) this.expand(tab, section, !this.collapsed(tabId, section));
    }
    /** Read the authoritative composition at admission time, not captured tab inputs. */
    protected readonly tabsSource = (): FormTabsState | undefined => {
        const tabs = this.composition().tabs;
        const selectedTab = this.selectedTab();
        if (!tabs.length || selectedTab === undefined) return undefined;
        return {
            id: this.domId('tabs'),
            label: this.i18n.translate({
                id: 'aur.form.tabs',
                parameters: { label: this.definition().label },
            }),
            tabs: tabs.map((tab) => ({
                id: tab.id,
                label: tab.label ?? tab.id,
                tabId: this.domId('tab', tab.id),
                panelId: this.domId('panel', tab.id),
            })),
            selectedTab,
        };
    };
    protected readonly sectionSource = (scope: FormSectionScope): FormSectionState | undefined => {
        const tab = this.composition().tabs.find((item) => item.id === scope[0]);
        const section = tab?.sections.find((item) => item.id === scope[1]);
        if (!tab || !section) return undefined;
        const headingId = this.domId('section', tab.id, section.id);
        return {
            id: headingId,
            headingId,
            contentId: this.domId('section-content', tab.id, section.id),
            label: section.label ?? section.id,
            collapsible: section.collapsible,
            collapsed: this.collapsed(tab.id, section),
            active: this.selectedTab() === tab.id,
        };
    };
    protected setSectionCollapsed(tabId: string, sectionId: string, collapsed: boolean): void {
        const tab = this.composition().tabs.find((item) => item.id === tabId);
        const section = tab?.sections.find((item) => item.id === sectionId);
        if (
            tab &&
            section?.collapsible &&
            this.selectedTab() === tab.id &&
            this.collapsed(tab.id, section) !== collapsed
        )
            this.expand(tab, section, collapsed);
    }
    /** Admit field intents only against the parent's current placement and snapshot. */
    protected readonly fieldOwnerAdmission: FieldOwnerAdmission = (field, context) => {
        if (this.readOnly()) return false;
        const contexts = this.boundContexts();
        if (!Object.hasOwn(contexts, field.id) || contexts[field.id] !== context) return false;
        const composition = this.composition();
        if (composition.unplaced.includes(field)) return true;
        const tab = composition.tabs.find((entry) => entry.id === this.selectedTab());
        return (
            tab?.sections.some(
                (section) =>
                    !this.collapsed(tab.id, section) &&
                    section.groups.some((group) => group.fields.includes(field)),
            ) ?? false
        );
    };
    protected readonly collectionReadOnlySource = (): boolean => this.readOnly();
    protected readonly collectionBusinessSource: DetailBusinessActionOwner['source'] = (
        scope,
        collectionId,
        collectionPath,
    ) =>
        formCollectionBusinessContext(scope, collectionId, collectionPath, {
            formId: this.definition().id,
            composition: this.composition(),
            contexts: this.boundCollections(),
            selectedTab: this.selectedTab(),
            collapsed: (tabId, section) => this.collapsed(tabId, section),
        });
    /** Resolve at admission time; never authorize using a captured catalogue entry. */
    protected readonly actionSource = (scope: FormActionScope): FormActionsState | undefined => {
        if (scope[0] === 'collection' || scope[0] === 'row' || scope[0] === 'selection')
            return undefined;
        const composition = this.composition();
        const id = this.domId('actions', ...scope);
        let actions: readonly ContextAction[];
        let label: string;
        let active = true;
        if (scope[0] === 'root') {
            actions = composition.actions;
            label = this.i18n.translate({ id: 'aur.form.actions' });
        } else {
            const tab = composition.tabs.find((item) => item.id === scope[1]);
            if (!tab) return undefined;
            active = this.selectedTab() === tab.id;
            if (scope[0] === 'tab') {
                actions = tab.actions;
                label = tab.label ?? tab.id;
            } else {
                const section = tab.sections.find((item) => item.id === scope[2]);
                if (!section) return undefined;
                actions = section.actions;
                label = section.label ?? section.id;
                active = active && !this.collapsed(tab.id, section);
            }
            label = this.i18n.translate({
                id: label.trim() ? 'aur.form.contextActions' : 'aur.form.unnamedActions',
                parameters: { label },
            });
        }
        return {
            id,
            label,
            active,
            actions,
            bindingIdentities: [this.editingIdentity()],
            parameterKeys: formActionParameterKeys(this.definition(), actions),
        };
    };
    private readonly revealLifetime = new FormRevealLifetime();
    /** Reveal a header, keyed cell, row or collection. Optional completion reports actual focus. */
    revealPath(path: ValuePath, completed?: (focused: boolean) => void): boolean {
        beginFocusNavigation(this.root.nativeElement.ownerDocument);
        const current = this.revealLifetime.begin();
        if (this.destroyRef.destroyed || !path.length) {
            completed?.(false);
            return false;
        }
        if (this.revealHeader(path, current, completed)) return true;
        const collection = revealCollection(this.definition(), path);
        if (!collection) {
            completed?.(false);
            return false;
        }
        for (const tab of this.composition().tabs)
            for (const section of tab.sections)
                for (const group of section.groups)
                    if (group.collections.some((item) => item.id === collection.id))
                        this.expand(tab, section, false);
        this.scheduleFocus(
            () => {
                const latest = revealCollection(this.definition(), path);
                if (
                    !latest ||
                    latest.id !== collection.id ||
                    formPathKey(latest.path) !== formPathKey(collection.path)
                )
                    return false;
                return (
                    this.detailGrids()
                        .find((grid) => grid.context().id === collection.id)
                        ?.revealPath(path) ?? false
                );
            },
            current,
            completed,
        );
        return true;
    }
    /** External validation/error hosts may reveal a path without importing a document engine. */
    revealField(path: ValuePath): boolean {
        beginFocusNavigation(this.root.nativeElement.ownerDocument);
        const current = this.revealLifetime.begin();
        return !this.destroyRef.destroyed && this.revealHeader(path, current);
    }
    private scheduleFocus(
        focus: () => boolean,
        current: () => boolean,
        completed?: (focused: boolean) => void,
    ): void {
        const document = this.root.nativeElement.ownerDocument;
        const origin = document.activeElement;
        if (this.destroyRef.destroyed) {
            completed?.(false);
            return;
        }
        let done = false;
        const finish = (focused: boolean) => {
            if (done) return;
            done = true;
            unregister();
            completed?.(focused);
        };
        const unregister = this.destroyRef.onDestroy(() => {
            if (!done) {
                done = true;
                completed?.(false);
            }
        });
        afterNextRender(
            () => {
                const active = document.activeElement;
                finish(current() && (active === origin || active === document.body) && focus());
            },
            { injector: this.injector },
        );
    }
    private revealHeader(
        path: ValuePath,
        current: () => boolean,
        completed?: (focused: boolean) => void,
    ): boolean {
        const key = formPathKey(path),
            composition = this.composition();
        let match = composition.unplaced.find((field) => formPathKey(field.path) === key);
        for (const tab of composition.tabs)
            for (const section of tab.sections)
                for (const group of section.groups) {
                    const field = group.fields.find((field) => formPathKey(field.path) === key);
                    if (field) {
                        match = field;
                        this.expand(tab, section, false);
                    }
                }
        if (!match) return false;
        const fieldId = match.id;
        this.scheduleFocus(
            () => {
                if (
                    !this.definition().fields.some(
                        (field) =>
                            field.id === fieldId &&
                            !field.excluded &&
                            formPathKey(field.path) === key,
                    )
                )
                    return false;
                const context = this.boundContexts()[fieldId];
                if (!context || context.disabled) return false;
                const outlet = this.fieldOutlets?.().find((item) => item.field().id === fieldId);
                if (outlet?.focus()) {
                    this.root.nativeElement.ownerDocument.activeElement?.scrollIntoView({
                        block: 'nearest',
                        inline: 'nearest',
                        behavior: 'instant',
                    });
                    return true;
                }
                const wrapper = [
                    ...this.root.nativeElement.querySelectorAll<HTMLElement>(
                        'aur-form-field[data-aur-form-field]',
                    ),
                ].find((node) => isOwnedFormField(node, this.root.nativeElement, fieldId));
                const controls = wrapper?.querySelectorAll<HTMLElement>(
                    'input:not(:disabled),select:not(:disabled),textarea:not(:disabled),button:not(:disabled)',
                );
                for (const target of controls ?? []) {
                    if (
                        target.closest('aur-form-field') !== wrapper ||
                        target.closest('aur-form') !== this.root.nativeElement
                    )
                        continue;
                    if (target.tagName === 'BUTTON' && target.id !== context.id) continue;
                    target.focus();
                    if (target.ownerDocument.activeElement === target) return true;
                }
                return false;
            },
            current,
            completed,
        );
        return true;
    }
}
