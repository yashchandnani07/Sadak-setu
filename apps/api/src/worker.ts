/**
 * The API on Cloudflare. Every request goes to one Durable Object, so there is exactly
 * one copy of the database and of the list of live listeners.
 */
import { buildApp } from './build';

/** The parts of Cloudflare's types we use. */
interface DurableState {
  storage: {
    sql: { exec(statement: string, ...params: string[]): { toArray(): Record<string, unknown>[] } };
    transactionSync<T>(work: () => T): T;
  };
}
interface Env {
  ROAD: { getByName(name: string): { fetch(request: Request): Promise<Response> } };
}

export class Road {
  private readonly app;

  constructor({ storage }: DurableState) {
    this.app = buildApp(
      {
        query: (statement, ...params) => storage.sql.exec(statement, ...params).toArray(),
        transaction: (work) => storage.transactionSync(work),
        close: () => {},
      },
      { seed: true },
    ).app;
  }

  fetch(request: Request): Response | Promise<Response> {
    return this.app.fetch(request);
  }
}

export default {
  fetch: (request: Request, env: Env) => env.ROAD.getByName('pimpri').fetch(request),
};
