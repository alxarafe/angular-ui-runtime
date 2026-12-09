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
    template: '<ng-container #target />',
    styles: [':host{display:contents}'],
    host: { '(focusin)': 'rememberFocus($event)' },
})
export class AurEditorPresentationOutlet {
    readonly context = input.required<EditorPresentationContext>();
    private readonly resolver = inject(ThemeResolver);
    private readonly owner = inject(DestroyRef);
    private readonly root = inject<ElementRef<HTMLElement>>(ElementRef);
    private readonly injector = inject(Injector);
    private readonly target = viewChild('target', { read: ViewContainerRef });
    private readonly gate = new EditorPresentationGate(
        (identity) => this.reconcile(identity),
        () => {
            this.projection();
        },
    );
    private readonly projection = computed(() => {
        const source = this.context(),
            resolution = this.resolver.resolveEditor(source.key);
        return { resolution, ...this.gate.update(source, resolution.component) };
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
            const target = this.target();
            if (!target) return;
            const projection = this.projection();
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
                if (role && changed) this.restoreFocus(role, mount);
                return;
            }
            this.mount = mount;
            this.capturedFocus = undefined;
            target.clear();
            this.component = target.createComponent(projection.resolution.component, {
                bindings: [
                    inputBinding('context', () =>
                        this.projection().identity.mount === mount
                            ? this.projection().context
                            : retiringContext,
                    ),
                ],
            });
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
