import type { ErrorRequestHandler } from 'express';
import { HttpError } from '../errors/httpErrors.js';

export const errorHandler: ErrorRequestHandler = (error, _req, res, next) => {
  void next;
  const correlationId = String(res.locals.correlationId ?? 'unknown');
  if (error instanceof HttpError) {
    res
      .status(error.status)
      .json({ error: { code: error.code, message: error.message }, correlationId });
    return;
  }
  res
    .status(500)
    .json({
      error: { code: 'AUDIT_NOT_READY', message: 'The audit record was not ready for lookup' },
      correlationId,
    });
};
