# Phase 1 internal-link release

Locked baseline: 55,920 canonical pages; 41,730 ZIP lookup records retained. No inventory expansion or production changes in this commit.

- 80 state-city links restored.
- 557 geographic directory routes mapped to verified existing city destinations; corresponding research and ZIP navigation aligned without changing shopping queries.
- 198 remaining noncanonical directory destinations have valid source records; this is not proof of live HTTP status.
- 80 local shopping guides linked, 45 meeting stronger comparison requirements; 35 use evidence-matched navigation and copy.
- 255 opaque GIS identifier records retained as a known exception, not presented as named neighborhoods. Do not fabricate names or add meaningless links. Future index consolidation or official naming requires separate review; no publication removal in this phase.
- Final offline release gate requires exact inventory count, successful canonical HTML rendering, no missing state-city links, no unexpected orphan/unreachable routes, and maximum reachable depth of three. Exception report records exact routes and source identities. Targeted regression contracts run alongside the final graph. No Netlify deployment is initiated by this workflow.
