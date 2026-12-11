# Learning note — bounded multi-batch indexing

Key concept: a large analysis job is a sequence of independently authorized bounded reads, not one enlarged source-reading permission. The manifest is metadata-only; each batch re-enters the existing native descriptor-relative acquisition and parser limits. A cursor is useful only when it is bound to the job, manifest revision and snapshot.

Read `source-analysis.ts` for the authorization boundary and `multi-batch-indexing.ts` for fairness, cursor progression, cancellation and publication. Compare `IncrementalKnowledgeService` to see how compatible parser facts are reused.

Exercise: explain why an import edge can be resolved across batches while a runtime call edge cannot be asserted from this evidence. Recall after 1, 3, 7 and 14 days: identify the four independent budgets, the publication precondition, and the difference between eligible, analyzed and published files.
