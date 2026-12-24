# CaptureStatistics

A host-fed descriptive view of up to 20 explicitly selected saved captures. Supply
`observations` with authorized IDs, state, source, measurements, definition revisions
and known recorded conditions. Missing conditions and unlike native populations
are excluded. The component selects a real median-nearest capture using deterministic
timestamp/ID ties, shows type-7 quartiles, count and original links, and never fetches
capture artifacts or schedules work.

Provide `onstepchange` to select an explicitly measured view/step and `onexport`
to reauthorize every cohort member before returning a fresh JSON snapshot. Pending
exports are cancelled and blob URLs revoked on identity/primary replacement and
unmount. Without an export callback, the host-fed snapshot is exported locally;
this is appropriate for the synthetic gallery, not a private-product access check.
The host owns workspace, review, lifecycle and original report/artifact permissions.
