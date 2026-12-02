# ADR-0042: Official branding and Phase 0 exit evidence

Status: Accepted for Task #006 implementation; owner/architect closure review pending.

## Decision

Use the owner-provided local DevAtlas AI PNG as the canonical brand asset under `apps/desktop/assets/branding/`. Serve it locally through the renderer build and use guarded local paths for Electron development Dock and BrowserWindow branding. Keep installer packaging, signing, notarization, Windows ICO conversion and simplified small-icon artwork deferred.

Phase 0 closure is an evidence review, not a declaration that planned product features are implemented. The exit assessment must preserve honest PASS/PARTIAL/DEFERRED/NOT VERIFIED statuses and record security limitations.

## Consequences

The asset is testable and included in the desktop build without weakening Electron security or adding a product module. The detailed icon may be visually limited at favicon size. Future Phase 1 work remains separately approved and is not implemented by Task #006.
