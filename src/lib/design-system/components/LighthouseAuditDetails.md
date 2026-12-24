# LighthouseAuditDetails

Supply bounded private `data` validated with `readLighthouseAuditDetails` and host
load state/callback. The component never scans a page, reads a result library or
fetches evidence. Captured title, description and node excerpts are text; no raw
report markup or captured links are executed. Category and explicit status filters,
supplied impact, retained counts, static WCAG mappings and manual prompts preserve
missing/truncated evidence. Prompts are not completed accessibility checks.

The host must authorize each read, verify capture integrity, bound raw/evidence
bytes, and cancel/clear private state when view or access changes. Public views
must not supply node data. Use this beside the separate audit's score/scope header;
these desktop URL audits do not reproduce the native browser or scripted state.
