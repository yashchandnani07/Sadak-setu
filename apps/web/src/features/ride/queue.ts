import type { RideBatch } from '@sadaksetu/core';
import type { SendResult } from '../../lib/api';

export interface RideQueue {
  /** Saves to the phone first. Safe to call with no network. */
  add(batch: RideBatch): Promise<void>;
  /** Sends everything that is waiting, oldest first. Calling it twice at once must not send twice. */
  flush(): Promise<void>;
  /** How many batches are still waiting. */
  pending(): Promise<number>;
}

export interface RideQueueOptions {
  send: (batch: RideBatch) => Promise<SendResult>;
  dbName?: string;
}

/** STUB, issue #3 (Yash). Store batches in IndexedDB with the `idb` package. */
export function createRideQueue(_options: RideQueueOptions): RideQueue {
  return {
    add: async () => {},
    flush: async () => {},
    pending: async () => 0,
  };
}
