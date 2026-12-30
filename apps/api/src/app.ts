import { type BuildOptions, buildApp } from './build';
import { nodeSql } from './node-sql';

export interface AppOptions extends BuildOptions {
  dbPath: string;
}

/** The API on Node, with a SQLite file. Used for local development and tests. */
export function createApp({ dbPath, ...options }: AppOptions) {
  return buildApp(nodeSql(dbPath), options);
}
