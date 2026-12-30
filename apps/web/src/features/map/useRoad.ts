import type { LiveUpdate } from '@sadaksetu/core';
import { useEffect, useRef, useState } from 'react';
import { type RoadData, listenLive, loadRoad } from '../../lib/api';
import { applyUpdate } from './live';

/** The road, kept up to date. `onLive` runs once for every live update. */
export function useRoad(onLive: (update: LiveUpdate) => void): RoadData | null {
  const [road, setRoad] = useState<RoadData | null>(null);
  const callback = useRef(onLive);
  useEffect(() => {
    callback.current = onLive;
  });

  useEffect(() => {
    let active = true;
    /** Updates that arrive while a load is running would otherwise be overwritten by it. */
    let during: LiveUpdate[] = [];

    const load = async () => {
      during = [];
      const fresh = await loadRoad();
      if (active) setRoad(during.reduce(applyUpdate, fresh));
    };
    void load();

    const stopListening = listenLive((update) => {
      during.push(update);
      setRoad((current) => current && applyUpdate(current, update));
      callback.current(update);
    });

    // A sleeping laptop or a lost connection misses updates, so load again afterwards.
    const reload = () => {
      if (document.visibilityState === 'visible') void load();
    };
    document.addEventListener('visibilitychange', reload);
    window.addEventListener('online', reload);
    return () => {
      active = false;
      stopListening();
      document.removeEventListener('visibilitychange', reload);
      window.removeEventListener('online', reload);
    };
  }, []);

  return road;
}
