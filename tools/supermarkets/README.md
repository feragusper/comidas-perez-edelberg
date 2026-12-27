# Supermarket price sync

Reads store catalogs (name, photo, price, price per kg/l/unit) and uploads them to the
`products` table through the `sync-products` edge function. The app only reads that table.

| Store | Runs on | When |
|---|---|---|
| Mercadona, Aldi | GitHub Actions (`sync-prices.yml`) | Every night |
| Supermercados MAS | The Mac (`install-mac.sh`) | Mondays 10:00 |

MAS answers 403 to GitHub's servers. The sync does not work around blocks, and it follows the
MAS `robots.txt`: no search and no `?p=` pages, so categories over 48 products are partial.

## Setup

1. Apply the `supermarket_products` migration and deploy `sync-products` (ask Lovable).
2. Create a random token and save the same value as `SYNC_TOKEN` in the Lovable Cloud secrets
   and in the GitHub Actions secrets.
3. Run the "Sync supermarket prices" workflow once by hand.
4. On the Mac: `./tools/supermarkets/install-mac.sh` (asks for the token, `--uninstall` removes it).

Mercadona's catalog depends on the warehouse: set the `MERCADONA_WH` secret to change it
(default `svq1`, Sevilla).

## Safety

Nothing is uploaded until a catalog was read in full. Old products are deleted only at the end,
and only if the new catalog has at least half as many products as the previous one.

## Adding a store

Write a reader returning `{ products, pages, truncated }`, then register it in `sync.mjs`,
`STORES` in `supabase/functions/sync-products/handler.ts`, and `src/lib/stores.ts` (with a logo in `public/stores/`). Map its
categories to the shared aisles in `src/lib/departments.ts`; unmapped ones only show up in search.

The edge function rejects unknown stores, so redeploy `sync-products` before the first sync.

Tests: `node --test tools/supermarkets/lib.test.mjs`
