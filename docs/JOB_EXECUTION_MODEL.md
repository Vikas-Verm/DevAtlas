# Job execution model

Status: proposed specification; the production scheduler is not implemented.

```mermaid
stateDiagram-v2
  [*] --> QUEUED
  QUEUED --> RUNNING: admitted
  RUNNING --> CANCELLING: cancel requested
  CANCELLING --> CANCELLED: worker stops
  RUNNING --> SUCCEEDED: terminal success
  RUNNING --> FAILED: non-retryable failure
  RUNNING --> TIMED_OUT: deadline reached
  RUNNING --> INTERRUPTED: process lost
  INTERRUPTED --> QUEUED: explicit retry
  FAILED --> QUEUED: bounded retry
  QUEUED --> [*]
  CANCELLED --> [*]
  SUCCEEDED --> [*]
  FAILED --> [*]
  TIMED_OUT --> [*]
```

Only QUEUED may enter RUNNING. Terminal states cannot become successful. Retry creates a new attempt identity linked to the parent job; idempotency keys prevent duplicate logical work. Events carry eventId, jobId, sequence and timestamp. Duplicate events are ignored; out-of-order events are buffered only within a bounded window. Parent/child jobs inherit scope and cancellation. Resource limits, deadlines and bounded event retention are mandatory.
