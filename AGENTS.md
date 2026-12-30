# AGENTS.md

Read this before you write any code. It applies to every AI agent and every person on the team.

## What we are building

SadakSetu turns ordinary rides into a road repair plan. A phone on a bus windshield sees potholes with its camera and feels them with its motion sensor. When both agree, the pothole is confirmed. Each 100 metres of road gets a score from 0 to 100, and the city sees which road to fix first, who should pay, and what waiting will cost.

It is for the Incursion 2027 hackathon. The judges score functionality, innovation, technical implementation, scalability, feasibility and impact. There is no special hardware: one phone and one website.

**The product must feel simple.** Hard work goes in the code, not on the screen. Four screens only: Home, Ride, Map, Work order. One main button per screen. Short everyday words.

## Rules you must not break

1. **Never commit or push to `main`.** Work on a branch named `issue-<number>-<short-name>`, for example `issue-5-speed-breakers`.
2. **Do one issue at a time, and only change the files that issue owns.** The list is in `acceptance/ownership.json`. If you need a change somewhere else, stop and tell your human.
3. **Do not touch locked files:** `acceptance/`, `scripts/`, `.github/`, `packages/core/src/contracts.ts`, `package.json`, `package-lock.json`, `tsconfig.json`, `vitest.config.ts`. All packages you need are already installed. A real need for a shared change gets its own PR with the `shared-change` label, agreed by all four teammates.
4. **Do not open a PR until all three are true:**
   - `npm run verify -- <issue number>` ends with "All automatic checks passed".
   - Every manual step in the issue has been done.
   - Your human has tried it in a browser or on a phone and has told you, in their own words, that it works. Ask them, then wait. Silence is not a yes.
5. **Do not cheat the checks.** No skipped tests, no special cases that only satisfy a test, no typed-in results, no claiming you tested something you did not. The automatic check on Vercel runs the original tests from `main`, so it will show. If a test looks wrong, say so and stop.
6. **Be honest in the product.** Anything simulated is labelled "Demo data". Never invent accuracy numbers, and call cost figures estimates.
7. **Camera photos never leave the phone.** Do not upload or log them.
8. **No secrets in the repo.** Nothing here needs an API key.

## How to work

```bash
git fetch origin && git switch -c issue-5-speed-breakers origin/main
npm install
npm run dev                 # website on http://localhost:5173, API on :8787
npm run verify -- 5         # all automatic checks for issue 5
```

Then ask your human to test. Give them the exact address and the steps from the issue. After they confirm:

```bash
git push -u origin issue-5-speed-breakers
gh pr create --fill
```

Fill in every line of the PR template. Another teammate reviews and merges.

## Where things live

| Folder | What it does | Issue | Owner |
| --- | --- | --- | --- |
| `apps/api/`, `packages/core/src/fusion/` | Receives rides, compares the two sensors, stores, sends live updates | #1 | Yash |
| `apps/web/src/features/map/` | Map, Fix first list, budget slider | #2 | Yash |
| `apps/web/src/features/ride/` | Recording, offline queue, replay | #3 | Yash |
| `apps/web/src/features/vision/`, `ml/export/` | Pothole model running on the phone | #4 | Tanmay |
| `packages/core/src/vibration/` | Pothole, speed breaker or hand movement? | #5 | Tanmay |
| `packages/core/src/planner/` | Budget, contractor warranty, cost of waiting | #6 | Tanmay |
| `apps/web/src/features/home/` | Home screen and QR code | #7 | Abhishek |
| `apps/web/src/features/workorder/` | Printable work order, English and Marathi | #8 | Abhishek |
| `ml/evaluation/` | Measures how good the model really is | #9 | Siddhesh |
| `docs/testing/`, `docs/submission/`, `README.md` | Full test and submission | #10 | Siddhesh |
| `packages/core/src/contracts.ts`, `scoring/`, `apps/web/src/app/`, `apps/web/src/lib/` | Shared by everyone | none | Everyone agrees |

Unfinished parts are stubs marked `STUB, issue #N`. They return safe empty answers, so your part works before the others are merged. Keep the exported names and types of your stub exactly as they are.

## Code style

- TypeScript, strict. No `any`, no `@ts-ignore`.
- Put logic in plain functions and test them. Keep React components thin.
- Reuse `ScoreStone`, the CSS variables in `theme.css`, `loadRoad`, `sendRide` and `listenLive`. Do not write a second version.
- Buttons are at least 52 px tall. Everything must work at 360 px wide, with a keyboard, and in bright sunlight (strong contrast).
- Show rupees with `toLocaleString('en-IN')`.
- Use the simplest thing that passes. Do not add features the issue does not ask for.

More detail: [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) and [docs/PLAN.md](docs/PLAN.md).
