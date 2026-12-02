import { seedUsers } from '../data/seed.js';
import type { User, UserPatch, UserRepositoryLike } from '../models/types.js';

export class InMemoryUserRepository implements UserRepositoryLike {
  private readonly users = new Map<string, User>();

  public constructor() {
    this.reset();
  }

  public findById(id: string): User | undefined {
    const user = this.users.get(id);
    return user ? { ...user } : undefined;
  }

  public update(id: string, patch: UserPatch): User {
    const current = this.users.get(id);
    if (!current) throw new Error(`User ${id} does not exist`);
    const updated = { ...current, ...patch };
    this.users.set(id, updated);
    return { ...updated };
  }

  public reset(): void {
    this.users.clear();
    for (const user of seedUsers) this.users.set(user.id, { ...user });
  }
}
