import { Defect, type RoadSegment } from '@sadaksetu/core';
import { demoDefects, demoSegments } from '@sadaksetu/core/fixtures';
import type { Sql } from './sql';

/**
 * All database access lives here, so moving to Postgres/PostGIS later touches one file.
 * Defects are stored as JSON because they are always read whole.
 */
export class Store {
  readonly segments: RoadSegment[] = demoSegments;

  constructor(
    private readonly sql: Sql,
    seed: boolean,
  ) {
    sql.query('CREATE TABLE IF NOT EXISTS defects (id TEXT PRIMARY KEY, body TEXT NOT NULL)');
    sql.query('CREATE TABLE IF NOT EXISTS batches (id TEXT PRIMARY KEY, received_at TEXT NOT NULL)');
    sql.query('CREATE TABLE IF NOT EXISTS sightings (defect_id TEXT, ride_id TEXT, PRIMARY KEY (defect_id, ride_id))');
    if (seed && this.defects().length === 0) this.transaction(() => demoDefects.forEach((d) => this.saveDefect(d)));
  }

  defects(): Defect[] {
    return this.sql.query('SELECT body FROM defects ORDER BY id').map((row) => Defect.parse(JSON.parse(String(row.body))));
  }

  saveDefect(defect: Defect): void {
    this.sql.query(
      'INSERT INTO defects (id, body) VALUES (?, ?) ON CONFLICT(id) DO UPDATE SET body = excluded.body',
      defect.id,
      JSON.stringify(defect),
    );
  }

  /** Returns false when this batch was already stored. */
  claimBatch(batchId: string, receivedAt: Date): boolean {
    const added = this.sql.query(
      'INSERT OR IGNORE INTO batches (id, received_at) VALUES (?, ?) RETURNING id',
      batchId,
      receivedAt.toISOString(),
    );
    return added.length === 1;
  }

  /** Returns false when this ride had already seen this defect, so one ride counts as one pass. */
  markSeen(defectId: string, rideId: string): boolean {
    const added = this.sql.query(
      'INSERT OR IGNORE INTO sightings (defect_id, ride_id) VALUES (?, ?) RETURNING ride_id',
      defectId,
      rideId,
    );
    return added.length === 1;
  }

  transaction<T>(work: () => T): T {
    return this.sql.transaction(work);
  }

  close(): void {
    this.sql.close();
  }
}
