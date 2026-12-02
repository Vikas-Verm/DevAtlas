import type {
  AuditRecord,
  AuditRepositoryLike,
  AuditScenario,
  AuditServiceLike,
} from '../models/types.js';

export class AuditService implements AuditServiceLike {
  private readonly pending = new Map<string, Promise<void>>();
  private readonly releases = new Map<string, () => void>();

  public constructor(private readonly repository: AuditRepositoryLike) {}

  public async create(record: AuditRecord, scenario: AuditScenario): Promise<void> {
    if (scenario === 'complete') {
      await this.repository.save(record);
      return;
    }

    // Intentional fixture bug: persistence is started but not awaited.
    let release!: () => void;
    const barrier = new Promise<void>((resolve) => {
      release = resolve;
    });
    const persistence = barrier.then(() => this.repository.save(record));
    this.pending.set(record.id, persistence);
    this.releases.set(record.id, release);
  }

  public findById(id: string): AuditRecord | undefined {
    return this.repository.findById(id);
  }

  public async flushPending(): Promise<void> {
    for (const [id, release] of this.releases) {
      release();
      try {
        await this.pending.get(id);
      } finally {
        this.releases.delete(id);
        this.pending.delete(id);
      }
    }
  }
}
