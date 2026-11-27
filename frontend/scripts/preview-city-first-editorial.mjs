#!/usr/bin/env node
/** Compatibility command for existing city-first workflows.
 * Use the canonical V1 city roster and source-backed city research staging.
 * Prevents the legacy source-level preview from marking postal-only and
 * other non-V1 city records as publication candidates.
 * --apply still writes PENDING_RENDER_QA, never QUALITY_CANDIDATE.
 */
import './build-city-first-publication-candidates.mjs';
