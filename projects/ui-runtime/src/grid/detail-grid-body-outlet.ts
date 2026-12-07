/** SPDX-License-Identifier: Apache-2.0 */
import {
    Component,
    DestroyRef,
    ElementRef,
    Injector,
    ViewContainerRef,
    afterEveryRender,
    afterNextRender,
    computed,
    effect,
    inject,
    input,
    inputBinding,
    untracked,
    viewChild,
    type ComponentRef,
    type OnDestroy,
    type TemplateRef,
    type Type,
} from '@angular/core';
import { captureRetainedFocus, retainedFocusWithin } from '../structure/retained-focus.js';
import { ThemeResolver } from '../theme/theme-runtime.js';
import { DetailGridFragments, type DetailGridFragmentContext } from './detail-grid-fragments.js';
import { DetailGridPlacementSession, type DetailGridBodyState } from './detail-grid-placement.js';
import type { DetailGridBodyPresentation } from './detail-grid-body.js';

@Component({
    selector: 'aur-detail-grid-body-outlet',
    standalone: true,
    template: '<ng-container #target />',
    styles: [':host{display:block;min-width:0;max-width:100%}'],
    host: { '(focusin)': 'captureRegion()' },
})
export class DetailGridBodyOutlet implements OnDestroy {
    readonly source = input.required<() => DetailGridBodyState>();
    readonly cellTemplate = input.required<TemplateRef<DetailGridFragmentContext>>();
    readonly rowTemplate = input.required<TemplateRef<DetailGridFragmentContext>>();
    private readonly target = viewChild('target', { read: ViewContainerRef });
    private readonly resolver = inject(ThemeResolver);
    private readonly fragments = inject(DetailGridFragments);
    private readonly owner = inject(DestroyRef);
    private readonly injector = inject(Injector);
    private readonly root = inject<ElementRef<HTMLElement>>(ElementRef);
    private component?: ComponentRef<DetailGridBodyPresentation>;
    private session?: DetailGridPlacementSession;
    private implementation?: Type<DetailGridBodyPresentation>;
    private regionNode?: Element;

    constructor() {
        afterEveryRender(() => this.session?.assertComplete(), { injector: this.injector });
        effect(() => {
            const target = this.target();
            if (!target) return;
            const implementation = this.resolver.resolveComponent('detailGridBody');
            // State changes in an unchanged implementation update its keyed placements, not its mount.
            if (implementation === this.implementation) return;
            untracked(() => this.replace(target, implementation));
        });
    }

    private replace(
        target: ViewContainerRef,
        implementation: Type<DetailGridBodyPresentation>,
    ): void {
        const root = this.root.nativeElement,
            document = root.ownerDocument;
        const active = document.activeElement;
        const retained = active === document.body ? retainedFocusWithin(root) : undefined;
        const focused = (active && root.contains(active) ? active : retained) as
            HTMLElement | undefined;
        const state = this.source()();
        const sameScope = this.component?.instance.context().id === state.id;
        const region =
            sameScope &&
            !!focused &&
            (this.component?.instance.activeRegion() || focused === this.regionNode);
        const text = focused as HTMLInputElement | HTMLTextAreaElement | undefined;
        const selection =
            text && typeof text.selectionStart === 'number' && typeof text.selectionEnd === 'number'
                ? {
                      start: text.selectionStart,
                      end: text.selectionEnd,
                      direction: text.selectionDirection ?? undefined,
                  }
                : undefined;
        if (focused && sameScope && !region) captureRetainedFocus(target, [root], this.injector)();
        this.fragments.parkAll();
        this.session?.retire();
        this.component = undefined;
        this.regionNode = undefined;
        target.clear();
        const session = new DetailGridPlacementSession(this.fragments);
        this.session = session;
        this.implementation = implementation;
        const context = computed(() =>
            session.project(this.source()(), this.cellTemplate(), this.rowTemplate()),
        );
        const injector = Injector.create({
            parent: target.injector,
            providers: [{ provide: DetailGridPlacementSession, useValue: session }],
        });
        try {
            const component = target.createComponent(implementation, {
                injector,
                bindings: [inputBinding('context', context)],
            });
            this.component = component;
            component.onDestroy(() => injector.destroy());
            // Claim all placements before retiring views absent from the incoming body.
            component.changeDetectorRef.detectChanges();
            session.assertComplete();
        } catch (error) {
            target.clear();
            session.retire();
            this.component = undefined;
            this.implementation = undefined;
            throw error;
        } finally {
            this.fragments.discardParked();
        }
        if (focused && sameScope)
            afterNextRender(
                () => {
                    if (this.owner.destroyed || this.session !== session || !root.isConnected)
                        return;
                    if (
                        document.activeElement !== document.body &&
                        document.activeElement !== focused
                    )
                        return;
                    if (region) {
                        if (document.activeElement === document.body) this.focusRegion();
                    } else if (focused.isConnected && root.contains(focused)) {
                        if (document.activeElement === document.body)
                            focused.focus({ preventScroll: true });
                        if (selection && document.activeElement === focused)
                            text?.setSelectionRange(
                                selection.start,
                                selection.end,
                                selection.direction,
                            );
                    }
                },
                { injector: this.injector },
            );
    }

    focusRegion(): boolean {
        return this.component?.instance.focusRegion() ?? false;
    }
    protected captureRegion(): void {
        this.regionNode = this.component?.instance.activeRegion()
            ? (this.root.nativeElement.ownerDocument.activeElement ?? undefined)
            : undefined;
    }
    ngOnDestroy(): void {
        this.session?.retire();
    }
}
