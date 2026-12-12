/** SPDX-License-Identifier: Apache-2.0 */
import { Directive, DestroyRef, ElementRef, effect, inject, input, signal } from '@angular/core';

/** A short, already localized action label; the trigger retains its own accessible name. */
@Directive({
    selector: '[aurActionHint]',
    standalone: true,
    host: {
        '[attr.title]': 'nativeFallback()',
        '(pointerenter)': 'enter($event)',
        '(pointerleave)': 'leave()',
        '(mouseenter)': 'enter()',
        '(mouseleave)': 'leave()',
        '(pointerdown)': 'dismiss()',
        '(focusin)': 'focus()',
        '(focusout)': 'blur()',
    },
})
export class AurActionHint {
    readonly aurActionHint = input.required<string>();
    private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    private readonly document = this.host.ownerDocument;
    private readonly window = this.document.defaultView;
    private panel?: HTMLElement;
    private readonly opened = signal(false);
    private timer?: number;
    private hovered = false;
    private focused = false;
    private panelHovered = false;
    private readonly onKey = (event: KeyboardEvent) => {
        if (event.key === 'Escape') this.dismiss();
    };
    private readonly onViewportChange = () => {
        const rect = this.host.getBoundingClientRect();
        if (!this.panel || !this.window) return;
        if (
            !this.host.isConnected ||
            rect.bottom <= 0 ||
            rect.top >= this.window.innerHeight ||
            rect.right <= 0 ||
            rect.left >= this.window.innerWidth
        )
            this.dismiss();
        else this.position(this.panel);
    };

    constructor() {
        effect(() => {
            const label = this.aurActionHint();
            if (!label.trim()) this.dismiss();
            else if (this.panel) {
                this.panel.textContent = label;
                this.position(this.panel);
            }
        });
        inject(DestroyRef).onDestroy(() => this.dismiss());
    }

    protected nativeFallback(): string | null {
        return this.opened() ? null : this.aurActionHint();
    }

    protected enter(event?: PointerEvent): void {
        if (event?.pointerType === 'touch') return;
        this.hovered = true;
        if (this.panel) this.cancelTimer();
        else this.schedule();
    }

    protected leave(): void {
        this.hovered = false;
        this.reconcile();
    }

    protected focus(): void {
        this.focused = this.host.matches(':focus-visible');
        if (this.focused) {
            if (this.panel) this.cancelTimer();
            else this.schedule();
        }
    }

    protected blur(): void {
        this.focused = false;
        this.reconcile();
    }

    private schedule(): void {
        if (
            this.timer !== undefined ||
            !this.window ||
            this.panel ||
            typeof this.host.showPopover !== 'function'
        )
            return;
        this.document.addEventListener('keydown', this.onKey);
        this.timer = this.window.setTimeout(() => {
            this.timer = undefined;
            if (this.hovered || this.focused) this.show();
        }, 400);
    }

    private cancelTimer(): void {
        if (this.timer !== undefined) this.window?.clearTimeout(this.timer);
        this.timer = undefined;
    }

    private reconcile(): void {
        if (this.hovered || this.focused || this.panelHovered) return;
        this.cancelTimer();
        if (this.panel && this.window) {
            // Allow the pointer to cross the small gap to the hint itself.
            this.timer = this.window.setTimeout(() => this.dismiss(), 160);
        } else this.dismiss();
    }

    private show(): void {
        const label = this.aurActionHint();
        const parent = this.host.parentElement;
        if (!this.host.isConnected || !parent || !label.trim()) {
            this.dismiss();
            return;
        }
        const panel = this.document.createElement('span');
        panel.setAttribute('popover', 'manual');
        panel.setAttribute('data-aur-action-hint', '');
        // The text duplicates the trigger's accessible name, not a separate description.
        panel.setAttribute('aria-hidden', 'true');
        panel.textContent = label;
        panel.style.cssText = `
            position: fixed; inset: auto; margin: 0; box-sizing: border-box;
            max-width: min(22rem, calc(100vw - 16px)); white-space: normal;
            overflow-wrap: anywhere; pointer-events: auto;
            padding: var(--aur-control-padding, .4rem .55rem);
            border: var(--aur-border-width, var(--_aur-theme-border-width, 1px)) solid var(--aur-control-border, ButtonBorder);
            border-radius: var(--aur-radius, .3rem);
            background: var(--aur-surface, Canvas); color: var(--aur-text, CanvasText);
            font-family: var(--aur-font-family, inherit);
            font-size: var(--aur-secondary-size, var(--_aur-theme-secondary-size, .85rem));
            line-height: var(--aur-line-height, var(--_aur-theme-line-height, 1.4));`;
        panel.addEventListener('pointerenter', () => {
            this.panelHovered = true;
            this.cancelTimer();
        });
        panel.addEventListener('pointerleave', () => {
            this.panelHovered = false;
            this.reconcile();
        });
        panel.addEventListener('click', (event) => event.stopPropagation());
        // Keep the theme's inherited tokens, but escape scroll-container clipping via the top layer.
        parent.appendChild(panel);
        this.panel = panel;
        try {
            panel.showPopover();
            this.opened.set(true);
        } catch {
            // Leave the localized native title available if the top layer cannot open.
            this.dismiss();
            return;
        }
        this.position(panel);
        this.window?.addEventListener('resize', this.onViewportChange);
        this.window?.addEventListener('scroll', this.onViewportChange, true);
    }

    private position(panel: HTMLElement): void {
        if (!this.window) return;
        const trigger = this.host.getBoundingClientRect();
        const size = panel.getBoundingClientRect();
        const left = Math.max(
            8,
            Math.min(
                trigger.left + (trigger.width - size.width) / 2,
                this.window.innerWidth - size.width - 8,
            ),
        );
        const above = trigger.top - size.height - 6;
        const top =
            above >= 8
                ? above
                : Math.min(trigger.bottom + 6, this.window.innerHeight - size.height - 8);
        panel.style.left = `${left}px`;
        panel.style.top = `${Math.max(8, top)}px`;
    }

    protected dismiss(): void {
        this.cancelTimer();
        this.hovered = this.focused = this.panelHovered = false;
        this.panel?.remove();
        this.panel = undefined;
        this.opened.set(false);
        this.document.removeEventListener('keydown', this.onKey);
        this.window?.removeEventListener('resize', this.onViewportChange);
        this.window?.removeEventListener('scroll', this.onViewportChange, true);
    }
}
