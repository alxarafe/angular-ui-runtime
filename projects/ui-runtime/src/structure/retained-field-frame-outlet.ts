/** SPDX-License-Identifier: Apache-2.0 */
import { Directive, Injector, ViewContainerRef, effect, inject, input } from '@angular/core';
import { ThemeResolver } from '../theme/theme-runtime.js';
import { injectPresentationFamilyOverrides } from '../theme/presentation-family.js';
import { RetainedPresentationFrame } from './retained-presentation-frame.js';

/** Internal anchor for an already owned static editor root. Never owns the editor itself. */
@Directive({ selector: '[aurRetainedFieldFrame]' })
export class RetainedFieldFrameOutlet {
    readonly request = input.required<{
        readonly node: HTMLElement | undefined;
        readonly type: string;
        readonly id: string;
        readonly owned: boolean;
    }>({ alias: 'aurRetainedFieldFrame' });
    private readonly target = inject(ViewContainerRef);
    private readonly injector = inject(Injector);
    private readonly resolver = inject(ThemeResolver);
    private readonly local = injectPresentationFamilyOverrides();
    private frame?: RetainedPresentationFrame;
    constructor() {
        effect(() => {
            const { node, type, id, owned } = this.request();
            if (!node) return;
            const component = owned
                ? undefined
                : this.resolver.resolvePresentationSlot('fieldFrame', type, id, this.local);
            if (component) this.frame ??= new RetainedPresentationFrame();
            // The static root precedes this anchor; it is not one of its owned views.
            this.frame?.update(component, node, this.target, this.target, this.injector);
        });
    }
}
