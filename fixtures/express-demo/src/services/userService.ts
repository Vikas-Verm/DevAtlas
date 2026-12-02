import { notFound } from '../errors/httpErrors.js';
import type {
  AuditRecord,
  AuditScenario,
  AuditServiceLike,
  User,
  UserPatch,
  UserRepositoryLike,
} from '../models/types.js';

export class UserService {
  private operationSequence = 0;

  public constructor(
    private readonly users: UserRepositoryLike,
    private readonly audits: AuditServiceLike,
  ) {}

  public async updateUser(
    id: string,
    patch: UserPatch,
    correlationId: string,
    scenario: AuditScenario,
  ): Promise<{ user: User; audit: AuditRecord }> {
    const existing = this.users.findById(id);
    if (!existing) throw notFound('USER_NOT_FOUND', `User ${id} was not found`);

    const user = this.users.update(id, patch);
    const operationId = `operation-${id}-${++this.operationSequence}`;
    const audit: AuditRecord = {
      id: `audit-${operationId}`,
      operationId,
      userId: id,
      action: 'user.updated',
      correlationId,
      creditLimit: user.credit_limit,
    };

    await this.audits.create(audit, scenario);
    const persistedAudit = this.audits.findById(audit.id);
    if (!persistedAudit) {
      throw new Error('Audit record was requested before asynchronous persistence completed');
    }
    return { user, audit: persistedAudit };
  }
}
