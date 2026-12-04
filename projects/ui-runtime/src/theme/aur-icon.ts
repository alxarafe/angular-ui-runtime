/** SPDX-License-Identifier: Apache-2.0 */
import {
    Component,
    DestroyRef,
    ViewContainerRef,
    computed,
    effect,
    inject,
    input,
    inputBinding,
    output,
    outputBinding,
    signal,
    viewChild,
    type Type,
} from '@angular/core';
import { AurI18n } from '../i18n/i18n.js';
import type { AurMessageDescriptor } from '../i18n/contracts.js';
import { ThemeRegistry, ThemeResolver } from './theme-runtime.js';
import type {
    IconDegradation,
    IconName,
    IconPresentation,
    IconRenderContext,
    IconResolution,
} from './icons.js';

/** Non-interactive graphic host. Its injector resolves graphics; CSS inherits independently. */
@Component({
    selector: 'aur-icon',
    template: `<span class="graphic" aria-hidden="true" inert><ng-container #target /></span>
        @if (status() === 'unavailable' && mode() === 'meaningful') {
            <span class="fallback">{{ accessibleLabel() }}</span>
        }`,
    styles: [
        ':host{display:inline-flex;vertical-align:middle;color:inherit;font-size:inherit;line-height:1}.graphic{display:inline-flex;pointer-events:none}.fallback{line-height:normal}',
    ],
    host: {
        '[attr.aria-hidden]': "mode() === 'decorative' ? 'true' : null",
        '[attr.role]': "mode() === 'meaningful' ? 'img' : null",
        '[attr.aria-label]': 'accessibleLabel()',
        '[attr.data-icon-status]': 'status()',
    },
})
export class AurIcon {
    readonly name = input.required<IconName>();
    readonly mode = input<'decorative' | 'meaningful'>('decorative');
    readonly label = input<string | AurMessageDescriptor>();
    readonly degraded = output<IconDegradation>();
    private readonly state = signal<'ready' | 'fallback' | 'unavailable'>('ready');
    readonly status = this.state.asReadonly();
    private readonly i18n = inject(AurI18n);
    protected readonly accessibleLabel = computed(() => {
        if (!['decorative', 'meaningful'].includes(this.mode()))
            throw new Error('Invalid icon accessibility mode');
        if (this.mode() === 'decorative') return null;
        const label = this.label();
        const text = typeof label === 'string' ? label : label ? this.i18n.translate(label) : '';
        if (!text.trim()) throw new Error('Meaningful icons require a nonempty accessible label');
        return text;
    });
    private readonly target = viewChild('target', { read: ViewContainerRef });
    private readonly resolver = inject(ThemeResolver);
    private readonly registry = inject(ThemeRegistry);
    private readonly context = signal<IconRenderContext>({ name: 'info' });
    private primary?: IconResolution;
    private rendered?: Type<IconPresentation>;
    private renderedTheme = '';
    private epoch = 0;
    private mount = 0;
    private destroyed = false;
    private readonly failed = new Set<Type<IconPresentation>>();
    constructor() {
        inject(DestroyRef).onDestroy(() => {
            this.destroyed = true;
            this.epoch++;
            this.mount++;
        });
        effect(() => {
            const primary = this.resolver.resolveIcon(this.name());
            const target = this.target();
            if (!target) return;
            const unchanged =
                this.primary?.name === primary.name && this.primary.component === primary.component;
            this.primary = primary;
            if (unchanged) {
                if (this.rendered === primary.component) this.renderedTheme = primary.theme;
                return;
            }
            this.epoch++;
            this.failed.clear();
            this.state.set('ready');
            this.context.set(Object.freeze({ name: primary.name }));
            this.render(target, primary.component, primary.theme);
        });
    }
    private render(
        target: ViewContainerRef,
        component: Type<IconPresentation>,
        theme: string,
    ): void {
        this.renderedTheme = theme;
        if (this.rendered === component) return;
        const mount = ++this.mount;
        target.clear();
        this.rendered = component;
        target.createComponent(component, {
            bindings: [
                inputBinding('context', this.context),
                outputBinding('unavailable', () => {
                    const epoch = this.epoch;
                    queueMicrotask(() => {
                        if (this.destroyed || mount !== this.mount || epoch !== this.epoch) return;
                        // Selection can change before Angular's next render/effect flush.
                        const current = this.resolver.resolveIcon(this.name());
                        if (
                            current.name === this.primary?.name &&
                            current.component === this.primary.component
                        )
                            this.unavailable(target);
                    });
                }),
            ],
        });
    }
    private unavailable(target: ViewContainerRef): void {
        if (!this.rendered || !this.primary) return;
        this.failed.add(this.rendered);
        const name = this.primary.name;
        const defaults = this.registry.require('default').icons;
        const fallback = Object.hasOwn(defaults, name) ? defaults[name] : undefined;
        const canFallback =
            this.renderedTheme !== 'default' && fallback && !this.failed.has(fallback);
        const diagnostic = Object.freeze({
            name,
            failedTheme: this.renderedTheme,
            fallback: canFallback ? ('default' as const) : ('none' as const),
        });
        if (canFallback) {
            this.state.set('fallback');
            this.render(target, fallback, 'default');
        } else {
            this.mount++;
            target.clear();
            this.rendered = undefined;
            this.state.set('unavailable');
        }
        this.degraded.emit(diagnostic);
    }
}
