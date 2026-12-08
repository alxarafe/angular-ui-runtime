# External component conformance (AUR-THEME-CONFORMANCE-001D)

## D1: presence and typed menus

The installed-APF `component-conformance` scenario extends the independent B/C
artifact/editor theme with the existing consumer-authored presence, menu and
menu-overflow implementations. It does not import Default presentation classes
or mount the neutral presentations as its replacement. The base theme without
those three entries is the independent fallback comparison. The QA fixture
owns only its document value, menu definitions, link policy and event logs.

`component-conformance.spec.mjs` exercises both public provider paths in desktop
and mobile Chromium. It checks all three ports mounted together, named-region
placement and overflow, exact document edits and presence operations, disabled
entries, native link cancellation, Escape/focus, logical menu focus across
replacement, editor identity and rejection of captured menu/overflow requests
after retirement and reactivation. Existing dedicated presence and menu suites
remain required; this integration does not replace their exhaustive assertions.

No new runtime port, action registry, production theme or visual baseline is
introduced. D2/D3 and the later whole-theme scenario remain separate. This
record defines the candidate checks, not a claim that they have already passed.
