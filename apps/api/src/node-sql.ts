import { DatabaseSync } from 'node:sqlite';
import type { Sql } from './sql';

/** SQLite built into Node: local development and tests. */
export function nodeSql(path: string): Sql {
  const db = new DatabaseSync(path);
  db.exec('PRAGMA journal_mode = WAL');
  return {
    query: (statement, ...params) => db.prepare(statement).all(...params),
    transaction(work) {
      db.exec('BEGIN IMMEDIATE');
      try {
        const result = work();
        db.exec('COMMIT');
        return result;
      } catch (error) {
        db.exec('ROLLBACK');
        throw error;
      }
    },
    close: () => db.close(),
  };
}
