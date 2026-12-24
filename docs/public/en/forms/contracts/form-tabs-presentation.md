# Retained form tab presentation (AUR-THEME-FORM-001C)

`ThemeComponents.formTabs` is an optional standalone compiled presentation resolved
through the active theme, Default and the neutral `AurFormTabsPresentation`.
It must declare a `context` input, exactly one unconditional catch-all projection,
and implement `focus(id)` and `activeTab()` for its own tab controls only.

The immutable context contains the form-scoped presentation identity, translated
navigation label, ordered effective tabs (logical ID, label and runtime-provided
control/panel DOM IDs), selected tab ID and `request(id)`. The presentation uses
these IDs to establish accessible tablist/tab/tabpanel relationships. It owns
its tab control markup, orientation, positioning and keyboard handling. It must
provide roving tabindex, arrow navigation appropriate to orientation, Home/End,
and native keyboard activation. The neutral presentation uses horizontal wrapping
navigation and view-local control queries, never descendant role searches.

The runtime retains the set of panels as a single projected content container,
including each panel's visibility, ID and accessible label association. Themes
must project the entire set exactly once, not conditionally recreate, duplicate,
move individual panels outside their owner or change visibility independently.
Theme replacement alone does not recreate fields, collections, slots or nested
forms. `FormViewState`, `selectTab`, `viewStateChange` and reveal semantics remain
unchanged. Controlled state still requires the application's echo. A request
returns admission, not a guarantee of echoed state or focus. Unknown, removed,
retired and destroyed operations are rejected against the current composition;
observed removal/reinsertion retires previous requests. Selection, label and
ordering changes preserve the current presentation identity.

The outlet retains panel nodes and restores logical tab focus after presentation
replacement when focus is otherwise unclaimed. Focus and active-tab lookup must
be scoped to the presentation's own controls, including when projected content
contains nested forms. An omitted or malformed external implementation is handled
by the existing fallback or registry rejection rules, respectively. Full installed
APF and combined focus/retention evidence remains pending FORM-001F.
