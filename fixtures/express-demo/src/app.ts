import express, { type Express } from 'express';
import { InMemoryAuditRepository } from './repositories/auditRepository.js';
import { InMemoryUserRepository } from './repositories/userRepository.js';
import { AuditService } from './services/auditService.js';
import { requestContext } from './middleware/requestContext.js';
import { errorHandler } from './middleware/errorHandler.js';
import { createUserRouter } from './routes/userRoutes.js';
import { registerDynamicReportRoute } from './routes/dynamicRoutes.js';
import type { FixtureState } from './models/types.js';

export function createFixtureState(): FixtureState {
  const users = new InMemoryUserRepository();
  const audits = new InMemoryAuditRepository();
  const auditService = new AuditService(audits);
  return {
    users,
    audits,
    auditService,
    reset: () => {
      users.reset();
      audits.reset();
    },
  };
}

export function createApp(state = createFixtureState()): Express {
  const app = express();
  app.use(express.json({ limit: '16kb' }));
  app.use(requestContext);
  app.get('/health', (_req, res) => res.json({ status: 'ok', service: 'devatlas-express-demo' }));
  app.use('/api', createUserRouter(state.users, state.auditService));
  registerDynamicReportRoute(app);
  app.use(errorHandler);
  return app;
}
