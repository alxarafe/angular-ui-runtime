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

The context contains the scope (`field`, `row` or `collection`) and an ordered
readonly array of messages. Each item has its complete display text and optional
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
internal immutable projection. No existing host selects the port yet. Units C
and D will connect field/selector and row/collection feedback and verify the
stable accessible boundary and retained views. Interactive summary feedback and
operational states are separate later units. This document does not claim host
integration, external conformance or final visual acceptance.
