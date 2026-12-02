# DevAtlas AI branding assets

`devatlas-logo.png` is the owner-provided original 1254×1254 PNG. It is retained unchanged as the canonical application artwork. The downscaled PNGs under `icons/` are generated with macOS `sips` and preserve the square aspect ratio; `icon.icns` generation was attempted with the available `iconutil` but the supplied RGB PNG iconset was rejected by the installed tool, so packaged macOS icon conversion remains a future packaging step.

The renderer consumes `/branding/devatlas-logo.png` from Vite’s local public asset directory. Electron uses the source asset for the development Dock icon and BrowserWindow icon, and the built renderer copy for production-style local builds. No external URL or runtime download is used.

At 16px the detailed compass/globe/DA artwork is intentionally retained but fine detail is limited. A simplified owner-approved small-icon variant may be added later if favicon readability requires it. Windows ICO generation is deferred until packaging is in scope.
