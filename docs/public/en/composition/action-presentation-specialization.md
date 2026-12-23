# Specializing action faces

An action face is the passive content of an existing native action button.
Use the same `presentationFamilies` configuration and optional local provider
as for field frames and surfaces. Omission retains the original native button
and its ordinary caption and icon, with no additional HTML element.

```ts
const theme: ThemeDefinition = {
    id: 'corporate',
    cssClass: 'theme-corporate',
    presentationFamilies: {
        actionFace: {
            common: CorporateActionFace,
            types: { detail: CompactActionFace },
            instances: {
                [actionFaceId('form', 'order-actions', 'save')]: SaveActionFace,
            },
        },
    },
};
```

A face is a standalone, input-free, output-free component with exactly one
unconditional `<ng-content />`. Its markup must be passive phrasing content
suitable inside a native button: no nested button, link, input, tabindex or
independent action. Preserve the projected accessible name and icon fallback.
Use the existing control tokens and action roles to change the outer button's
geometry, colors and states. The owner continues to supply the actual native
button, disabled/ARIA state, logical focus and the admitted request callback.
The caption/icon view may be recreated when its selected face changes; the
native trigger itself is retained. The family has no authority over business
admission, paging, row selection, presence semantics or feedback navigation.

## Identity

The common definition covers the neutral runtime action presentations without
listing individual buttons. The type keys are `form`, `detail`, `query`,
`pagination`, `row-select`, `feedback`, `section`, `presence` and `choice-page`.
The owner supplies its existing exact presentation ID and logical member ID.
`actionFaceId(type, owner, member)` encodes them without delimiter collisions.
An action group may have a generated ID; use its actual presentation identity,
not its caption or a guessed form ID. Row selection uses the row key. Query uses
`apply`, paging uses `previous` or `next`, and the section toggle uses `toggle`.
Feedback reveal IDs are snapshot-local and there is no stable owner ID in that
contract; a composite editor likewise has no guessed owner ID. They inherit
common/type definitions and local scopes instead of pretending their temporary
identities are globally addressable.

The local provider uses the same slot and identity rules:

```ts
providers: [
    providePresentationFamilies({
        actionFace: { common: LocalActionFace },
    }),
];
```

Manual or third-party presentations can opt into this family using the public
`AurActionFace` directive, imported once into the owning component:

```html
<button type="button" [disabled]="blocked()" (click)="request()">
    <ng-container *aurActionFace="['custom', 'my-actions', 'confirm']">
        Confirm
    </ng-container>
</button>
```

No new theme entry is needed for an additional action kind. Existing complete
custom action-group presenters continue to own their own native markup and may
use the same directive; AUR does not traverse and rewrite arbitrary foreign DOM.

## Boundary

This is an independent structural **face** region, not a replacement of the
whole native trigger or of a full typed action group. Existing typed component
ports continue to support those complete presentation replacements. Tabs,
menus, overflow and navigation retain their selection, focus and native link
contracts. The compatible caption region now inherits the action face through
the child slot described in [navigation faces](../navigation/navigation-presentation-specialization.md).
Existing official theme registrations and CSS are unchanged.
