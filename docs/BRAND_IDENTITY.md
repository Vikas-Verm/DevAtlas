# DevAtlas AI brand identity

## Approved source

The owner selected the original amber-gold geometric DA monogram with compass, atlas/globe and code-inspired details on a dark background. The canonical supplied file is `apps/desktop/assets/branding/devatlas-logo.png`, retained at its original 1254×1254 square dimensions. Asset provenance is the owner-provided local PNG at task intake; no web asset or generated replacement was used.

## Usage

The product display name is `DevAtlas AI` and the approved tagline is “Don't just read your code. See it execute.” The renderer uses the local PNG in the sidebar header, collapsed sidebar, welcome workspace, application title treatment and development favicon. Electron sets the development Dock icon on macOS where `app.dock` is available and configures the BrowserWindow icon from a local path. This does not claim packaged installer branding, signing or notarization.

The expanded sidebar uses a 32px icon, the collapsed sidebar keeps the icon visible at 32px, and the welcome workspace uses an 88px icon. The 16px derivative exists for platform icon work, but the detailed artwork loses fine detail at favicon size; a simplified owner-approved variant may be needed later.

## Asset inventory

- `devatlas-logo.png` — canonical 1254×1254 owner PNG.
- `icons/icon-16.png`, `icon-32.png`, `icon-64.png`, `icon-128.png`, `icon-256.png`, `icon-512.png`, `icon-1024.png` — `sips` downscales.
- `icons/icon.icns` — not generated; the available `iconutil` rejected the RGB iconset, so macOS packaged icon conversion remains deferred.
- Windows ICO — deferred until packaging is authorized; no heavyweight converter was installed.

## Visual system

Branding sits within the Obsidian Amber system: background `#101010`, sidebar `#151515`, primary amber `#F5A524`, hover amber `#FFB547`, selected navigation `#292419`, primary button text `#101010`, interface typography IBM Plex Sans and code typography JetBrains Mono. The logo is not used to introduce gradients or fabricated product metrics.

No trademark registration or clearance is asserted. Future packaging must separately address platform icon formats, installer metadata, signing and notarization.
