# Putting it online

Two free services. Do them in this order, because the website needs the server's address.

| Part | Host | What runs there |
| --- | --- | --- |
| Server (API, database, live updates) | Cloudflare Workers, free plan | One Durable Object with its own SQLite |
| Website (screens and model files) | Vercel | Static files only, no functions |

## 1. Server on Cloudflare

```bash
npx wrangler login
```

```bash
npm run deploy:api
```

It prints an address like `https://sadaksetu-api.<your-name>.workers.dev`. Open it with `/api/health` at the end. You should see `{"ok":true}`.

## 2. Website on Vercel

1. On [vercel.com](https://vercel.com/new), import this GitHub repository. Leave the root directory as it is; `vercel.json` has the settings.
2. Add an environment variable `VITE_API_URL` with the Cloudflare address.
3. Deploy. If you change the variable later, deploy again.

Open `/map` on the Vercel address. It should say **Demo data**. If it says **Offline demo data**, the variable is wrong or the server is down.

## Free limits that matter

Cloudflare's free plan allows [100,000 requests a day](https://developers.cloudflare.com/durable-objects/platform/pricing/), with daily limits on running time and database reads and writes. A demo uses a tiny part. The limits reset at 5:30 AM IST.

To test the Cloudflare version on your laptop, without an account: `npm run dev:cf -w apps/api`.

## Custom domain

The site also runs at https://sadak-setu.duckdns.org. To set up a DuckDNS name: `vercel domains add <name> <project>`, put Vercel's IP address in the "current ip" box on duckdns.org, then run `vercel certs issue <name>` if the browser still says "Not secure". DuckDNS can be slow to get a certificate.

## On your own server, with Docker

One container runs the website and the API together. Nothing else is needed.

```bash
docker build -t sadaksetu .
```

```bash
docker run -p 8787:8787 -v sadaksetu:/data sadaksetu
```

Open http://localhost:8787. Rides are kept in the `sadaksetu` volume. Phone sensors need HTTPS, so put it behind an HTTPS address for real rides.
