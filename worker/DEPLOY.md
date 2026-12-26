# Deploy the vigil-pass order

Do not deploy from the preview agent. After review, publish in this order.

1. Apply the D1 migration to the existing `juicewrldstomb-db` database:

```bash
cd worker
npx wrangler d1 execute juicewrldstomb-db --remote --file=./migrations/0002_vigil_completions.sql
```

2. Deploy the updated worker. Keep the existing `DAILY_SALT` secret. Do not replace it.

```bash
npx wrangler deploy
```

3. Confirm `GET https://juicewrldstomb-api.leoyuan001.workers.dev/api/health` still returns ok.

4. Only after the worker is live, publish the site. The vigil pass calls `POST /api/vigil` when the pass is first shown. If the worker is still the old version, the pass shows an unknown order instead of calling every visitor number 1.

Country lighting (`/api/stats` and `/api/light`) is unchanged. The new table stores a salted hash of a browser visitor id. It does not store raw IP addresses.

`ALLOWED_ORIGINS` includes both `https://leoyuan001.github.io` and `https://juicewrldstomb.leoyuan001.workers.dev`.
