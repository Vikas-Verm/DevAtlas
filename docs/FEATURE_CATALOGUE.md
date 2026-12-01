# Feature catalogue — stable baseline

Version 1.1 | Proposed, not implemented. IDs 1.01–44.24 preserve the V1.0 catalogue. Module 45 adds the 32 Jira entries. Each semicolon-separated item in a module is a distinct requirement, numbered from .01 in order. The build process must expand these into individually tracked acceptance tests. Related capabilities may share implementations; do not silently remove an ID. P0–P2 denote release priority, not exclusion. AI-only capabilities must be clearly unavailable or degraded in no-model mode.

## Module 01 — Project connectivity and workspace

Priority: P0 | Primary phase: 1

- **1.01** Connect local folder
- **1.02** Connect multiple folders
- **1.03** Connect frontend/backend repositories
- **1.04** Connect microservices/workflows
- **1.05** Connect schema files and authorized databases
- **1.06** Import ZIP/snapshot
- **1.07** Optional GitHub integration
- **1.08** Optional Bitbucket integration
- **1.09** Optional GitLab integration
- **1.10** Optional Azure DevOps integration
- **1.11** Detect technologies/frameworks
- **1.12** Manage multiple projects
- **1.13** Switch workspace
- **1.14** Watch local files
- **1.15** Incremental synchronization
- **1.16** Project settings
- **1.17** Read-only connections
- **1.18** Exclusion rules
- **1.19** Workspace backup/restore
- **1.20** Connection health

## Module 02 — Self-learning project intelligence

Priority: P0 | Primary phase: 2

- **2.01** Discover project structure
- **2.02** Detect languages
- **2.03** Detect frameworks
- **2.04** AST analysis
- **2.05** Semantic analysis
- **2.06** Discover functions/classes
- **2.07** Map imports/exports
- **2.08** Generate call graphs
- **2.09** Internal dependencies
- **2.10** External dependencies
- **2.11** Discover APIs
- **2.12** Discover middleware
- **2.13** Controllers/services
- **2.14** Frontend components
- **2.15** Database models
- **2.16** Database relationships
- **2.17** Authentication/authorization
- **2.18** Background jobs
- **2.19** Events/queues
- **2.20** External integrations
- **2.21** Configuration/environment
- **2.22** Business rule extraction
- **2.23** Runtime dependency learning
- **2.24** Cross-repository relationships
- **2.25** Incremental indexing
- **2.26** Automatic knowledge updates
- **2.27** Unsupported pattern detection
- **2.28** Analysis coverage report

## Module 03 — Digital twin and knowledge graph

Priority: P0 | Primary phase: 3

- **3.01** Neo4j graph
- **3.02** Automatic nodes/edges
- **3.03** File graph
- **3.04** Function graph
- **3.05** API graph
- **3.06** Database graph
- **3.07** Feature graph
- **3.08** Test graph
- **3.09** Commit graph
- **3.10** Requirement-to-code edges
- **3.11** Cross-project graph
- **3.12** Runtime evidence
- **3.13** File/line evidence
- **3.14** Versioned knowledge
- **3.15** Historical graph comparison
- **3.16** Incremental graph updates
- **3.17** Graph impact analysis
- **3.18** Graph traversal
- **3.19** Verified/inferred labels
- **3.20** Knowledge gaps

## Module 04 — Architecture visualization

Priority: P1 | Primary phase: 3

- **4.01** System architecture
- **4.02** Frontend architecture
- **4.03** Backend architecture
- **4.04** Microservices
- **4.05** ER diagrams
- **4.06** MongoDB relationships
- **4.07** API dependencies
- **4.08** Call graph
- **4.09** Module dependencies
- **4.10** Business process flows
- **4.11** Request sequence diagrams
- **4.12** Authentication flow
- **4.13** Permission flow
- **4.14** Event-driven diagrams
- **4.15** n8n workflows
- **4.16** Infrastructure/deployment
- **4.17** Data lineage
- **4.18** Clickable nodes
- **4.19** Source navigation
- **4.20** Graph filter/search
- **4.21** Before/after architecture
- **4.22** Architecture drift
- **4.23** Feature DNA
- **4.24** Diagram/report export

## Module 05 — Universal search and RAG

Priority: P0 | Primary phase: 10

- **5.01** Full-text search
- **5.02** Function/class search
- **5.03** File/symbol search
- **5.04** API search
- **5.05** Database field search
- **5.06** Feature search
- **5.07** Commit search
- **5.08** Historical bug search
- **5.09** Ticket search
- **5.10** Decision search
- **5.11** Semantic code search
- **5.12** Local embeddings
- **5.13** Vector similarity
- **5.14** Hybrid retrieval
- **5.15** Graph retrieval
- **5.16** GraphRAG
- **5.17** Metadata filtering
- **5.18** Cross-repository search
- **5.19** Project Q&A
- **5.20** Source citations
- **5.21** Ranking
- **5.22** Retrieval evaluation
- **5.23** Incremental embeddings
- **5.24** Custom vector database
- **5.25** Self-hosted vector database
- **5.26** Privacy-filtered context export

## Module 06 — Daily workspace

Priority: P0 | Primary phase: 4

- **6.01** Personal dashboard
- **6.02** Project overview
- **6.03** Current work status
- **6.04** Pending tasks
- **6.05** Daily change summary
- **6.06** Incoming branch alerts
- **6.07** Actionable issues
- **6.08** Pending tests
- **6.09** Recent API traces
- **6.10** Recent debug sessions
- **6.11** Project health
- **6.12** Resume session
- **6.13** Context recovery
- **6.14** Recent features
- **6.15** Work journal
- **6.16** Daily standup
- **6.17** Weekly report
- **6.18** Monthly report
- **6.19** Sprint summary
- **6.20** Local notifications

## Module 07 — Project command center

Priority: P1 | Primary phase: 7

- **7.01** Discover commands
- **7.02** Setup assistant
- **7.03** Environment doctor
- **7.04** Missing dependencies
- **7.05** Compatibility checks
- **7.06** Discover services
- **7.07** Manage frontend server
- **7.08** Manage backend server
- **7.09** Manage Docker services
- **7.10** Manage local database service
- **7.11** Port inspection
- **7.12** Port conflicts
- **7.13** Authorized startup
- **7.14** Shutdown
- **7.15** Saved commands
- **7.16** Terminal/output viewer
- **7.17** Command failure analysis
- **7.18** Environment variable inventory
- **7.19** Missing environment variables
- **7.20** IDE navigation
- **7.21** Environment health checks

## Module 08 — Live code guardian

Priority: P0 | Primary phase: 8

- **8.01** Saved-file detection
- **8.02** Added files
- **8.03** Modified files
- **8.04** Deleted files
- **8.05** Function changes
- **8.06** Dependency changes
- **8.07** Live impact map
- **8.08** API mismatch
- **8.09** Schema alerts
- **8.10** Missing validation candidates
- **8.11** Broken references
- **8.12** Removed business logic candidates
- **8.13** Authorization changes
- **8.14** Unrelated edits
- **8.15** Configuration analysis
- **8.16** Architecture violations
- **8.17** Regression risks
- **8.18** Affected tests
- **8.19** Documentation drift
- **8.20** Knowledge synchronization

## Module 09 — Live API execution visualizer

Priority: P0 | Primary phase: 5

- **9.01** Instrument local APIs
- **9.02** Incoming HTTP tracking
- **9.03** Request payload
- **9.04** Redacted headers
- **9.05** Middleware tracing
- **9.06** Controller tracing
- **9.07** Service tracing
- **9.08** Function tracing
- **9.09** Correlation IDs
- **9.10** Database tracing
- **9.11** Outbound API tracing
- **9.12** Async tracing
- **9.13** Background workflows
- **9.14** Response payload
- **9.15** Response status
- **9.16** Exception source location
- **9.17** Clickable execution diagram
- **9.18** Timeline
- **9.19** History
- **9.20** Success/failure comparison
- **9.21** Performance waterfall
- **9.22** Slow operations
- **9.23** Distributed tracing
- **9.24** Runtime relationship learning
- **9.25** Lightweight/deep modes
- **9.26** Trace filter/search
- **9.27** Evidence export

## Module 10 — Line-by-line visual debugger

Priority: P0 | Primary phase: 6

- **10.01** Attach debugger
- **10.02** Read-only source viewer
- **10.03** Breakpoints
- **10.04** Conditional breakpoints
- **10.05** Step into
- **10.06** Step over
- **10.07** Step out
- **10.08** Pause/resume
- **10.09** Executed line highlight
- **10.10** Failure line highlight
- **10.11** Variable scopes
- **10.12** Parameters
- **10.13** Return values
- **10.14** Call stack
- **10.15** Variable transformation history
- **10.16** Conditional branches
- **10.17** Loop inspection
- **10.18** Exceptions
- **10.19** Async execution
- **10.20** Selective snapshots
- **10.21** Historical snapshot navigation
- **10.22** Session comparison
- **10.23** Source maps
- **10.24** Session export
- **10.25** Sensitive variable masking

## Module 11 — Universal debugging studio

Priority: P0 | Primary phase: 6

- **11.01** Terminal errors
- **11.02** Browser console errors
- **11.03** API failures
- **11.04** Database errors
- **11.05** Stack mapping
- **11.06** Root cause graph
- **11.07** Structured logs
- **11.08** Cross-service correlation
- **11.09** Docker logs
- **11.10** Webhook failures
- **11.11** Background jobs
- **11.12** CI/CD logs
- **11.13** Race investigation
- **11.14** Transaction timeline
- **11.15** Duplicate queries
- **11.16** N+1 candidates
- **11.17** Performance bottlenecks
- **11.18** CPU/memory profiling
- **11.19** Historical error matching
- **11.20** Regression commit investigation
- **11.21** Reproduction scenarios
- **11.22** Confirmed/suspected causes
- **11.23** Fix recommendations without modification
- **11.24** Reproducible bug report

## Module 12 — Smart browser companion

Priority: P1 | Primary phase: 7

- **12.01** Localhost integration
- **12.02** Browser extension
- **12.03** UI inspection
- **12.04** UI-to-source mapping
- **12.05** Component hierarchy
- **12.06** Props
- **12.07** State
- **12.08** Event handlers
- **12.09** Network requests
- **12.10** Frontend-to-backend mapping
- **12.11** Frontend-to-DB journey
- **12.12** Screenshots
- **12.13** Console
- **12.14** Frontend performance
- **12.15** UI errors
- **12.16** Interaction recording
- **12.17** Responsive preview
- **12.18** Accessibility
- **12.19** Behavior comparison
- **12.20** Browser test recording

## Module 13 — Local Git intelligence

Priority: P0 | Primary phase: 4

- **13.01** Detect repository
- **13.02** Use existing authorized authentication
- **13.03** Authorized fetch
- **13.04** Detect manual fetch/pull
- **13.05** Discover remote refs
- **13.06** Dev monitoring
- **13.07** Stage monitoring
- **13.08** Master/main monitoring
- **13.09** Custom branches
- **13.10** Daily observed changes
- **13.11** Since last sync
- **13.12** Previous SHA snapshots
- **13.13** Commit graph
- **13.14** Contributor history
- **13.15** File diff
- **13.16** Semantic function diff
- **13.17** API diff
- **13.18** Database diff
- **13.19** Dependency diff
- **13.20** Ahead/behind
- **13.21** Divergence
- **13.22** Cherry-pick tracking
- **13.23** Equivalent patches
- **13.24** Merge simulation
- **13.25** Semantic conflict candidates
- **13.26** Stale branches
- **13.27** Uncommitted changes
- **13.28** Accidental edits
- **13.29** Commit summary
- **13.30** PR description
- **13.31** Pre-commit analysis
- **13.32** My work impact alerts
- **13.33** Multi-repo comparison
- **13.34** Daily digest
- **13.35** Isolated worktrees

## Module 14 — Release branch intelligence

Priority: P0 | Primary phase: 4

- **14.01** Dev-to-stage tracking
- **14.02** Stage-to-master tracking
- **14.03** Feature release tracking
- **14.04** Missing release changes
- **14.05** Unexpected changes
- **14.06** Cross-repo compatibility
- **14.07** Frontend/backend coordination
- **14.08** Ticket-to-commit mapping
- **14.09** Release gap analysis
- **14.10** Deployment dependencies
- **14.11** Concurrent ticket radar
- **14.12** Shared module alerts
- **14.13** Readiness report
- **14.14** Technical release notes
- **14.15** Business release notes
- **14.16** Release history

## Module 15 — API workbench

Priority: P0 | Primary phase: 7

- **15.01** API catalogue
- **15.02** Methods/paths
- **15.03** Execute requests
- **15.04** Query params
- **15.05** Request body
- **15.06** Headers
- **15.07** Local auth configuration
- **15.08** Saved collections
- **15.09** Environment variables
- **15.10** History
- **15.11** cURL import/export
- **15.12** Request/response comparison
- **15.13** Consumer discovery
- **15.14** API-to-DB mapping
- **15.15** Discovered contract export
- **15.16** OpenAPI import
- **15.17** OpenAPI diff
- **15.18** Breaking change detection
- **15.19** Request validation
- **15.20** Response validation
- **15.21** API mocking
- **15.22** Negative tests
- **15.23** Performance tests
- **15.24** Webhook inspection
- **15.25** Deep trace
- **15.26** API docs

## Module 16 — Database workbench

Priority: P0 | Primary phase: 7

- **16.01** Authorized DB connection
- **16.02** Schema discovery
- **16.03** Tables/collections
- **16.04** Relationship visualization
- **16.05** Read-only queries
- **16.06** Query builder
- **16.07** History
- **16.08** Query performance
- **16.09** Execution plans
- **16.10** Indexes
- **16.11** Missing index suggestions
- **16.12** Redundant indexes
- **16.13** Model-to-code mapping
- **16.14** Field usage search
- **16.15** Data lineage
- **16.16** Record lifecycle
- **16.17** Schema drift
- **16.18** Integrity checks
- **16.19** Missing relationships
- **16.20** Duplicate records
- **16.21** Runtime operation tracing
- **16.22** Synthetic test data
- **16.23** Sensitive data masking
- **16.24** Code model vs actual DB
- **16.25** Database docs

## Module 17 — Handoff analyzer

Priority: P1 | Primary phase: 13

- **17.01** Plain text
- **17.02** Jira import
- **17.03** PDF import
- **17.04** DOCX import
- **17.05** Screenshot import
- **17.06** Figma references
- **17.07** Email import
- **17.08** Meeting transcript
- **17.09** API specification
- **17.10** Structured requirements
- **17.11** Functional requirements
- **17.12** Nonfunctional requirements
- **17.13** Ambiguities
- **17.14** Missing requirements
- **17.15** Contradictions
- **17.16** Business rule conflicts
- **17.17** Duplicate features
- **17.18** Feasibility
- **17.19** Alternatives
- **17.20** Acceptance criteria
- **17.21** Edge cases
- **17.22** Clarification questions
- **17.23** Technical dependencies
- **17.24** Effort estimates
- **17.25** Task breakdown
- **17.26** Approval tracking
- **17.27** Version history
- **17.28** Requirement drift
- **17.29** Ticket workspace

## Module 18 — Change impact analysis

Priority: P0 | Primary phase: 13

- **18.01** Proposed additions
- **18.02** Modifications
- **18.03** Deletions
- **18.04** File impact
- **18.05** Function impact
- **18.06** Direct dependencies
- **18.07** Indirect dependencies
- **18.08** Cross-repo impact
- **18.09** Frontend
- **18.10** Backend
- **18.11** API
- **18.12** Database
- **18.13** Workflow
- **18.14** Authentication
- **18.15** Authorization
- **18.16** Business rules
- **18.17** External integrations
- **18.18** Configuration
- **18.19** Performance risks
- **18.20** Backward compatibility
- **18.21** Deployment
- **18.22** Affected tests
- **18.23** Blast radius
- **18.24** Risk/evidence report
- **18.25** Implementation sequence
- **18.26** Reusable components
- **18.27** Rollback plan

## Module 19 — Full-stack feature preview studio

Priority: P1 | Primary phase: 14

- **19.01** Current UI capture
- **19.02** Proposed visual mockup
- **19.03** Template interactive prototype
- **19.04** Design system discovery
- **19.05** Current/proposed UI comparison
- **19.06** Added UI highlights
- **19.07** Modified UI highlights
- **19.08** Removed UI highlights
- **19.09** Responsive preview
- **19.10** Role preview
- **19.11** Loading/error/empty states
- **19.12** User journeys
- **19.13** Backend before/after
- **19.14** New functions visualization
- **19.15** Modified logic visualization
- **19.16** Removed logic visualization
- **19.17** Validation comparison
- **19.18** Schema before/after
- **19.19** Added fields
- **19.20** Modified fields
- **19.21** Removed fields
- **19.22** Record transformation preview
- **19.23** API contract comparison
- **19.24** Workflow comparison
- **19.25** Architecture preview
- **19.26** Permission preview
- **19.27** Error handling preview
- **19.28** Stakeholder feedback
- **19.29** Preview approval
- **19.30** Proposed vs implemented

## Module 20 — What-if simulator and sandbox

Priority: P1 | Primary phase: 14

- **20.01** Function deletion
- **20.02** Field rename
- **20.03** API removal
- **20.04** Dependency upgrade
- **20.05** Validation change
- **20.06** Permission change
- **20.07** Decision tables
- **20.08** Feature flags
- **20.09** Architecture changes
- **20.10** Isolated workspace
- **20.11** Import developer patch
- **20.12** Import external agent patch
- **20.13** Temporary database
- **20.14** Synthetic data
- **20.15** Mock integrations
- **20.16** Existing vs modified execution
- **20.17** Sandbox A/B
- **20.18** Behavior comparison
- **20.19** Resource management
- **20.20** Export results

## Module 21 — Database migration intelligence

Priority: P1 | Primary phase: 14

- **21.01** Schema diff
- **21.02** Relationship diff
- **21.03** Migration requirement detection
- **21.04** Migration plan
- **21.05** Inspect existing scripts
- **21.06** Dry run
- **21.07** Record comparison
- **21.08** Affected record count
- **21.09** Missing references
- **21.10** Invalid legacy records
- **21.11** Integrity verification
- **21.12** Compatibility
- **21.13** Migration performance
- **21.14** Rollback simulation
- **21.15** Failure report
- **21.16** Readiness report

## Module 22 — Implementation planning and agent collaboration

Priority: P1 | Primary phase: 13

- **22.01** Ordered plan
- **22.02** File instructions
- **22.03** Function instructions
- **22.04** Coding convention discovery
- **22.05** Reuse suggestions
- **22.06** Dependency ordering
- **22.07** Progress tracking
- **22.08** Pending requirements
- **22.09** Context package
- **22.10** ChatGPT export
- **22.11** Gemini export
- **22.12** Supported Codex integration
- **22.13** Supported Claude Code integration
- **22.14** Supported Cursor integration
- **22.15** MCP server
- **22.16** Read-only intelligence tools
- **22.17** Privacy-filtered retrieval
- **22.18** Import implementation diff

## Module 23 — Testing and QA workbench

Priority: P0 | Primary phase: 8

- **23.01** Discover test framework
- **23.02** Discover suites
- **23.03** Requirement-to-test map
- **23.04** Test scenarios
- **23.05** Acceptance checklist
- **23.06** Edge cases
- **23.07** Negative tests
- **23.08** Unit test execution
- **23.09** Integration tests
- **23.10** E2E
- **23.11** API tests
- **23.12** Database tests
- **23.13** Regression tests
- **23.14** Performance tests
- **23.15** Role tests
- **23.16** Accessibility
- **23.17** Visual regression
- **23.18** Migration tests
- **23.19** Mutation integration
- **23.20** Coverage
- **23.21** Missing coverage
- **23.22** Test impact selection
- **23.23** Timeline
- **23.24** Execution graph
- **23.25** Failed-test replay
- **23.26** Screenshots
- **23.27** Recordings
- **23.28** Logs
- **23.29** Flaky test candidates
- **23.30** Test data
- **23.31** Reusable scenarios
- **23.32** History
- **23.33** Comparison
- **23.34** Blocked tests
- **23.35** QA report

## Module 24 — Automatic regression shield

Priority: P0 | Primary phase: 8

- **24.01** Continuous risk monitoring
- **24.02** Function-to-test map
- **24.03** Affected tests
- **24.04** Authorized automatic execution
- **24.05** Business rule protection
- **24.06** Removed validation
- **24.07** Removed assertions
- **24.08** Weakened coverage
- **24.09** API regression
- **24.10** DB regression
- **24.11** UI regression
- **24.12** Performance baseline
- **24.13** Historical bug regression
- **24.14** Evidence dashboard
- **24.15** Untested changes

## Module 25 — AI agent supervisor

Priority: P0 | Primary phase: 8

- **25.01** Detect external changes
- **25.02** Scope verification
- **25.03** Unnecessary changes
- **25.04** Unexpected dependencies
- **25.05** Removed functionality
- **25.06** Business rules
- **25.07** API compatibility
- **25.08** DB compatibility
- **25.09** Coding conventions
- **25.10** Architecture compliance
- **25.11** Security
- **25.12** Test adequacy
- **25.13** Completeness
- **25.14** Independent test execution
- **25.15** Evidence findings

## Module 26 — Bug and incident intelligence

Priority: P1 | Primary phase: 8

- **26.01** Bug dashboard
- **26.02** Confirmed defects
- **26.03** Suspected issues
- **26.04** Duplicates
- **26.05** Severity
- **26.06** Source locations
- **26.07** Expected/actual
- **26.08** Reproduction
- **26.09** Root cause
- **26.10** Suggested resolution
- **26.11** Fix impact
- **26.12** Historical search
- **26.13** Incident history
- **26.14** Workaround
- **26.15** Permanent fix documentation
- **26.16** Related commits
- **26.17** Prevention tests
- **26.18** Resolution verification
- **26.19** Incident replay
- **26.20** Report export

## Module 27 — Definition of done and release verification

Priority: P1 | Primary phase: 8

- **27.01** Project checklist
- **27.02** Requirement completion
- **27.03** Requirement-to-code
- **27.04** Requirement-to-test
- **27.05** Approved preview comparison
- **27.06** Mandatory tests
- **27.07** Regression verification
- **27.08** Security verification
- **27.09** Migration readiness
- **27.10** API compatibility
- **27.11** Documentation completeness
- **27.12** Deployment checklist
- **27.13** Rollback readiness
- **27.14** Environment comparison
- **27.15** Approvals
- **27.16** Evidence report
- **27.17** Authorized post-deployment diagnostics

## Module 28 — Living project knowledge

Priority: P1 | Primary phase: 15

- **28.01** Architecture memory
- **28.02** Business rules
- **28.03** Requirements
- **28.04** Decisions
- **28.05** Bugs/incidents
- **28.06** Conventions
- **28.07** Tests
- **28.08** Releases
- **28.09** Historical knowledge
- **28.10** Developer confirmations
- **28.11** Documentation updates
- **28.12** Drift detection
- **28.13** Decision records
- **28.14** Implementation rationale
- **28.15** Historical workarounds
- **28.16** Freshness
- **28.17** Citations
- **28.18** Verification status
- **28.19** Authorized organization-wide search

## Module 29 — Documentation studio

Priority: P1 | Primary phase: 15

- **29.01** Project overview
- **29.02** Technical docs
- **29.03** Functional docs
- **29.04** Architecture docs
- **29.05** API docs
- **29.06** DB docs
- **29.07** Workflow docs
- **29.08** Feature summary
- **29.09** Testing docs
- **29.10** Troubleshooting
- **29.11** Setup
- **29.12** Deployment
- **29.13** Rollback
- **29.14** User manuals
- **29.15** Support guides
- **29.16** Audience-specific views
- **29.17** Ticket completion docs
- **29.18** Markdown export
- **29.19** PDF export
- **29.20** DOCX export
- **29.21** HTML portal
- **29.22** Optional Confluence
- **29.23** Audit evidence

## Module 30 — Developer onboarding

Priority: P2 | Primary phase: 15

- **30.01** One-click onboarding
- **30.02** Interactive walkthrough
- **30.03** Architecture
- **30.04** Business workflows
- **30.05** Frontend learning
- **30.06** Backend learning
- **30.07** Database learning
- **30.08** Role paths
- **30.09** Setup assistance
- **30.10** Glossary
- **30.11** Important modules
- **30.12** Function explanations
- **30.13** Quizzes
- **30.14** Exercises
- **30.15** Progress
- **30.16** Feature ownership
- **30.17** Project Q&A
- **30.18** Reusable walkthroughs

## Module 31 — Project takeover

Priority: P2 | Primary phase: 15

- **31.01** Unknown project analysis
- **31.02** Reconstruct architecture
- **31.03** Legacy technology
- **31.04** Missing docs
- **31.05** Setup reconstruction
- **31.06** Business rules
- **31.07** Technical risks
- **31.08** Outdated dependencies
- **31.09** Test baseline
- **31.10** Knowledge gaps
- **31.11** Maintenance guide
- **31.12** Migration planning
- **31.13** Takeover report

## Module 32 — Employee handover and continuity

Priority: P2 | Primary phase: 15

- **32.01** Contribution history
- **32.02** Employment period filter
- **32.03** Master handover
- **32.04** Project handover
- **32.05** Completed features
- **32.06** Pending work
- **32.07** Responsibilities
- **32.08** Known bugs/workarounds
- **32.09** Decisions
- **32.10** DB migrations
- **32.11** Integrations
- **32.12** Deployment responsibilities
- **32.13** Access reassignment checklist
- **32.14** Instant task handover
- **32.15** Vacation handover
- **32.16** Temporary ownership
- **32.17** While You Were Away
- **32.18** Successor learning
- **32.19** KT meetings
- **32.20** KT checklist
- **32.21** KT progress
- **32.22** Successor assessment
- **32.23** Transfer sign-off
- **32.24** Dependency radar
- **32.25** Backup owners
- **32.26** Critical knowledge gaps
- **32.27** Offboarding report

## Module 33 — Engineering journal and career reports

Priority: P1 | Primary phase: 15

- **33.01** Work history
- **33.02** Ticket journal
- **33.03** Feature contributions
- **33.04** Bug history
- **33.05** Achievements
- **33.06** Decision history
- **33.07** Technology experience
- **33.08** Self-appraisal
- **33.09** Annual contributions
- **33.10** Promotion evidence
- **33.11** Sanitized resume
- **33.12** STAR stories
- **33.13** Project interview prep
- **33.14** Authorized nonconfidential portfolio

## Module 34 — Engineering time machine

Priority: P1 | Primary phase: 4

- **34.01** Project snapshots
- **34.02** Historical code structure
- **34.03** Architecture
- **34.04** API contracts
- **34.05** DB schemas
- **34.06** Dependencies
- **34.07** Test results
- **34.08** Feature evolution
- **34.09** Business rule evolution
- **34.10** Session checkpoints
- **34.11** Behavior comparison
- **34.12** Release explorer
- **34.13** Git regression investigation
- **34.14** Decision comparison

## Module 35 — Engineering health and governance

Priority: P2 | Primary phase: 16

- **35.01** Health dashboard
- **35.02** Technical debt
- **35.03** Complexity
- **35.04** Maintainability
- **35.05** Duplicate code
- **35.06** Dead code candidates
- **35.07** Circular dependencies
- **35.08** Architecture rule builder
- **35.09** Rule violations
- **35.10** Risk map
- **35.11** Frequently changed modules
- **35.12** Ownership intelligence
- **35.13** Knowledge dependency
- **35.14** Requirement coverage
- **35.15** Documentation coverage
- **35.16** Test coverage
- **35.17** Health history
- **35.18** Rework/review insights
- **35.19** Debt effort estimate
- **35.20** Audit reports

## Module 36 — Security privacy and compliance

Priority: P0 | Primary phase: 1

- **36.01** Local processing
- **36.02** Offline mode
- **36.03** Scoped folders
- **36.04** Ignore rules
- **36.05** Secret detection
- **36.06** Redaction
- **36.07** OS credential store
- **36.08** Sensitive data detection
- **36.09** Payload masking
- **36.10** DB masking
- **36.11** Dependency vulnerability scanning
- **36.12** Source scanning
- **36.13** License analysis
- **36.14** Authorization risk
- **36.15** Sensitive data flow
- **36.16** Prompt injection protection
- **36.17** Network policy
- **36.18** Read-only mode
- **36.19** Command permissions
- **36.20** Isolated tests
- **36.21** Trace consent
- **36.22** Retention
- **36.23** Storage protection
- **36.24** Delete project knowledge
- **36.25** AI audit
- **36.26** Export review
- **36.27** Organization policies
- **36.28** Approved providers
- **36.29** RBAC
- **36.30** Enterprise audit

## Module 37 — Developer utilities hub

Priority: P1 | Primary phase: 7

- **37.01** JSON formatter
- **37.02** JSON diff
- **37.03** Timestamp converter
- **37.04** Regex tester
- **37.05** JWT inspector
- **37.06** Base64 converter
- **37.07** SQL formatter
- **37.08** cURL converter
- **37.09** UUID generator
- **37.10** YAML validator
- **37.11** Text diff
- **37.12** Webhook inspector
- **37.13** Cron builder
- **37.14** Port inspector
- **37.15** Schema validator
- **37.16** Mongo query builder
- **37.17** CSV viewer
- **37.18** Hash generator

## Module 38 — Team collaboration and enterprise

Priority: P2 | Primary phase: 17

- **38.01** Team workspace
- **38.02** Organization management
- **38.03** Shared authorized knowledge
- **38.04** Shared reports
- **38.05** Requirement review
- **38.06** Preview comments
- **38.07** Approvals
- **38.08** Team KT
- **38.09** Security administration
- **38.10** Central policies
- **38.11** Self-hosting
- **38.12** Private infrastructure
- **38.13** SSO
- **38.14** Organization audit
- **38.15** Secure knowledge sync
- **38.16** Licensing/subscriptions

## Module 39 — Custom vector database and RAG

Priority: P1 | Primary phase: 9

- **39.01** Vector representation
- **39.02** Local text embeddings
- **39.03** Code embeddings
- **39.04** Storage
- **39.05** Serialization
- **39.06** Cosine similarity
- **39.07** Dot product
- **39.08** Euclidean distance
- **39.09** Exact nearest neighbor
- **39.10** Top K
- **39.11** Metadata filters
- **39.12** CRUD
- **39.13** Persistent indexes
- **39.14** Batch insertion
- **39.15** ANN concepts
- **39.16** HNSW
- **39.17** Index benchmarking
- **39.18** Memory benchmarking
- **39.19** Accuracy benchmarking
- **39.20** Search API
- **39.21** Document ingestion
- **39.22** Code ingestion
- **39.23** AST chunking
- **39.24** Semantic chunking
- **39.25** Metadata
- **39.26** Embedding selection
- **39.27** Qdrant
- **39.28** pgvector alternative
- **39.29** Hybrid retrieval
- **39.30** Query transformation
- **39.31** Reranking
- **39.32** Context compression
- **39.33** Multi-source retrieval
- **39.34** Parent-child retrieval
- **39.35** GraphRAG
- **39.36** Citations
- **39.37** Incremental indexing
- **39.38** Cache
- **39.39** Evaluation dataset
- **39.40** Retrieval metrics

## Module 40 — Neo4j and GraphRAG

Priority: P0 | Primary phase: 3

- **40.01** Graph fundamentals
- **40.02** Property model
- **40.03** Cypher
- **40.04** Nodes/edges
- **40.05** Constraints
- **40.06** Indexes
- **40.07** Transactions
- **40.08** Traversal
- **40.09** Multi-hop
- **40.10** Shortest path
- **40.11** Cycle detection
- **40.12** Impact analysis
- **40.13** Architecture discovery
- **40.14** Test selection
- **40.15** Knowledge retrieval
- **40.16** Vector/graph hybrid
- **40.17** Incremental updates
- **40.18** Versioning
- **40.19** Temporal modeling
- **40.20** Query optimization
- **40.21** GraphRAG
- **40.22** Evidence
- **40.23** Backup/restore
- **40.24** Visualization

## Module 41 — LangGraph and agentic AI

Priority: P1 | Primary phase: 11

- **41.01** LangChain
- **41.02** State
- **41.03** Nodes/edges
- **41.04** Conditional routing
- **41.05** Deterministic workflows
- **41.06** Tool calls
- **41.07** Structured output
- **41.08** Agent memory
- **41.09** Short-term memory
- **41.10** Long-term memory
- **41.11** Checkpoints
- **41.12** Pause/resume
- **41.13** Human approval
- **41.14** Supervisor-worker
- **41.15** Collaboration
- **41.16** Parallel execution
- **41.17** Sequential execution
- **41.18** Planner-executor
- **41.19** Reviewer-verifier
- **41.20** Delegation
- **41.21** Failure handling
- **41.22** Retry/recovery
- **41.23** Tracing
- **41.24** Tool permissions
- **41.25** Result validation
- **41.26** MCP
- **41.27** Agent communication
- **41.28** Optional A2A
- **41.29** Local LLM
- **41.30** Model abstraction

## Module 42 — Specialized multi-agent system

Priority: P1 | Primary phase: 12

- **42.01** Supervisor
- **42.02** Project discovery
- **42.03** Knowledge graph
- **42.04** Retrieval
- **42.05** Requirement analyst
- **42.06** Architect
- **42.07** Impact analyst
- **42.08** Feature preview
- **42.09** Planner
- **42.10** Git intelligence
- **42.11** Runtime analyst
- **42.12** Debugger
- **42.13** Database
- **42.14** API intelligence
- **42.15** QA
- **42.16** Test execution
- **42.17** Regression
- **42.18** Verifier
- **42.19** Security
- **42.20** Release
- **42.21** Documentation
- **42.22** Knowledge
- **42.23** Onboarding
- **42.24** Handover
- **42.25** Evaluation

## Module 43 — Local AI and model management

Priority: P1 | Primary phase: 11

- **43.01** No-LLM mode
- **43.02** Local model config
- **43.03** Ollama
- **43.04** llama.cpp
- **43.05** Embedding management
- **43.06** Model downloads
- **43.07** Hardware checks
- **43.08** Task routing
- **43.09** Context windows
- **43.10** Prompt templates
- **43.11** Structured prompts
- **43.12** Inference cache
- **43.13** Resource monitoring
- **43.14** Optional Gemini API
- **43.15** Optional OpenAI API
- **43.16** Other providers
- **43.17** Provider abstraction
- **43.18** Fallback
- **43.19** Model quality comparison
- **43.20** Manual context export

## Module 44 — LLMOps evaluation observability

Priority: P1 | Primary phase: 16

- **44.01** LLM tracing
- **44.02** Agent traces
- **44.03** Prompt versions
- **44.04** Model versions
- **44.05** Token usage
- **44.06** Latency
- **44.07** Resources
- **44.08** Retrieval evaluation
- **44.09** Faithfulness
- **44.10** Citation correctness
- **44.11** Hallucination assessment
- **44.12** Task success
- **44.13** Evaluation datasets
- **44.14** Golden cases
- **44.15** Prompt regression
- **44.16** Model experiments
- **44.17** Guardrails
- **44.18** Tool validation
- **44.19** Human feedback
- **44.20** OpenTelemetry
- **44.21** Local Langfuse
- **44.22** Cost tracking
- **44.23** Usage dashboard
- **44.24** Continuous quality improvement

## Module 45 — Optional Jira Intelligence & Ticket Management

- **45.01** Optional Jira Cloud connectivity
- **45.02** Jira Data Center connectivity
- **45.03** Multiple Jira project connections
- **45.04** Secure authentication
- **45.05** Import assigned tickets
- **45.06** Import ticket descriptions and requirements
- **45.07** Import ticket attachments
- **45.08** Import comments and discussions
- **45.09** Epic, story, task, bug and subtask mapping
- **45.10** Sprint information synchronization
- **45.11** Ticket status synchronization
- **45.12** Automatic ticket-to-branch mapping
- **45.13** Ticket-to-commit mapping
- **45.14** Ticket-to-source-code mapping
- **45.15** Ticket-to-test mapping
- **45.16** Ticket dependency visualization
- **45.17** Acceptance criteria extraction
- **45.18** Ticket requirement change detection
- **45.19** Ticket conflict detection
- **45.20** Implementation progress tracking
- **45.21** Automatic ticket work summary
- **45.22** Sprint progress dashboard
- **45.23** Pending ticket dashboard
- **45.24** Blocked ticket identification
- **45.25** Bug report preparation for Jira
- **45.26** Technical subtask preparation
- **45.27** Ticket completion verification
- **45.28** Authorized Jira ticket updates
- **45.29** Local ticket caching and offline access
- **45.30** Manual ticket management without Jira
- **45.31** Configurable synchronization
- **45.32** Jira connection audit and permission controls

**Design:** Optional native REST connectivity for Jira Cloud and Jira Data Center. Import is read-only by default, with least-privilege credentials held by the OS credential store, scoped projects, pagination, rate-limit backoff, incremental sync, local cache, stale/offline states and an auditable preview before any authorized write. Manual workflows remain available without Jira and ticket content is not sent to external AI by default.

**Acceptance gate:** A synthetic connector contract test validates pagination, retries, cache/offline state, project scope, redaction and permission audit without contacting Jira. A later integration slice must validate actual API/auth/version compatibility against an explicitly authorized test instance.

**Traceability:** 45.01–45.32. Priority P1 (proposed); primary phase 13 (proposed). See `docs/JIRA_INTEGRATION_SPEC.md` and ADR-0003.

