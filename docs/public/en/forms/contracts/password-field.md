# Ephemeral password entry

`PasswordField` (`aur-password-field`) is a standalone native password control for
application-authored pages. Import it from `@alxarafe/aur` (or the underlying public
`@alxarafe/ui-runtime` entry point). It uses the semantic theme artifact `field.PASSWORD`, but is deliberately not an
ordinary `FieldArtifact`, editor key, optional control, document value or URP transport profile.

## Ownership and use

The application owns the form, authentication, validation, submission, request
transport, translated labels, feedback and navigation. The control owns native
masked entry, accessible association, focus and explicit local consumption. It
has no value input, value signal exposed to consumers, change output, value-bearing renderer
context, typed path or document binding.

```html
<form (submit)="authenticate($event, password)">
    <aur-password-field
        #password
        inputId="login-password"
        [label]="passwordLabel()"
        [required]="true"
        [disabled]="pending()"
    />
    <button type="submit">Sign in</button>
</form>
```

The application's submit handler must prevent default submission, check its own
submission policy, call `password.takeValue()` **before** disabling the control,
and pass the returned string directly to the intended authentication operation.
Do not store it in shared application state, document sessions, drafts, analytics,
URLs or logs. If consumption returns `undefined`, do not submit a credential.
A failed operation may require re-entry. No authentication service is supplied.

| Public member | Contract |
| --- | --- |
| `inputId`, `label` | Required unique native input ID and accessible visible label, owned by the application. |
| `autocomplete` | `current-password` (default) or `new-password`; browser behavior is not guaranteed. |
| `disabled`, `required` | Native access and required-validation flags; default false. |
| `invalid`, `describedBy` | Consumer-owned accessible error state and space-separated description IDs. |
| `takeValue()` | Read the exact native value and clear synchronously; return `undefined` when unavailable, destroyed or disabled, otherwise a string (possibly empty). No trimming or normalization is performed by AUR. Native input semantics still apply. |
| `clear()` | Discard the current native value, including when disabled. |
| `focus()` | Focus an available enabled input; return whether focus was obtained. |

Native constraint validation applies to native form submission. An explicit
`takeValue()` is not a validation or authorization check. The control has no
native `name`, so it is intentionally excluded from native `FormData` and form
serialization. It can be reset by the native form and is cleared on destruction
on a best-effort basis; a newly mounted instance starts empty. The consumer must
clear on cancellation or when reusing the same mounted instance for another
identity; disabled alone is not a reset policy.

## Presentation boundary

The native input remains owned by the runtime. `ThemeArtifact.FieldPassword`
resolves through the normal active-theme → Default fallback. All four official
optional themes currently inherit Default's password presentation and specialize
its common field appearance through their own CSS. Alternative and High Contrast
remain CSS-only. Cyberpunk, Vintage and external themes may still supply a
structurally independent representation where an intentional specialization is
needed. A complete Default must supply this fifteenth artifact.

A presentation receives only `PasswordPresentationContext` via `context` and
must provide exactly one unconditional catch-all projection of the retained
native input, with an accessible label associated with `context().inputId`.
It must not add another credential surface, read the projected value, emit
credential events or alter native semantics. The presentation may freely change
its label placement, layout, framing and theme styling. Registry admission checks
the standalone component, context-only input, absence of outputs and projection
shape, not arbitrary template or script behavior. As with other themes, theme
code must be trusted. `FieldArtifact` and `EDITOR_KEYS` intentionally exclude
`field.PASSWORD`; ordinary form and grid descriptors reject it.

The runtime retains the same native input through presentation replacement and
uses the shared retained-focus policy. Its input has a low-priority, layered
fallback using the existing runtime visual styles. The official presentation
inherits the same field roles and unlayered theme rules as ordinary scalar input;
see [common presentation roles](../../themes/contracts/common-presentation-roles.md). Labels and
surrounding structure remain theme-owned. No password is passed in the
presentation context. Language and locale changes do not remount the input.

## Security limits and acceptance

Masking is not encryption or protection against scripts running on the page.
JavaScript strings and the browser's own buffers cannot be guaranteed to be
zeroized; clearing the input is not secure memory erasure. Browser extensions,
password managers, developer tools, automation, application instrumentation and
native DOM access can still access a password. Consumers must protect the origin,
transport and application boundary, and avoid collecting real credentials in
screenshots, traces, test fixtures or diagnostics. Password manager behavior is
not certified by this contract.

The installed-package acceptance probe uses synthetic credentials only. It checks
masking, native label and required semantics, explicit consumption and clearing,
blocked access, absent form serialization, remounting, and continuity through
all five official theme activations and language/locale updates. No production
authentication, URP secret protocol, exhaustive accessibility or security audit
is claimed.
