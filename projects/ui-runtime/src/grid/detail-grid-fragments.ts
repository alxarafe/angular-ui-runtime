/** SPDX-License-Identifier: Apache-2.0 */
import {
    Directive,
    Injectable,
    ViewContainerRef,
    inject,
    input,
    type EmbeddedViewRef,
    type OnChanges,
    type OnDestroy,
    type TemplateRef,
} from '@angular/core';
import type { DetailGridColumn, DetailGridRow } from './grid-definition.js';

export interface DetailGridFragmentContext {
    $implicit: DetailGridRow;
    column?: DetailGridColumn;
}
interface Fragment {
    readonly template: TemplateRef<DetailGridFragmentContext>;
    view: EmbeddedViewRef<DetailGridFragmentContext>;
    target?: ViewContainerRef;
}

/** Private, collection-local owner. Only the runtime can park or retire its fragments. */
@Injectable()
export class DetailGridFragments implements OnDestroy {
    private readonly fragments = new Map<string, Fragment>();

    mount(
        key: string,
        template: TemplateRef<DetailGridFragmentContext>,
        context: DetailGridFragmentContext,
        target: ViewContainerRef,
    ): void {
        const fragment = this.fragments.get(key);
        if (!fragment) {
            const view = target.createEmbeddedView(template, { ...context });
            this.fragments.set(key, { template, view, target });
            return;
        }
        if (fragment.template !== template || fragment.view.destroyed)
            throw new Error('Invalid retained detail fragment');
        if (fragment.target && fragment.target !== target)
            throw new Error('Duplicate detail fragment target');
        // Refresh the existing context object. Replacing the ViewRef would retire its editors.
        fragment.view.context.$implicit = context.$implicit;
        fragment.view.context.column = context.column;
        if (!fragment.target) {
            fragment.view = target.insert(
                fragment.view,
            ) as EmbeddedViewRef<DetailGridFragmentContext>;
            fragment.target = target;
        }
        fragment.view.markForCheck();
    }

    release(key: string, target: ViewContainerRef): void {
        const fragment = this.fragments.get(key);
        // A retiring anchor must not destroy a parked or already transferred view.
        if (!fragment || fragment.target !== target) return;
        this.fragments.delete(key);
        this.destroy(fragment);
    }

    /** Called before a structural presentation is destroyed, never by its anchors. */
    parkAll(): void {
        for (const fragment of this.fragments.values()) {
            const target = fragment.target;
            if (!target) continue;
            const index = target.indexOf(fragment.view);
            if (index < 0) throw new Error('Missing retained detail fragment');
            const detached = target.detach(
                index,
            ) as EmbeddedViewRef<DetailGridFragmentContext> | null;
            if (!detached) throw new Error('Lost retained detail fragment');
            // Angular may return a different wrapper for the same underlying view.
            fragment.view = detached;
            fragment.target = undefined;
        }
    }

    /** End of a transfer: unclaimed fragments have no current placement. */
    discardParked(): void {
        for (const [key, fragment] of this.fragments) {
            if (fragment.target) continue;
            this.fragments.delete(key);
            this.destroy(fragment);
        }
    }

    ngOnDestroy(): void {
        for (const fragment of this.fragments.values()) this.destroy(fragment);
        this.fragments.clear();
    }

    private destroy(fragment: Fragment): void {
        if (fragment.view.destroyed) return;
        const target = fragment.target;
        const index = target?.indexOf(fragment.view) ?? -1;
        if (target && index >= 0) target.remove(index);
        else fragment.view.destroy();
    }
}

/** Internal neutral-table insertion point. It declares placement, not editor ownership. */
@Directive({ selector: '[aurDetailFragment]', standalone: true })
export class DetailGridFragmentOutlet implements OnChanges, OnDestroy {
    readonly aurDetailFragment = input.required<TemplateRef<DetailGridFragmentContext>>();
    readonly fragmentKey = input.required<string>();
    readonly fragmentContext = input.required<DetailGridFragmentContext>();
    private readonly target = inject(ViewContainerRef);
    private readonly owner = inject(DetailGridFragments);
    private key?: string;

    ngOnChanges(): void {
        const key = this.fragmentKey();
        if (this.key !== undefined && this.key !== key) this.owner.release(this.key, this.target);
        this.owner.mount(key, this.aurDetailFragment(), this.fragmentContext(), this.target);
        this.key = key;
    }

    ngOnDestroy(): void {
        if (this.key !== undefined) this.owner.release(this.key, this.target);
    }
}
