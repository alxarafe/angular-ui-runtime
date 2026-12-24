# Passive form text presentation (AUR-THEME-CONFORMANCE-001G2)

`ThemeComponents.formText` is an optional presentation port for the five
remaining text leaves of form composition. The public `FormTextPresentation`
contract accepts a required signal input `context: FormTextPresentationContext`.
The context is a frozen snapshot with `scope` and `text` only.

| Scope | Text source |
| --- | --- |
| `field-help` | Application-owned literal `FieldRendererContext.help` |
| `empty-form` | `aur.form.empty` |
| `empty-tab` | `aur.form.emptyTab` |
| `empty-section` | `aur.form.emptySection` |
| `empty-group` | `aur.form.emptyGroup` |

The runtime decides whether the leaf exists, maintains form/section/tab
visibility and resolves the four empty-state translations reactively. Help
remains literal, including when its content resembles a message identifier.
Changing a text or language updates the context without replacing the
presentation component. Theme resolution follows active, registered Default,
then neutral `AurFormTextPresentation` when the Default registration omits it.
The packaged Default explicitly registers the neutral paragraph presentation.

The internal outlet owns the existing `field-id + '-help'` identifier. A theme
must not duplicate this identifier, hide the supplied text from assistive
technology, introduce focusable controls, reinterpret help as feedback, or
modify document state. It may change the markup and style of the supplied text.
It must use a compiled standalone component with a signal input named `context`,
no projection and no outputs. Invalid supplied registrations are rejected;
valid omission is silent. The outlet is not a public application component.

```ts
@Component({
    selector: 'customer-form-text',
    template: '<div class="note">{{ context().text }}</div>',
})
export class CustomerFormText implements FormTextPresentation {
    readonly context = input.required<FormTextPresentationContext>();
}
```

Register `components: { formText: CustomerFormText }` on a theme using the
existing provider. All other presentation resolutions remain independent.
No new token, message ID, field metadata or document behavior is introduced.
The help anchor now belongs to the stable outlet, not the paragraph. Private
selectors requiring a paragraph with that ID are not a supported contract.
