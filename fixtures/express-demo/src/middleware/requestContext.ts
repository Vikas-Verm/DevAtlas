import type { NextFunction, Request, Response } from 'express';
import { randomUUID } from 'node:crypto';

export function requestContext(req: Request, res: Response, next: NextFunction): void {
  const supplied = req.header('x-correlation-id');
  const correlationId =
    supplied && /^[A-Za-z0-9._:-]{1,80}$/.test(supplied) ? supplied : `fixture-${randomUUID()}`;
  res.locals.correlationId = correlationId;
  res.setHeader('x-correlation-id', correlationId);
  next();
}
