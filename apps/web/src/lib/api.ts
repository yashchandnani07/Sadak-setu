import { Defect, LiveUpdate, type RideBatch, RideResult, ScoredSegment } from '@sadaksetu/core';
import { demoDefects, demoScored } from '@sadaksetu/core/fixtures';
import { z } from 'zod';

export interface RoadData {
  segments: ScoredSegment[];
  defects: Defect[];
  /** true when the server could not be reached and built-in demo data is shown. Tell the user. */
  offline: boolean;
}

/** Empty on a laptop (same address). On Vercel it is the Cloudflare address. */
const API = (import.meta.env.VITE_API_URL ?? '').replace(/\/$/, '');

async function getJson<T>(path: string, schema: z.ZodType<T>): Promise<T> {
  const response = await fetch(API + path);
  if (!response.ok) throw new Error(`${path} answered ${response.status}`);
  return schema.parse(await response.json());
}

/** Never throws: with no server it returns the demo road and offline = true. */
export async function loadRoad(): Promise<RoadData> {
  try {
    const [segments, defects] = await Promise.all([
      getJson('/api/segments', z.array(ScoredSegment)),
      getJson('/api/defects', z.array(Defect)),
    ]);
    return { segments, defects, offline: false };
  } catch (error) {
    console.warn('Using built-in demo data:', error);
    return { segments: demoScored, defects: demoDefects, offline: true };
  }
}

export type SendResult = 'stored' | 'retry' | 'rejected';

/** 'rejected' means the server will never accept this batch, so do not send it again. */
export async function sendRide(batch: RideBatch): Promise<{ status: SendResult; result?: RideResult }> {
  try {
    const response = await fetch(`${API}/api/rides`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(batch),
    });
    if (response.ok) return { status: 'stored', result: RideResult.parse(await response.json()) };
    return { status: response.status === 400 || response.status === 413 ? 'rejected' : 'retry' };
  } catch {
    return { status: 'retry' };
  }
}

/** Calls onUpdate for every new defect on the server. Returns a function that stops listening. */
export function listenLive(onUpdate: (update: LiveUpdate) => void): () => void {
  const source = new EventSource(`${API}/api/live`);
  source.addEventListener('update', (event) => {
    const parsed = LiveUpdate.safeParse(JSON.parse((event as MessageEvent<string>).data));
    if (parsed.success) onUpdate(parsed.data);
  });
  return () => source.close();
}
