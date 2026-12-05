# Deployment — Netlify frontend + Render API

Nonfiction AI Studio is a Vite frontend plus a long-running Express API. Production deployment keeps those responsibilities separate:

- **Netlify** serves the Vite frontend.
- **Render** runs the Express API.
- Netlify proxies browser requests under `/api/*` to the Render service, so the existing frontend code continues to use same-origin `/api` URLs.

## Why the API is not deployed as a Netlify Function

Reference-PDF analysis intentionally accepts large temporary base64 JSON payloads. The API is configured with an 80 MB JSON limit. A long-running Node service is therefore retained for the API instead of moving these endpoints into request-size-limited serverless functions.

## Render API

The repository includes `render.yaml`.

Create a Render Blueprint from this repository and configure at least one AI provider secret:

- `OPENROUTER_API_KEY`
- `GROQ_API_KEY`
- `SAMBANOVA_API_KEY`

Optional secrets:

- `RAINFOREST_API_KEY`
- `SCALE_SERP_API_KEY`
- `DATABASE_URL`

Do not set `PORT`; Render supplies it automatically.

After deployment, verify:

```text
https://<render-service-host>/health
```

Expected response includes `"status":"ok"`.

## Netlify frontend

The repository includes `netlify.toml`.

Netlify settings are:

- Base directory: repository root
- Build command: defined by `netlify.toml`
- Publish directory: `artifacts/nonfiction-studio/dist/public`
- Node: 24
- pnpm: 10.26.1

Before the first production deploy, add this Netlify environment variable:

```text
API_PROXY_TARGET=https://<render-service-host>
```

Do not include a trailing slash.

The build creates `_redirects` inside the publish directory with:

1. a `/api/*` proxy to the Render API;
2. an SPA fallback to `/index.html` for client-side routes such as `/dashboard`.

## Production smoke test

After both services are live:

1. Open the Netlify site.
2. Open Create Book / Dashboard.
3. Open the provider selector and refresh provider status.
4. Run one small AI generation.
5. Run Final Production Check.
6. Download a PDF.
7. Open a client-side route directly in a fresh tab and confirm it does not return 404.

If the frontend builds but API features fail, check `API_PROXY_TARGET` first and confirm the Render `/health` endpoint is reachable.
