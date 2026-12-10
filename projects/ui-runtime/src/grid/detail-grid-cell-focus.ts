/** SPDX-License-Identifier: Apache-2.0 */
import {
    Directive,
    ElementRef,
    inject,
    input,
    type OnChanges,
    type OnDestroy,
} from '@angular/core';
import { FormFieldOutlet } from '../form/form-outlets.js';

/** Private per-grid registry. Entries belong to retained views, not body placements. */
export class DetailGridCellFocusRegistry {
    private readonly targets = new Map<string, { readonly focus: () => boolean }>();

    register(key: string, focus: () => boolean): () => void {
        if (this.targets.has(key)) throw new Error('Duplicate detail cell focus target');
        const entry = { focus };
        this.targets.set(key, entry);
        return () => {
            if (this.targets.get(key) === entry) this.targets.delete(key);
        };
    }

    focus(key: string): boolean {
        return this.targets.get(key)?.focus() ?? false;
    }
}

/** Declared only on the host-owned cell template, never on a theme's markup. */
@Directive({ selector: '[aurDetailCellFocus]', standalone: true })
export class DetailGridCellFocus implements OnChanges, OnDestroy {
    readonly aurDetailCellFocus = input.required<string>();
    readonly focusRegistry = input.required<DetailGridCellFocusRegistry>();
    private readonly field = inject(FormFieldOutlet, { self: true, optional: true });
    private readonly root = inject<ElementRef<HTMLElement>>(ElementRef);
    private unregister?: () => void;

    ngOnChanges(): void {
        this.unregister?.();
        this.unregister = this.focusRegistry().register(this.aurDetailCellFocus(), () =>
            this.focus(),
        );
    }

    ngOnDestroy(): void {
        this.unregister?.();
        this.unregister = undefined;
    }

    private focus(): boolean {
        const root = this.root.nativeElement;
        if (!root.isConnected) return false;
        if (this.field) {
            if (this.field.context().disabled || !this.field.focus()) return false;
        } else {
            // Derived display cells are programmatically focusable, never additional tab stops.
            if (!root.hasAttribute('tabindex') || root.getAttribute('aria-disabled') === 'true')
                return false;
            root.focus({ preventScroll: true });
        }
        const active = root.ownerDocument.activeElement;
        if (!active || !root.contains(active)) return false;
        // Repeated reveal also exposes a focused editor that has been scrolled away.
        active.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'instant' });
        return true;
    }
}
