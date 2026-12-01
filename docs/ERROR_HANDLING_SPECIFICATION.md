# Error handling specification

Status: proposed.

Errors contain code, safeMessage, correlationId, retryable, component and safe diagnostics; validation errors may include bounded field issues. Codes distinguish VALIDATION_ERROR, PERMISSION_DENIED, NOT_FOUND, RESOURCE_UNAVAILABLE, VERSION_CONFLICT, UNSUPPORTED, TIMEOUT, CANCELLED, STORAGE_FAILURE, PROJECTION_STALE, SERVICE_UNAVAILABLE and INTERNAL_ERROR.

Raw stack traces, secrets, tokens and source payloads are never sent to the renderer by default. Internal diagnostics are redacted and correlated. Retry only retryable errors with bounded backoff. Cancellation is not failure-success ambiguity. Projection stale is visible and does not masquerade as current.
