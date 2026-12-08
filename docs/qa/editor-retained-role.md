# External editor retained focus (CONFORMANCE-001G3B3B)

Showcase exposed a regression when replacing both a projecting form frame and
an independent value editor while its correction draft was focused. A parent
can detach the retained subtree before the editor outlet effect runs. The
presentation's `activeRole()` then correctly reports no active control, while
the previous fallback only recognizes the neutral editor's private DOM marker.
A real external editor must not need to reproduce that markup.

The outlet now captures the presentation's logical role on actual `focusin`.
The retained fallback uses that role only for the exact pending native node and
same retiring mount. It never uses an unrelated historical focus target. The
existing compatibility fallback remains for older presentations without role
capture. No public API, observation, editor lifecycle, package or theme contract
changes are needed. Restoration still requires unclaimed document focus and
successful role focus on the new presentation.

The installed-APF whole-theme fixture exercises simultaneous form and editor
replacement in both directions for an optional-control draft, native DATE
assistant and page-navigation button using independent markup. It verifies
state/event continuity, actual focus, real presentation replacement and no
focus stealing from a toolbar control. Both provider paths are covered.
Showcase's original failing desktop/mobile tests remain the consumer acceptance
criterion; do not relax their focus assertions.

## Isolated Default replacement probe

The role probe uses `editor-retained-role=1` to mount the controlled editor
fixture and its projecting form only. The ordinary whole-theme and partial
fallback probes remain unchanged. The full composition includes scalar rating
cells requiring a registered optional renderer; the packaged Default alone
does not supply those application-specific controls. Their unrelated resolver
errors can interrupt a render and invalidate a focus-only experiment. The
lossless optional-control field in the role probe still exercises the exact
fallback, and every focus, document, event and console assertion is retained.

The diagnostic run restored all three roles with experimental microtasks but
also exposed those resolver errors. Restore the original render scheduling
for the isolated probe before deciding whether any scheduling change is
necessary. No exception is suppressed.
