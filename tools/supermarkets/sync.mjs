// Reads store catalogs and uploads them to the sync-products edge function.
//
//   node --env-file=.env tools/supermarkets/sync.mjs mercadona mas aldi
//     --dry-run    read only, upload nothing
//     --pages N    read only N evenly spread categories (implies --dry-run)
//     --cached     upload the last catalogs saved in out/ instead of reading the stores
//
// Env: SYNC_TOKEN, VITE_SUPABASE_URL, MERCADONA_WH (warehouse, default svq1).
// Logs counts only: it also runs in a public repo.
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { parseArgs } from "node:util";
import { sleep } from "./lib.mjs";
import { readAldi } from "./aldi.mjs";
import { readMas } from "./mas.mjs";
import { readMercadona } from "./mercadona.mjs";

const BATCH = 400;
const READERS = {
  mercadona: (pages) => readMercadona({ warehouse: process.env.MERCADONA_WH || "svq1", pages }),
  mas: (pages) => readMas({ pages }),
  aldi: (pages) => readAldi({ pages }),
};

const { values: opts, positionals: stores } = parseArgs({
  allowPositionals: true,
  options: { "dry-run": { type: "boolean" }, cached: { type: "boolean" }, pages: { type: "string" } },
});
const unknown = stores.filter((s) => !READERS[s]);
if (!stores.length || unknown.length) {
  console.error(`Usage: sync.mjs <${Object.keys(READERS).join("|")}>... [--dry-run] [--pages N] [--cached]`);
  process.exit(2);
}
const pages = opts.pages ? Number(opts.pages) : Infinity;
const upload = !opts["dry-run"] && pages === Infinity;
const { SYNC_TOKEN, VITE_SUPABASE_URL } = process.env;
if (upload && !(SYNC_TOKEN && VITE_SUPABASE_URL)) {
  console.error("SYNC_TOKEN and VITE_SUPABASE_URL are required to upload (or use --dry-run)");
  process.exit(2);
}

async function post(body) {
  for (let attempt = 0; ; attempt++) {
    let failure;
    try {
      const res = await fetch(`${VITE_SUPABASE_URL}/functions/v1/sync-products`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-sync-token": SYNC_TOKEN },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(30_000),
      });
      if (res.ok) return await res.json();
      failure = new Error(`sync-products answered ${res.status}: ${(await res.text()).slice(0, 200)}`);
      if (res.status < 500) attempt = Infinity;
    } catch (err) {
      failure = err;
    }
    if (attempt >= 2) throw failure;
    await sleep(2000 * (attempt + 1));
  }
}

async function sync(store) {
  const file = new URL(`./out/${store}.json`, import.meta.url);
  const syncedAt = new Date().toISOString();
  // Nothing is uploaded until the whole catalog was read, so a failed read changes nothing.
  const result = opts.cached ? JSON.parse(await readFile(file, "utf8")) : await READERS[store](pages);
  const { products, truncated } = result;
  const withUnit = products.filter((p) => p.unitPrice).length;
  console.log(`${store}: read ${products.length} products (${withUnit} with unit price, ${truncated.length} partial categories)`);
  if (!products.length) throw new Error("empty catalog");
  if (pages === Infinity && !opts.cached) {
    await mkdir(new URL("./out/", import.meta.url), { recursive: true });
    await writeFile(file, JSON.stringify(result));
  }
  if (!upload) return;

  let skipped = 0;
  for (let i = 0; i < products.length; i += BATCH) {
    skipped += (await post({ action: "products", store, syncedAt, products: products.slice(i, i + BATCH) })).skipped;
  }
  const { count } = await post({ action: "finish", store, syncedAt });
  console.log(`${store}: ${count} products live, ${skipped} skipped`);
}

const outcomes = await Promise.allSettled(stores.map(sync));
outcomes.forEach((o, i) => {
  if (o.status === "rejected") console.error(`${stores[i]}: FAILED - ${o.reason.message}`);
});
if (outcomes.some((o) => o.status === "rejected")) process.exitCode = 1;
