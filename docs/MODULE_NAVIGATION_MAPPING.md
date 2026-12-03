# Module navigation mapping

`docs/modules.json` remains authoritative for the 45 stable module IDs, exact titles, phases and feature lists. It does not define navigation groups, descriptions or implementation-state metadata.

Task #011 records this explicit presentation mapping; it does not change product scope:

| Group                   | Module IDs                             |
| ----------------------- | -------------------------------------- |
| Workspace               | 01, 06, 31                             |
| Intelligence            | 02, 03, 04, 05, 08, 18, 26, 34         |
| Developer Tools         | 07, 09, 10, 11, 12, 13, 14, 15, 16, 37 |
| Planning & Verification | 17, 19, 20, 21, 22, 23, 24, 27, 29     |
| Knowledge               | 28, 30, 32, 33                         |
| AI Engineering          | 25, 39, 40, 41, 42, 43, 44             |
| Administration          | 35, 36, 38, 45                         |

Module `01` is `PARTIAL` because the repository has evidence-backed workspace connectivity and read-only grants. All other modules remain `PLANNED`; navigation exposes catalogue metadata only and does not imply operational functionality. The generator and coverage tests fail if catalogue count, IDs, titles or group coverage drift.
