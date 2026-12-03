/** Repository-local progressive theme probes, compiled against public APF exports only. */
import { Component, input, output } from '@angular/core';
import {
    type ThemeDefinition,
    type FormPresentationContext,
    type ThemeNavigationComponent,
    type ThemeNavigationItem,
    type ThemeNavigationSelection,
    type ThemeLinkActivationHandler,
} from '@alxarafe/ui-runtime';
import { DefaultNavigation } from '@alxarafe/ui-theme-default';
import { QaAlternativeField } from './fixtures';
// A distinct Navigation can compose the existing public tree without replacing Shell.
@Component({
    selector: 'qa-progressive-navigation',
    imports: [DefaultNavigation],
    template: `<aur-default-navigation
        [items]="items()"
        [linkActivation]="linkActivation()"
        (selected)="selected.emit($event)"
    />`,
    host: { 'data-testid': 'progressive-navigation' },
})
class ProgressiveNavigation implements ThemeNavigationComponent {
    readonly items = input<readonly ThemeNavigationItem[]>([]);
    readonly selected = output<ThemeNavigationSelection>();
    readonly linkActivation = input<ThemeLinkActivationHandler>();
}

@Component({
    template: '<aside data-testid="progressive-frame"><ng-content /></aside>',
    host: { 'data-progressive-frame': '' },
})
class ProgressiveFrame {
    readonly context = input.required<FormPresentationContext>();
}

export const CORPORATE_THEME: ThemeDefinition = {
    id: 'corporate',
    cssClass: 'theme-corporate',
};
export const PROGRESSIVE_THEMES: readonly ThemeDefinition[] = [
    CORPORATE_THEME,
    {
        id: 'single-string',
        cssClass: 'theme-default',
        overrides: { 'field.STRING': QaAlternativeField },
    },
    {
        id: 'navigation-only',
        cssClass: 'theme-default',
        overrides: { navigation: ProgressiveNavigation },
    },
    {
        id: 'single-integer',
        cssClass: 'theme-default',
        overrides: { 'field.INTEGER': QaAlternativeField },
    },
    { id: 'form-only', cssClass: 'theme-default', components: { form: ProgressiveFrame } },
    { id: 'list-only', cssClass: 'theme-default', components: { listGrid: ProgressiveFrame } },
    { id: 'detail-only', cssClass: 'theme-default', components: { detailGrid: ProgressiveFrame } },
];
