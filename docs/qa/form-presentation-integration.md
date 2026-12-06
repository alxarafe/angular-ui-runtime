# Form presentation integration (AUR-THEME-FORM-001E)

The runtime retains the form's native submission boundary and all field, grid and
application-slot views. The independent presentations own only their respective
visual surfaces. A new reveal request supersedes a pending reveal in the same
form, including an unrecognized request. The completion callback still reports
actual focus exactly once. Revalidate effective field and collection identity
before deferred focus; foreign form nodes cannot capture header fallback focus.

The `form-reveal` unit suite checks independent request lifetime, typed collection
prefixes and header ownership. The installed-APF `form-integration` browser suite
checks competing reveal requests, a foreign tablist within an application slot,
keyed detail reveal and retained slot identity across frame replacement. The
existing slot ordering assertion still checks the exact field, collection and slot
sequence, through the new projecting group structure rather than direct children
of a neutral fieldset. This does not certify arbitrary nested native HTML forms.

Execute the browser scenarios as part of FORM-001F complete acceptance. This
increment does not claim successful Chromium execution or external-theme conformance
until the corresponding evidence exists.
