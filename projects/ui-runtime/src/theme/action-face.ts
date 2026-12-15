/** SPDX-License-Identifier: Apache-2.0 */
import {
    Directive,
    TemplateRef,
    ViewContainerRef,
    computed,
    effect,
    inject,
    input,
    untracked,
    type Type,
} from '@angular/core';
import { injectPresentationFamilyOverrides } from './presentation-family.js';
import { ThemeResolver } from './theme-runtime.js';

/** An action kind, its owning presentation identity and its member identity. */
export type ActionFaceIdentity = readonly [type: string, owner: string | undefined, member: string];

/** Collision-free key for an explicitly identified action in its owning scope. */
export function actionFaceId(type: string, owner: string, member: string): string {
    return JSON.stringify([type, owner, member]);
}

/** One passive projecting region; absent identity means common/type resolution only. */
export type PassiveFaceIdentity = readonly [
    slots: string | readonly string[],
    type: string,
    id?: string,
];

// Both public directives use the same resolver and mount. Neither owns a native
// control, a live region, or a request. Only passive content may be recreated.
function mountPassiveFace(identity: () => PassiveFaceIdentity): void {
    const template = inject(TemplateRef<unknown>);
    const target = inject(ViewContainerRef);
    const resolver = inject(ThemeResolver, { optional: true });
    const local = injectPresentationFamilyOverrides();
    const selected = computed<Type<unknown> | undefined>(() => {
        const [slots, type, id] = identity();
        return resolver?.resolvePresentationSlot(slots, type, id, local);
    });
    effect(() => {
        const component = selected();
        untracked(() => {
            target.clear();
            const content = target.createEmbeddedView(template);
            if (component)
                target.createComponent(component, { projectableNodes: [content.rootNodes] });
        });
    });
}

/** Project passive text inside the owning semantic element, without replacing that element. */
@Directive({ selector: '[aurPassiveFace]', standalone: true })
export class AurPassiveFace {
    readonly identity = input.required<PassiveFaceIdentity>({ alias: 'aurPassiveFace' });
    constructor() {
        mountPassiveFace(() => this.identity());
    }
}

/** Project passive trigger content; the native trigger and all its semantics stay with its owner. */
@Directive({ selector: '[aurActionFace]', standalone: true })
export class AurActionFace {
    readonly identity = input.required<ActionFaceIdentity>({ alias: 'aurActionFace' });
    readonly navigation = input(false, { alias: 'aurActionFaceNavigation' });

    constructor() {
        mountPassiveFace(() => {
            const [type, owner, member] = this.identity();
            return [
                this.navigation() ? ['navigationFace', 'actionFace'] : 'actionFace',
                type,
                owner === undefined ? undefined : actionFaceId(type, owner, member),
            ];
        });
    }
}
