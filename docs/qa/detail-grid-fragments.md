# Detail grid retained fragments — GRID-001F1

This internal extraction keeps the current semantic native table, field outlet,
regional display, row feedback, row actions and collection actions. DetailGrid
owns the declared cell and row templates. A private collection-local owner
mounts their embedded views into element-free insertion anchors. Fragment
identity includes the collection id and typed path, row key and (for cells)
column id and property. Updating the context of a live fragment does not
replace its view. Removing an anchor retires its fragment; a subsequently
reintroduced identity creates a new view. The existing public events, editor
contracts and revealPath behavior are unchanged.

The owner has explicit park/transfer/discard operations for the next structural
presentation step. A transfer uses the ViewRef returned by detach, not an
assumption that it is the same wrapper. Retiring anchors cannot destroy a
parked or transferred view, and unclaimed views are destroyed. The neutral
table does not initiate a structural transfer in F1. No public presentation
contract or alternate body is introduced here. Unit tests exercise ownership
and transfer with a container model; the installed-APF browser tests exercise
actual FormFieldOutlet instances, row actions, stable keys, exact values and
focus through ordinary table updates. The original feasibility probe remains
separate. Real transfers between alternative detail bodies, their slot
coverage, focus/caret restoration, and reveal across layouts must be validated
in the following steps. No full architectural or accessibility acceptance is
claimed by this extraction alone.
