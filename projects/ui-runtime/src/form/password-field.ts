/** SPDX-License-Identifier: Apache-2.0 */
import {
    Component,
    Injector,
    TemplateRef,
    ViewContainerRef,
    computed,
    effect,
    inject,
    input,
    inputBinding,
    viewChild,
    type EmbeddedViewRef,
    type Type,
} from '@angular/core';
import { captureRetainedFocus } from '../structure/retained-focus.js';
import { injectPresentationFamilyOverrides } from '../theme/presentation-family.js';
import { RetainedPresentationFrame } from '../structure/retained-presentation-frame.js';
import { ThemeArtifact } from '../theme/theme-definition.js';
import { ThemeResolver } from '../theme/theme-runtime.js';
import type { PasswordPresentation, PasswordPresentationContext } from './password-presentation.js';
import { visualControlStyles, visualScopeStyles } from '../theme/visual-styles.js';

/** Ephemeral native password entry, deliberately outside the document editor pipeline. */
@Component({
    selector: 'aur-password-field',
    template: `
        <ng-template #projected>
            <input
                type="password"
                [id]="inputId()"
                [attr.autocomplete]="autocomplete()"
                [disabled]="disabled()"
                [required]="required()"
                [attr.aria-invalid]="invalid() || null"
                [attr.aria-describedby]="describedBy() || null"
            />
        </ng-template>
        <ng-container #owned /><ng-container #target /><ng-container #frameTarget />
    `,
    styles: [
        `
            @layer aur-control-fallback {
                ${visualScopeStyles}
                ${visualControlStyles}
                :host {
                    display: block;
                    min-width: 0;
                }
                input {
                    box-sizing: border-box;
                    width: 100%;
                    min-width: 0;
                }
            }
        `,
    ],
})
export class PasswordField {
    readonly inputId = input.required<string>();
    readonly label = input.required<string>();
    readonly autocomplete = input<'current-password' | 'new-password'>('current-password');
    readonly disabled = input(false);
    readonly required = input(false);
    readonly invalid = input(false);
    readonly describedBy = input('');
    private readonly resolver = inject(ThemeResolver);
    private readonly injector = inject(Injector);
    private readonly projected = viewChild<TemplateRef<unknown>>('projected');
    private readonly owned = viewChild('owned', { read: ViewContainerRef });
    private readonly target = viewChild('target', { read: ViewContainerRef });
    private readonly frameTarget = viewChild('frameTarget', { read: ViewContainerRef });
    private readonly localFrames = injectPresentationFamilyOverrides();
    private frame?: RetainedPresentationFrame;
    private mountedNode?: HTMLElement;
    private view?: EmbeddedViewRef<unknown>;
    private rendered?: Type<PasswordPresentation>;
    private secret?: HTMLInputElement;
    private destroyed = false;
    private readonly context = computed<PasswordPresentationContext>(() =>
        Object.freeze({
            inputId: this.inputId(),
            label: this.label(),
            autocomplete: this.autocomplete(),
            disabled: this.disabled(),
            required: this.required(),
            invalid: this.invalid(),
            describedBy: this.describedBy(),
        }),
    );

    constructor() {
        effect(() => {
            const projected = this.projected(),
                owned = this.owned(),
                target = this.target(),
                frameTarget = this.frameTarget();
            if (!projected || !owned || !target || !frameTarget) return;
            const frame = this.resolver.resolvePresentationSlot(
                'fieldFrame',
                ThemeArtifact.FieldPassword,
                this.inputId(),
                this.localFrames,
            );
            const updateFrame = () => {
                if (frame) this.frame ??= new RetainedPresentationFrame();
                if (this.mountedNode)
                    this.frame?.update(frame, this.mountedNode, target, frameTarget, this.injector);
            };
            const implementation = this.resolver.resolve(ThemeArtifact.FieldPassword);
            if (implementation === this.rendered) {
                updateFrame();
                return;
            }
            if (!this.view) {
                this.view = owned.createEmbeddedView(projected);
                this.secret = this.view.rootNodes[0] as HTMLInputElement;
            }
            const restore = captureRetainedFocus(target, this.view.rootNodes, this.injector);
            this.frame?.release(target, frameTarget);
            target.clear();
            const mounted = target.createComponent(implementation, {
                projectableNodes: [this.view.rootNodes],
                bindings: [inputBinding('context', this.context)],
            });
            this.mountedNode = mounted.location.nativeElement as HTMLElement;
            updateFrame();
            this.rendered = implementation;
            restore();
        });
    }

    /** Read once and clear synchronously. An unavailable or disabled control returns undefined. */
    takeValue(): string | undefined {
        if (this.destroyed) return undefined;
        const node = this.secret;
        if (!node?.isConnected || this.disabled() || node.matches(':disabled')) return undefined;
        const value = node.value;
        node.value = '';
        return value;
    }

    /** Discard an unsubmitted value, even when disabled. */
    clear(): void {
        const node = this.secret;
        if (node) node.value = '';
    }

    focus(): boolean {
        if (this.destroyed) return false;
        const node = this.secret;
        if (!node?.isConnected || this.disabled() || node.matches(':disabled')) return false;
        node.focus();
        return node.ownerDocument.activeElement === node;
    }

    ngOnDestroy(): void {
        this.clear();
        this.destroyed = true;
        this.secret = undefined;
    }
}
