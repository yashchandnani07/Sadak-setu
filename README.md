# SadakSetu

**Every ride becomes a road check.**

Roads in our cities are repaired by who complains loudest, not by which road is worst. SadakSetu uses a phone on a bus to find damaged roads, and tells the city which one to fix first.

1. **See and feel.** The camera spots a pothole. The motion sensor feels the jolt. When both agree, it is confirmed.
2. **Score.** Every 100 metres gets a score from 0 to 100, with a reason in plain words.
3. **Decide.** Enter a budget and get the best set of repairs, including the ones a contractor must do for free.

The model runs on the phone. Photos are never uploaded.

DEMO VIDEO : https://drive.google.com/file/d/1Z5KxvDFzmY2R8R0IJx1SpsEGAtNu6jmA/view?usp=drivesdk

> **Status:** in progress for Incursion 2027. The shared base works today. Features are being added in [the issues](https://github.com/yashchandnani07/Sadak-setu/issues). Road damage, contractors and costs in the demo are simulated.

## Run it

You need [Node.js](https://nodejs.org) 22.13 or newer. No keys, no database to install.

```bash
git clone https://github.com/yashchandnani07/Sadak-setu.git
cd Sadak-setu
npm install
npm run dev
```

Open http://localhost:5173.

To run the whole app in one process on http://localhost:8787:

```bash
npm run build
npm start
```

**On a phone:** sensors need HTTPS, so use the live link. For an Android phone on a USB cable, open `chrome://inspect` on the laptop, forward port 5173, and open `localhost:5173` on the phone.

Hosting: website on Vercel, server on Cloudflare. See [how to deploy](docs/DEPLOY.md).

## Built with

React, Vite, MapLibre, ONNX Runtime Web, Hono, SQLite, TypeScript. See [Architecture](docs/ARCHITECTURE.md).

## Team

Yash, Tanmay, Abhishek, Siddhesh. Working on the code? Start with [AGENTS.md](AGENTS.md) and [the plan](docs/PLAN.md).

## Credits

Jolt detection is ported from [Dear Gormint](https://github.com/Pankajtanwarbanna/dear-gormint) by Pankaj Tanwar (MIT). Map data © OpenStreetMap contributors. Details in [Third-party notices](THIRD_PARTY_NOTICES.md).
