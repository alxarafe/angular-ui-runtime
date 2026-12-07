# Passive feedback messages presentation (AUR-THEME-FEEDBACK-001B)

## Contract and resolution

The optional `ThemeDefinition.components.feedbackMessages` entry selects a
passive, non-projecting standalone component implementing
`FeedbackMessagesPresentation`. The public input is the `context` signal.
The runtime resolver uses the active entry, then Default, then
`AurFeedbackMessagesPresentation`. The packaged Default registers and exports
that same neutral implementation as `DefaultFeedbackMessagesPresentation`.
Valid omission is silent. An explicitly supplied entry must be an enumerable own
data property, with a compiled standalone component, a public `context` signal
input, no projection slots and no outputs. These checks do not certify rendering
behavior or accessibility. Other component ports, base artifacts and editors
retain their resolution rules.

## Display projection

The context contains a scope and an ordered readonly array of messages.
Validation and application feedback use `field`, `row` or `collection`.
Operational feedback uses `list-selection`, `list-loading`, `control-fallback`
or `summary-status`. These scopes identify the existing message owner/purpose,
not severity or a new operation protocol. Each item has its complete display text and optional
existing semantic origin (`local`, `server`, `deferred` or `definition`). Origin
is not severity. No origin is inferred from legacy strings. The runtime prepares
and freezes the context and items, resolves semantic messages through the
existing i18n service, and preserves literal strings, order and duplicates.
A supplied semantic array takes precedence over legacy text, including when it
is empty. No paths, session state, validation policy or editing actions are
exposed by this port. Codes and descriptors remain in the original semantic
feedback; this display projection does not replace that contract.

The neutral representation renders separate paragraphs for field messages and
joins row/collection messages with a space in a single paragraph, preserving the
existing text composition. An external presentation may arrange them differently
but must display all supplied messages without modifying their meaning.

## Integration boundary

The functional host retains visibility decisions, message identifiers, accessible
references and announcement policy. A presentation must not create competing
live regions or duplicate host-owned IDs. It must not issue navigation or edit
requests, run validation, hide messages or interpret literal strings as markup.

Unit B defines registration, resolution, the neutral representation and the
internal immutable projection. Unit C connects `FormFieldOutlet` and
`ChoiceSelector`, including standalone selectors, detail cells and list query
fields. Each existing host retains its conditional feedback region, generated
ID and polite announcement policy; the internal outlet replaces only the
passive contents. An ordinary form selector renders feedback once in its
`ChoiceSelector`, not again in the outer field. The query-only scalar route
continues to own its own feedback region and accessible group description.
Message presence depends on the selected array's length, not translation or
rendered markup. Theme changes remount only the passive implementation when
its resolved type changes; context and language updates reuse the same type.
No presentation may insert focusable controls, new live regions or duplicate
IDs into this passive boundary. The field/selector hosts retain editing,
permissions, validation and reveal. Unit D connects collection and row aggregates
in `DetailGrid`. The host preserves its existing joined-text visibility rule
(including explicitly empty semantic arrays and empty display text), the
collection description ID and the keyed row description ID. These aggregates
remain descriptions, not new live regions. The collection outlet stays outside
the replaceable body; the row outlet stays inside the retained row fragment.
The runtime provides separate localized items without joining them for the
theme; neutral rendering still joins them. Body placement, actions, typed-path
reveal and cell editing are unchanged. Replacing a passive component does not
replace the accessible anchor, editor or row fragment. Retiring a row retires
its feedback anchor with it. The interactive summary has its own independent
`feedbackSummary` port (units E/F).

## Residual operational feedback (unit G)

The existing passive port also presents the selection count and loading notice
in `ListGrid`, the lossless fallback notice in `DocumentControl`, and the
navigation result in `FeedbackSummary`. The runtime supplies complete localized
text, without an invented validation origin, using an immutable single-item
projection (empty array for empty text). The neutral presentation uses a single
paragraph for each operational scope, including an empty paragraph for an empty
status. The functional host retains each `role=status` region, the original
visibility condition, ordering and announcement policy. The summary retains its
always-mounted, atomic status outside the interactive summary presentation.
The private outlet also supports the neutral fallback without a theme registry,
which preserves standalone `FeedbackSummary` usage. No additional live region,
notification service, operation intent, or validation state is introduced.

Other operational displays already have structural owners: selector page label,
loading and error (including its description ID) belong to the `choice-selector`
editor presentation; presence/draft state and actions belong to `presence` and
editor ports; page summaries to `listPagination`; empty list/detail bodies to
`listGridBody`/`detailGridBody`; summary empty groups and busy actions to
`feedbackSummary`. They are not duplicated by this passive port. Field help is
application-supplied descriptive metadata, not operational or validation
feedback. Application save status, notifications and dialogs are not added to
this library contract. The installed-APF probes are not final external
conformance or visual acceptance.
