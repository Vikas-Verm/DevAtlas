# Obsidian Amber design system

Status: finalized default visual direction for V1.1. This is a specification only; no desktop UI is implemented in Phase 0.1.

## Tokens

| Token | Value |
|---|---|
| Primary background | `#101010` |
| Sidebar | `#151515` |
| Card and panel | `#1B1B1B` |
| Elevated surface | `#242424` |
| Hover | `#292929` |
| Border | `#303030` |
| Brand and primary action | `#F5A524` |
| Primary hover | `#FFB547` |
| Primary button text | `#101010` |
| Primary text | `#EDEDED` |
| Secondary text | `#969696` |
| Selected navigation | `#292419` |
| Success and added | `#22C55E` |
| Warning and modified | `#FACC15` |
| Error and removed | `#F87171` |
| Information | `#60A5FA` |

Typography: IBM Plex Sans for interface text and JetBrains Mono for code, logs and evidence identifiers. Corner radius is 4–6px. Color must be paired with text, iconography or shape; contrast and keyboard focus require later UI tests.

The product shell is a dark industrial engineering workstation: global toolbar, project selector, universal search, notifications, collapsible sidebar, tabbed workspace, right evidence/source/variable inspector, bottom terminal/log/test panel, status bar and Cmd/Ctrl+K command palette. Sidebar groups are Workspace, Intelligence, Developer Tools, Planning & Verification, Knowledge, AI Engineering and Administration.

Every screen specifies loading, empty, error, stale, permission-denied and unsupported states. Metrics are evidence-backed only; no synthetic dashboard counts. The `devatlas.` wordmark and geometric triangular graph icon remain proposed brand concepts, not finalized logo assets.
