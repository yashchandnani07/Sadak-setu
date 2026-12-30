# Architecture

```
 PHONE (web app in the browser)                 SERVER (Cloudflare)               CITY OFFICE (same web app)
 ┌───────────────────────────────┐              ┌──────────────────────────┐       ┌────────────────────────┐
 │ camera ─► YOLO model ─► boxes │              │ check the data           │       │ map with live pins     │
 │ motion ─► jolt detector ─► hit│ ─ RideBatch ►│ compare both sensors     │─ SSE ►│ Fix first list         │
 │ GPS ────► position            │   (JSON)     │ merge repeat sightings   │       │ budget slider          │
 │ saved on the phone if offline │              │ score each 100 m         │       │ printable work order   │
 └───────────────────────────────┘              │ SQLite                   │       └────────────────────────┘
   photos stay here                             └──────────────────────────┘
```

## Choices

| Part | Choice | Why |
| --- | --- | --- |
| App | React + Vite progressive web app | Opens from a QR code with no install. Browsers give us camera, motion, GPS, offline storage and screen wake lock. |
| APK later | Trusted Web Activity, made with PWABuilder or Bubblewrap | Wraps the live site. No code is rewritten. |
| Pothole model | YOLO in ONNX format, run in the browser by `onnxruntime-web` | No GPU server to pay for, works offline, and photos never leave the phone. |
| Jolt detector | Rule with an adaptive noise floor, ported from Dear Gormint (MIT) | Explainable, tiny, needs no training data. It is not machine learning. |
| Server | Hono, on Cloudflare Workers (free) as one Durable Object with SQLite. On a laptop the same code runs on Node | One database and one list of live listeners, so updates always arrive. Nothing to install. |
| Website hosting | Vercel, static files | See [DEPLOY.md](DEPLOY.md). |
| Live updates | Server-sent events | One-way is all we need, and it reconnects by itself. |
| Map | MapLibre with OpenFreeMap tiles | Free, no API key. |
| Shared code | `packages/core`, checked with Zod | Phone, server and map use the same types and the same scoring. |

## What changed from the pitch deck

Be ready for a judge to ask.

| Deck | Now | Answer |
| --- | --- | --- |
| Detection on the server | Detection on the phone | Better privacy, no GPU cost, works without signal. |
| Blur faces and number plates | Photos are never uploaded | There is nothing to blur. |
| FastAPI | Hono (TypeScript) | The same scoring code runs on the phone and the server. |
| PostGIS | SQLite | One pilot route is 64 segments. All database code is in `store.ts`, ready to swap. |
| OSRM map-matching, Kalman filter | Nearest 100 m segment, within 30 m | Enough for one route. Needed again for a whole city. |

## Rules both sides rely on

- **One clock.** Every time value is seconds since the ride started.
- **Confirmed** means the camera saw it and the phone felt it 0 to 4 seconds later. **Needs review** means only one sensor noticed. Speed breakers and hand movement are thrown away.
- **Score** starts at 100. A confirmed defect takes off severity × 3.5, an unconfirmed one severity × 1. It is PCI-style, not a certified PCI survey.
- **Priority** = (100 − score) × importance. Bus route adds 0.3, school 0.4, hospital 0.5.
- **Money** figures are estimates from assumed rates in `score.ts` and `plan.ts`.

## Growing to a whole city

Segments and phones are independent, so the heavy work (the model) grows with the number of phones, not the server. For a city: swap SQLite for PostGIS, look up the nearest segment with a spatial index, move live updates to a shared channel, and add logins for city staff. The demo has no logins, so it must not be used with real data as it is.

## Known limits

- A web app stops recording when the screen locks. The phone must stay mounted, charging and open.
- iPhones ask for motion permission every visit, and only on an HTTPS address.
- Road shapes, schools and hospitals are real (OpenStreetMap). Damage, contractors, bus-route flags and resurfacing dates are simulated.
