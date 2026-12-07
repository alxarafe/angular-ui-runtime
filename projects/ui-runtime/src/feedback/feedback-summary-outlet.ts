/** SPDX-License-Identifier: Apache-2.0 */
import {
    Component,
    DestroyRef,
    ElementRef,
    Injector,
    ViewContainerRef,
    afterNextRender,
    computed,
    effect,
    inject,
    input,
    inputBinding,
    output,
    untracked,
    viewChild,
    type ComponentRef,
    type Type,
} from '@angular/core';
import { ThemeResolver } from '../theme/theme-runtime.js';
import { retainedFocusWithin } from '../structure/retained-focus.js';
import {
    FeedbackSummaryGate,
    type FeedbackSummaryState,
    type FeedbackSummaryTarget,
} from './feedback-summary-gate.js';
import {
    AurFeedbackSummaryPresentation,
    type FeedbackSummaryActionId,
    type FeedbackSummaryPresentation,
    type FeedbackSummaryPresentationContext,
} from './feedback-summary-presentation.js';

function sameSnapshot(a: FeedbackSummaryState, b: FeedbackSummaryState): boolean {
    return a.feedback === b.feedback && a.reveal === b.reveal;
}
function available(
    context: FeedbackSummaryPresentationContext,
    id: FeedbackSummaryActionId,
): boolean {
    return id === 'first-invalid'
        ? !!context.firstInvalid?.enabled
        : [...context.errors.items, ...context.deferred.items].some((item) => item.action === id);
}
interface PendingFocus {
    readonly id: FeedbackSummaryActionId;
    readonly state: FeedbackSummaryState;
}

/** Internal presentation mount; the summary host alone owns asynchronous navigation. */
@Component({
    selector: 'aur-feedback-summary-outlet',
    standalone: true,
    template: '<ng-container #target />',
    styles: [':host{display:block;min-width:0}'],
    host: { '(focusin)': 'captureAction()' },
})
export class FeedbackSummaryOutlet {
    readonly source = input.required<() => FeedbackSummaryState>();
    readonly requested = output<FeedbackSummaryTarget>();
    // FeedbackSummary historically also works without a configured theme registry.
    private readonly resolver = inject(ThemeResolver, { optional: true });
    private readonly owner = inject(DestroyRef);
    private readonly injector = inject(Injector);
    private readonly root = inject<ElementRef<HTMLElement>>(ElementRef);
    private readonly target = viewChild('target', { read: ViewContainerRef });
    private readonly gate = new FeedbackSummaryGate(
        (target) => this.requested.emit(target),
        () => this.refreshAdmission(),
    );
    private readonly projection = computed(() => {
        const state = this.source()();
        const implementation =
            this.resolver?.resolveComponent('feedbackSummary') ?? AurFeedbackSummaryPresentation;
        const context = this.gate.update(state, implementation);
        return context && { state, implementation, context };
    });
    private component?: ComponentRef<FeedbackSummaryPresentation>;
    private implementation?: Type<FeedbackSummaryPresentation>;
    private mountedState?: FeedbackSummaryState;
    private mount?: object;
    private captured?: { readonly node: Element; readonly id: FeedbackSummaryActionId };
    private pending?: PendingFocus;

    constructor() {
        const document = this.root.nativeElement.ownerDocument;
        const moved = (event: FocusEvent) => {
            if (event.target !== document.body) this.pending = undefined;
        };
        document.addEventListener('focusin', moved);
        this.owner.onDestroy(() => {
            document.removeEventListener('focusin', moved);
            this.pending = undefined;
            this.gate.destroy();
        });
        effect(() => {
            const target = this.target();
            const next = this.projection();
            if (!target || !next) return;
            untracked(() => this.render(target, next));
        });
    }

    refreshAdmission(): void {
        if (!this.owner.destroyed) this.projection();
    }

    private render(
        target: ViewContainerRef,
        next: {
            state: FeedbackSummaryState;
            implementation: Type<FeedbackSummaryPresentation>;
            context: FeedbackSummaryPresentationContext;
        },
    ): void {
        const root = this.root.nativeElement,
            document = root.ownerDocument;
        if (this.pending && !sameSnapshot(this.pending.state, next.state)) this.pending = undefined;
        if (this.implementation !== next.implementation) {
            const active = document.activeElement;
            const retained = active === document.body ? retainedFocusWithin(root) : undefined;
            if (this.mountedState && sameSnapshot(this.mountedState, next.state)) {
                const action = root.contains(active)
                    ? this.component?.instance.activeAction()
                    : retained && this.captured?.node === retained
                      ? this.captured.id
                      : undefined;
                if (action !== undefined && available(next.context, action))
                    this.pending = { id: action, state: next.state };
            }
            this.component = undefined;
            this.captured = undefined;
            target.clear();
            this.implementation = next.implementation;
            // Never supply a new implementation's admitted callbacks to the retiring component.
            let context = next.context;
            const mount = {};
            this.mount = mount;
            this.component = target.createComponent(next.implementation, {
                bindings: [
                    inputBinding('context', () => {
                        const current = this.projection();
                        if (current?.implementation === next.implementation && this.mount === mount)
                            context = current.context;
                        return context;
                    }),
                ],
            });
        }
        this.mountedState = next.state;
        const pending = this.pending;
        if (!pending || next.state.busy) return;
        // Restoring while busy would change the navigation's original focused node.
        // Let it finish first; a successful reveal or independent focus wins instead.
        afterNextRender(
            () => {
                const current = this.projection();
                if (
                    this.owner.destroyed ||
                    this.pending !== pending ||
                    !current ||
                    current.state.busy
                )
                    return;
                this.pending = undefined;
                if (
                    root.isConnected &&
                    document.activeElement === document.body &&
                    sameSnapshot(pending.state, current.state) &&
                    available(current.context, pending.id)
                )
                    this.component?.instance.focus(pending.id);
            },
            { injector: this.injector },
        );
    }
    protected captureAction(): void {
        const node = this.root.nativeElement.ownerDocument.activeElement;
        const id = this.component?.instance.activeAction();
        this.captured = node && id !== undefined ? { node, id } : undefined;
    }
}
