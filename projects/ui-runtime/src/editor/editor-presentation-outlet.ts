import { retainedFocusWithin } from '../structure/retained-focus.js';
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
    viewChild,
    type ComponentRef,
} from '@angular/core';
import { ThemeResolver } from '../theme/theme-runtime.js';
import { injectPresentationFamilyOverrides } from '../theme/presentation-family.js';
import { RetainedPresentationFrame } from '../structure/retained-presentation-frame.js';
import { EditorPresentationGate } from './editor-presentation-gate.js';
import type {
    EditorPresentation,
    EditorPresentationContext,
    EditorRole,
    EditorSurfaceIdentity,
} from './editor-presentation.js';

/** Controlled value port shared by functional document and scalar hosts. */
@Component({
    selector: 'aur-editor-presentation-outlet',
    template: '<ng-container #target /><ng-container #frameTarget />',
    styles: [':host{display:contents}'],
    host: { class: 'aur-editor-controls', '(focusin)': 'rememberFocus($event)' },
})
export class AurEditorPresentationOutlet {
    readonly context = input.required<EditorPresentationContext>();
    /** @internal A functional field owner already resolves the frame. */
    readonly fieldFrameOwned = input(false);
    /** Exact owner identity for a composite editor with distinct surface IDs. */
    readonly frameId = input<string>();
    private readonly resolver = inject(ThemeResolver);
    private readonly owner = inject(DestroyRef);
    private readonly root = inject<ElementRef<HTMLElement>>(ElementRef);
    private readonly injector = inject(Injector);
    private readonly target = viewChild('target', { read: ViewContainerRef });
    private readonly frameTarget = viewChild('frameTarget', { read: ViewContainerRef });
    private readonly localFrames = injectPresentationFamilyOverrides();
    private frame?: RetainedPresentationFrame;
    private readonly gate = new EditorPresentationGate(
        (identity) => this.reconcile(identity),
        () => {
            this.projection();
        },
    );
    private readonly presentationId = computed(() => {
        const surfaces = this.context().surfaces;
        return this.frameId() ?? (surfaces.length === 1 ? surfaces[0].access.id : undefined);
    });
    private readonly projection = computed(() => {
        const source = this.context();
        const component = this.resolver.resolveEditorComponent(
            source.key,
            this.presentationId(),
            this.localFrames,
        );
        return { component, ...this.gate.update(source, component) };
    });
    private component?: ComponentRef<EditorPresentation>;
    private mount?: object;
    private capturedFocus?: {
        readonly node: Element;
        readonly mount: object;
        readonly role: EditorRole;
    };
    private surfaceIds = new Set<EditorSurfaceIdentity>();
    constructor() {
        this.owner.onDestroy(() => this.gate.destroy());
        effect(() => {
            const target = this.target(),
                frameTarget = this.frameTarget();
            if (!target || !frameTarget) return;
            const projection = this.projection();
            const frame = this.fieldFrameOwned()
                ? undefined
                : this.resolver.resolvePresentationSlot(
                      'fieldFrame',
                      projection.context.key,
                      this.presentationId(),
                      this.localFrames,
                  );
            const updateFrame = () => {
                if (frame) this.frame ??= new RetainedPresentationFrame();
                if (this.component)
                    this.frame?.update(
                        frame,
                        this.component.location.nativeElement as HTMLElement,
                        target,
                        frameTarget,
                        this.injector,
                    );
            };
            const root = this.root.nativeElement,
                document = root.ownerDocument;
            const retained =
                document.activeElement === document.body ? retainedFocusWithin(root) : undefined;
            const captured = this.capturedFocus;
            const retainedRole =
                captured && retained === captured.node && captured.mount === this.mount
                    ? captured.role
                    : undefined;
            const inside = root.contains(document.activeElement) || !!retained;
            const role = inside
                ? (this.component?.instance.activeRole?.() ??
                  retainedRole ??
                  (retained?.dataset['aurEditorRole'] as EditorRole | undefined) ??
                  'value')
                : undefined;
            const mount = projection.identity.mount,
                retiringContext = projection.context;
            const changed =
                projection.context.surfaces.some((s) => !this.surfaceIds.has(s.identity)) ||
                projection.context.surfaces.length !== this.surfaceIds.size;
            this.surfaceIds = new Set(projection.context.surfaces.map((s) => s.identity));
            if (this.mount === mount) {
                updateFrame();
                if (role && changed) this.restoreFocus(role, mount);
                return;
            }
            this.mount = mount;
            this.capturedFocus = undefined;
            this.frame?.release(target, frameTarget);
            target.clear();
            this.component = target.createComponent(projection.component, {
                bindings: [
                    inputBinding('context', () =>
                        this.projection().identity.mount === mount
                            ? this.projection().context
                            : retiringContext,
                    ),
                ],
            });
            updateFrame();
            if (role) this.restoreFocus(role, mount);
        });
    }
    // A projecting parent can detach a still-owned editor before its replacement
    // effect runs. Capture the presentation's role while its native node is active;
    // external implementations need not expose the neutral editor's DOM markers.
    protected rememberFocus(event: FocusEvent): void {
        const root = this.root.nativeElement;
        const node = root.ownerDocument.activeElement;
        if (!node || event.target !== node || !root.contains(node)) return;
        const role = this.component?.instance.activeRole?.();
        this.capturedFocus = role && this.mount ? { node, mount: this.mount, role } : undefined;
    }
    private restoreFocus(role: EditorRole, mount: object): void {
        afterNextRender(
            () => {
                const root = this.root.nativeElement;
                if (
                    !this.owner.destroyed &&
                    this.mount === mount &&
                    root.isConnected &&
                    root.ownerDocument.activeElement === root.ownerDocument.body
                )
                    this.focus(role) ||
                        this.focus('value') ||
                        this.focus('draft') ||
                        this.focus('assistant');
            },
            { injector: this.injector },
        );
    }
    focus(role: EditorRole = 'value'): boolean {
        return !this.owner.destroyed && this.component?.instance.focus(role) === true;
    }
    reconcile(surface: EditorSurfaceIdentity): void {
        const mount = this.mount;
        afterNextRender(
            () => {
                if (
                    !this.owner.destroyed &&
                    this.mount === mount &&
                    this.projection().context.surfaces.some((item) => item.identity === surface)
                )
                    this.component?.instance.reconcile(surface);
            },
            { injector: this.injector },
        );
    }
}
