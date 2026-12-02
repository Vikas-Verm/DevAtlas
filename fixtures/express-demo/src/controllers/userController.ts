import type { Request, Response } from 'express';
import type { AuditScenario, UserPatch } from '../models/types.js';
import type { UserService } from '../services/userService.js';

export function createUserController(service: UserService) {
  return async function updateUser(req: Request, res: Response): Promise<void> {
    const scenario = req.query.auditScenario === 'timing-failure' ? 'timing-failure' : 'complete';
    const userId = req.params.id;
    if (typeof userId !== 'string') throw new Error('A single user id is required');
    const result = await service.updateUser(
      userId,
      req.body as UserPatch,
      String(res.locals.correlationId),
      scenario as AuditScenario,
    );
    res.status(200).json({ ...result, correlationId: res.locals.correlationId });
  };
}
