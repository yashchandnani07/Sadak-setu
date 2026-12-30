import { useCallback, useEffect, useRef, useState } from 'react';
import { sendRide } from '../../lib/api';
import { createRideQueue } from './queue';
import { type RideKind, type RideView, type Session, startSession } from './session';

const RETRY_MS = 5000;

const queue = createRideQueue({ send: async (batch) => (await sendRide(batch)).status });

/** Everything the ride screen needs. The design can change without touching this. */
export function useRide() {
  const [view, setView] = useState<RideView | null>(null);
  const [waiting, setWaiting] = useState(0);
  const [message, setMessage] = useState<string | null>(null);
  const session = useRef<Session | null>(null);

  const sync = useCallback(async () => {
    try {
      setWaiting(await queue.pending());
      await queue.flush();
      setWaiting(await queue.pending());
    } catch (error) {
      console.error('Rides could not be saved or sent:', error);
    }
  }, []);

  useEffect(() => {
    void sync();
    const timer = setInterval(sync, RETRY_MS);
    window.addEventListener('online', sync);
    return () => {
      clearInterval(timer);
      window.removeEventListener('online', sync);
      session.current?.stop();
      session.current = null;
    };
  }, [sync]);

  const start = useCallback((kind: RideKind) => {
    if (session.current) return;
    setMessage(null);
    if (!window.isSecureContext) {
      setMessage('Sensors only work on a secure address. Open the https:// link.');
      return;
    }
    session.current = startSession(kind, {
      onView: setView,
      onBatch: (batch) => {
        queue.add(batch).then(sync, (error) => {
          console.error(error);
          setMessage('This phone could not save the ride. Check its free space.');
        });
      },
      onFail: (reason) => {
        session.current = null;
        setView(null);
        setMessage(reason);
      },
    });
  }, [sync]);

  const stop = useCallback(() => {
    session.current?.stop();
    session.current = null;
    setView(null);
  }, []);

  return { view, waiting, message, start, stop };
}
