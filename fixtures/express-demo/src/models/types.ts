export type AuditScenario = "complete" | "timing-failure";

export interface User {
  id: string;
  name: string;
  credit_limit: number;
}

export interface UserPatch {
  credit_limit: number;
}

export interface AuditRecord {
  id: string;
  operationId: string;
  userId: string;
  action: "user.updated";
  correlationId: string;
  creditLimit: number;
}

export interface FixtureState {
  users: UserRepositoryLike;
  audits: AuditRepositoryLike;
  auditService: AuditServiceLike;
  reset(): void;
}

export interface UserRepositoryLike {
  findById(id: string): User | undefined;
  update(id: string, patch: UserPatch): User;
}

export interface AuditRepositoryLike {
  findById(id: string): AuditRecord | undefined;
  save(record: AuditRecord): Promise<void>;
}

export interface AuditServiceLike {
  create(record: AuditRecord, scenario: AuditScenario): Promise<void>;
  findById(id: string): AuditRecord | undefined;
  flushPending(): Promise<void>;
}
