import type { NextFunction, Request, Response } from 'express';
import { HttpError } from '../errors/httpErrors.js';

export function validateUserPatch(req: Request, _res: Response, next: NextFunction): void {
  const body = req.body as Record<string, unknown>;
  const keys = Object.keys(body);
  if (
    keys.length !== 1 ||
    keys[0] !== 'credit_limit' ||
    typeof body.credit_limit !== 'number' ||
    !Number.isInteger(body.credit_limit) ||
    body.credit_limit < 0
  ) {
    next(
      new HttpError(
        400,
        'VALIDATION_ERROR',
        'Only a non-negative integer credit_limit may be updated',
      ),
    );
    return;
  }
  next();
}
