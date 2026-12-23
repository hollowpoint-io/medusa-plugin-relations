# @hollowpoint/medusa-plugin-relations

Directed product relations (`complementary`, `cross_sell`, `related`, `banned`, and `newer_version` successor) and a curated recommendation feed for [Medusa](https://medusajs.com) v2.

Authored by Billy Mahmood. Maintained by [Hollowpoint](https://hollowpoint.io). MIT licensed.

## Install

```bash
npm install @hollowpoint/medusa-plugin-relations
```

```ts
// medusa-config.ts
module.exports = defineConfig({
  plugins: [
    "@hollowpoint/medusa-plugin-relations",
  ],
})
```

Then run migrations:

```bash
npx medusa db:migrate
```

Built and tested against Medusa `>=2.17 <3`.

### Medusa Admin Vite Dedupe (npm 10+)

If your Medusa host uses npm 10+ and Admin plugin pages throw `No QueryClient set`, add `resolve.dedupe` under `admin.vite` in `medusa-config.ts` so Vite shares `@medusajs/dashboard`'s single React Query context:

```ts
admin: {
  vite: () => ({
    resolve: {
      dedupe: [
        "react",
        "react-dom",
        "react-router",
        "react-router-dom",
        "@tanstack/react-query",
        "@tanstack/query-core",
      ],
    },
  }),
},
```

## What you get

- **Product detail Admin widget** — manage `complementary`, `cross_sell`, `related`, `banned` (always excluded from feeds), and `newer_version` (discontinued → successor replacement!) directly on each product
- **Deterministic recommendation feed** (`GET /store/products/:id/recommendations`) — accumulates `complementary` → `cross_sell` → `related`, excludes `banned` targets, and returns published products only
- **Discontinued / Successor support** — use `newer_version` to point discontinued or out-of-production SKUs cleanly to their replacement product on PDPs
- **Optional RBAC synergy** — integrates with `@hollowpoint/medusa-plugin-staff-permissions` when present, works standalone otherwise
- **Fail-soft read-through cache** — five-minute cache with instant invalidation on Admin writes

## Storefront

```ts
const res = await fetch(
  `${process.env.MEDUSA_BACKEND_URL}/store/products/${productId}/recommendations?limit=8`,
  {
    headers: {
      "x-publishable-api-key": process.env.NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY!,
    },
    next: { revalidate: 300 },
  }
)
const { recommendations } = await res.json()
```

Pass `?type=newer_version` (or `complementary`, `cross_sell`, `related`) to query a single relation group.

## API

| Method | Path | Notes |
|---|---|---|
| `GET` / `POST` / `DELETE` | `/admin/products/:id/relations` | Read, replace, or delete directed product relations |
| `GET` | `/store/products/:id/recommendations` | Curated recommendation feed (`?limit=&type=`) |

## Develop

```bash
npm install
npm run leak-scan
npm run lint
npm test
npm run build
```

Need a Medusa v2 build or Shopify migration? [Hollowpoint](https://hollowpoint.io) builds Medusa storefronts and plugins.
