import { DatabaseSync } from 'node:sqlite';
import { Defect, type RoadSegment } from '@sadaksetu/core';
import { demoDefects, demoSegments } from '@sadaksetu/core/fixtures';

/**
 * All database access lives here, so moving to Postgres/PostGIS later touches one file.
 * Defects are stored as JSON because they are always read whole.
 */
export class Store {
  private readonly db: DatabaseSync;
  readonly segments: RoadSegment[] = demoSegments;

  constructor(path: string, seed: boolean) {
    this.db = new DatabaseSync(path);
    this.db.exec(`
      PRAGMA journal_mode = WAL;
      CREATE TABLE IF NOT EXISTS defects (id TEXT PRIMARY KEY, body TEXT NOT NULL);
      CREATE TABLE IF NOT EXISTS batches (id TEXT PRIMARY KEY, received_at TEXT NOT NULL);
    `);
    if (seed && this.defects().length === 0) this.transaction(() => demoDefects.forEach((d) => this.saveDefect(d)));
  }

  defects(): Defect[] {
    return this.db
      .prepare('SELECT body FROM defects ORDER BY id')
      .all()
      .map((row) => Defect.parse(JSON.parse(String(row.body))));
  }

  saveDefect(defect: Defect): void {
    this.db
      .prepare('INSERT INTO defects (id, body) VALUES (?, ?) ON CONFLICT(id) DO UPDATE SET body = excluded.body')
      .run(defect.id, JSON.stringify(defect));
  }

  /** Returns false when this batch was already stored. */
  claimBatch(batchId: string, receivedAt: Date): boolean {
    const result = this.db
      .prepare('INSERT OR IGNORE INTO batches (id, received_at) VALUES (?, ?)')
      .run(batchId, receivedAt.toISOString());
    return Number(result.changes) === 1;
  }

  transaction<T>(work: () => T): T {
    this.db.exec('BEGIN IMMEDIATE');
    try {
      const result = work();
      this.db.exec('COMMIT');
      return result;
    } catch (error) {
      this.db.exec('ROLLBACK');
      throw error;
    }
  }

  close(): void {
    this.db.close();
  }
}
