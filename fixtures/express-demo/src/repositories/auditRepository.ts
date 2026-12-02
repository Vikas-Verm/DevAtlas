import type { AuditRecord, AuditRepositoryLike } from '../models/types.js';

export class InMemoryAuditRepository implements AuditRepositoryLike {
  private readonly records = new Map<string, AuditRecord>();

  public findById(id: string): AuditRecord | undefined {
    const record = this.records.get(id);
    return record ? { ...record } : undefined;
  }

  public async save(record: AuditRecord): Promise<void> {
    await Promise.resolve();
    this.records.set(record.id, { ...record });
  }

  public reset(): void {
    this.records.clear();
  }
}
