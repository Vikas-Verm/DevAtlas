# Commercial distribution strategy

Status: proposed; no packaging or distribution artifact exists.

Target sequence: macOS ARM64 first, then macOS Intel, Windows and Linux. Electron packaging must address signing, notarization, update channels, native modules, offline installation and platform-specific credential stores. Neo4j, Qdrant, models and other heavy services should remain optional profiles rather than silently bundled.

Commercial review must cover Electron/Chromium notices, JavaScript/Python dependency licenses, Neo4j/Qdrant terms, Docker Desktop terms, model licenses and any bundled assets. Certificates, hosting, cloud services and subscriptions are not assumed free. Offline installation and no-LLM operation remain supported goals. This strategy is not a production-readiness claim.
