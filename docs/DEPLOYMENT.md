# Deployment — Netlify frontend + Render API

Nonfiction AI Studio is a Vite frontend plus a long-running Express API. Production deployment keeps those responsibilities separate:

- **Netlify** serves the Vite frontend.
- **Render** runs the Express API.
- The browser calls the Render API directly through `VITE_API_BASE_URL`.
- Local development remains unchanged: with `VITE_API_BASE_URL` unset, Vite proxies `/api` to `http://localhost:8080`.

## Why production API traffic goes directly to Render

Reference-PDF analysis intentionally allows PDFs up to 50 MB and converts them to temporary base64 JSON before sending them to the API. The Express server therefore permits a much larger request body than a typical serverless endpoint.

The production browser does **not** send API requests through Netlify Functions or Netlify proxy rewrites. This avoids serverless payload limits and the Netlify proxy timeout while preserving the existing large-reference workflow.

The API already enables CORS, so the Netlify frontend can call the public HTTPS Render service directly.

## Render API

The repository includes `render.yaml` with:

- service type: web,
- runtime: Node,
- Node 24.22.1,
- health check: `/health`,
- free compute plan,
- deploy after GitHub CI checks pass,
- API build/start commands scoped to `@workspace/api-server`.

Create the service from the repository Blueprint and configure at least one AI provider secret:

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

Expected JSON includes:

```json
{"status":"ok"}
```

## Netlify frontend

The repository includes `netlify.toml`.

Netlify settings are:

- base directory: repository root,
- build command: `pnpm --filter @workspace/nonfiction-studio run build`,
- publish directory: `artifacts/nonfiction-studio/dist/public`,
- Node: 24,
- SPA fallback: `/* -> /index.html` with status 200.

Before the first production build, add this Netlify environment variable:

```text
VITE_API_BASE_URL=https://<render-service-host>
```

Do not include a trailing slash.

Vite embeds `VITE_API_BASE_URL` during the build. The frontend bootstrap then redirects only relative `/api` fetches to that origin. Other browser fetches are unchanged.

## Production smoke test

After both services are live:

1. Open the Netlify site.
2. Open Create Book / Dashboard.
3. Open the provider selector and refresh provider status.
4. Run one small AI generation.
5. Upload a small reference PDF and confirm analysis succeeds.
6. Run Final Production Check.
7. Download a PDF.
8. Open `/dashboard` directly in a fresh tab and confirm the SPA fallback loads instead of returning 404.

If the frontend loads but API features fail:

1. verify the Render `/health` endpoint;
2. confirm Netlify has the correct `VITE_API_BASE_URL`;
3. trigger a new Netlify deploy after changing that variable, because Vite variables are build-time values.
