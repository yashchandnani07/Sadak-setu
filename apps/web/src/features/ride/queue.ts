import type { RideBatch } from '@sadaksetu/core';
import { type IDBPDatabase, openDB } from 'idb';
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

const BATCHES = 'batches';

export function createRideQueue({ send, dbName = 'sadaksetu-rides' }: RideQueueOptions): RideQueue {
  let opening: Promise<IDBPDatabase> | null = null;
  const open = () =>
    (opening ??= openDB(dbName, 1, {
      // Keys count up, so reading in key order is oldest first.
      upgrade: (db) => void db.createObjectStore(BATCHES, { autoIncrement: true }),
    }));

  let sending: Promise<void> | null = null;
  const sendAll = async () => {
    const db = await open();
    for (let cursorKey = await firstKey(db); cursorKey !== undefined; cursorKey = await firstKey(db)) {
      const result = await send((await db.get(BATCHES, cursorKey)) as RideBatch);
      if (result === 'retry') return;
      if (result === 'rejected') console.error('The server refused a ride batch, so it was dropped');
      await db.delete(BATCHES, cursorKey);
    }
  };

  return {
    async add(batch) {
      await (await open()).add(BATCHES, batch);
    },
    flush() {
      sending ??= sendAll().finally(() => (sending = null));
      return sending;
    },
    async pending() {
      return (await open()).count(BATCHES);
    },
  };
}

async function firstKey(db: IDBPDatabase): Promise<IDBValidKey | undefined> {
  return (await db.getAllKeys(BATCHES, undefined, 1))[0];
}
