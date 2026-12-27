# Deploy the vigil-pass order

Do not deploy from the preview agent. After review, publish in this order.

1. Apply the D1 migrations to the existing `juicewrldstomb-db` database:

```bash
cd worker
npx wrangler d1 execute juicewrldstomb-db --remote --file=./migrations/0002_vigil_completions.sql
npx wrangler d1 execute juicewrldstomb-db --remote --file=./migrations/0003_vigil_country.sql
```

`0003_vigil_country.sql` adds a nullable `country` column. Existing vigil rows keep `NULL`. The worker also adds the column on startup if it is missing.

2. Deploy the updated worker. Keep the existing `DAILY_SALT` secret. Do not replace it.

```bash
npx wrangler deploy
```

3. Confirm `GET https://juicewrldstomb-api.leoyuan001.workers.dev/api/health` still returns ok.

4. Only after the worker is live, publish the site. The vigil pass calls `POST /api/vigil` when the pass is first shown. If the worker is still the old version, the pass shows an unknown order instead of calling every visitor number 1.

`POST /api/vigil` now records a country light with the same daily IP dedup as `POST /api/light`, so claiming the pass lights the visitor country once per UTC day. The vigil table stores a salted hash of a browser visitor id and an optional country code. It does not store raw IP addresses.

`ALLOWED_ORIGINS` includes both `https://leoyuan001.github.io` and `https://juicewrldstomb.leoyuan001.workers.dev`.
