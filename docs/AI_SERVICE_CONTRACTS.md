# Optional AI and agent contracts

Status: proposed; no AI service or agent is implemented.

Interfaces: ModelProvider, EmbeddingProvider, Retriever, Reranker, GraphRetriever, AgentTool, AgentWorkflow, AgentExecution, HumanApproval and EvaluationResult. Shared context contains workflowId, project scope, approved evidence IDs, task, allowed tools, execution budget, deadline, model configuration, policy version and approval requirements.

Outputs include proposed findings, citations, uncertainty, coverage, tool results, validation outcomes, refused operations and unavailable capability. Deterministic fallback returns structured non-AI results. LangGraph states are bounded and cancellable. MCP tools require capability checks and per-tool schemas. Agents cannot write source, Git, Jira or external systems without an explicit approved capability.

Module 42 roles preserved exactly from the catalogue: Supervisor, Project discovery, Knowledge graph, Retrieval, Requirement analyst, Architect, Impact analyst, Feature preview, Planner, Git intelligence, Runtime analyst, Debugger, Database, API intelligence, QA, Test execution, Regression, Verifier, Security, Release, Documentation, Knowledge, Onboarding, Handover and Evaluation.
