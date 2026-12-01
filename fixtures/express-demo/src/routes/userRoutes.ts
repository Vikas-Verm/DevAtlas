import { Router } from 'express';
import type { AuditServiceLike, UserRepositoryLike } from '../models/types.js';
import { createUserController } from '../controllers/userController.js';
import { validateUserPatch } from '../middleware/validateUserPatch.js';
import { UserService } from '../services/userService.js';
import { notFound } from '../errors/httpErrors.js';

export function createUserRouter(users: UserRepositoryLike, audits: AuditServiceLike): Router {
  const router = Router();
  const controller = createUserController(new UserService(users, audits));
  router.patch('/users/:id', validateUserPatch, controller);
  router.get('/audits/:id', (req, res, next) => {
    const auditId = req.params.id;
    if (typeof auditId !== 'string') {
      next(notFound('AUDIT_NOT_FOUND', 'A single audit id is required'));
      return;
    }
    const audit = audits.findById(auditId);
    if (!audit) {
      next(notFound('AUDIT_NOT_FOUND', `Audit ${auditId} was not found`));
      return;
    }
    res.json({ audit, correlationId: res.locals.correlationId });
  });
  return router;
}
