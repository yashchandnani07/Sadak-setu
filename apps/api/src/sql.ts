/** The few things the Store needs from a database. SQLite on both Node and Cloudflare. */
export interface Sql {
  /** Runs one statement and returns its rows. */
  query(statement: string, ...params: string[]): Record<string, unknown>[];
  /** All or nothing. */
  transaction<T>(work: () => T): T;
  close(): void;
}
