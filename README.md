# @hollowpoint-io/medusa-plugin-relations

Directed product relations and a curated recommendation feed for Medusa v2.

Authored by Billy Mahmood. Maintained by Hollowpoint. MIT licensed.

## Distribution

This is a private Hollowpoint source package. It is not published to a public
registry. Its manifest has `private: true`, and `prepublishOnly` exits non-zero;
CI verifies that a normal `npm publish` command is rejected. Do not bypass the
guard with `npm publish --ignore-scripts`. Build the reviewed local tarball from
a pinned commit or tag:

    npm ci
    npm run leak-scan
    npm run lint
    npm test
    npm run build
    npm pack --ignore-scripts

Copy the resulting tarball into the target client's private repository, then
install it from the backend. Keeping the artifact under `vendor/hollowpoint/`
makes `npm ci` reproducible in that client's CI without exposing the source:

    cp hollowpoint-io-medusa-plugin-relations-0.1.2.tgz \
      <client-repo>/vendor/hollowpoint/
    cd <client-repo>/apps/backend
    npm install ../../vendor/hollowpoint/hollowpoint-io-medusa-plugin-relations-0.1.2.tgz

Register the plugin:

    plugins: [
      "@hollowpoint-io/medusa-plugin-relations",
    ]

Apply its migration:

    npx medusa db:migrate

Built and tested against Medusa 2.19. Supported range: Medusa 2.17 to 2.x and
Node 20.19+ or 22.12+.

Do not install a GitHub source archive. Medusa consumes the compiled
`.medusa/server` payload included in the reviewed tarball.

## What you get

- Product detail Admin widget for editing each relation group.
- GET, POST, DELETE /admin/products/:id/relations
- GET /store/products/:id/recommendations
- Relation types: complementary, cross_sell, related, banned, and
  newer_version.

All mutations use compensating Medusa workflows. Exact-list writes are
idempotent, remove stale edges, preserve target order, and reject duplicate or
self-referential targets.

## Recommendation contract

Use the configured Medusa SDK:

    const result = await sdk.client.fetch(
      "/store/products/" + productId + "/recommendations?limit=8"
    )

The default feed accumulates complementary, then cross_sell, then related
targets. Banned targets are always excluded. Pass type=related to restrict the
feed to one type. Only published products are returned.

The package intentionally has no dependency on merchandising, search, order
history, or synchronization modules. It uses a five-minute fail-soft
read-through cache; Admin writes invalidate the local instance immediately.

## Develop

    npm install
    npm run leak-scan
    npm run lint
    npm test
    npm run build
    npm pack --dry-run --ignore-scripts
