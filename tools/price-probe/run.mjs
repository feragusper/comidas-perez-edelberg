// Usage: node tools/price-probe/run.mjs [--pages N | --cached]
//   --pages N  read N evenly spread categories per store (about a minute with 45); saves nothing
//   --cached   redo the matching over the last full run, without touching the network
// Env: MERCADONA_WH (default svq1). A full run (~6 min) writes out/ (git-ignored).
import { mkdir, readFile, writeFile, appendFile } from "node:fs/promises";
import { candidates, BlockedError } from "./lib.mjs";
import { readMercadona } from "./mercadona.mjs";
import { readMas } from "./mas.mjs";
import { INGREDIENTS } from "./ingredients.mjs";

const cached = process.argv.includes("--cached");
const pagesArg = process.argv.indexOf("--pages");
const pages = pagesArg > 0 ? Number(process.argv[pagesArg + 1]) : Infinity;
const full = pages === Infinity;
const out = new URL("./out/", import.meta.url);
await mkdir(out, { recursive: true });

const stores = {
  mercadona: () => readMercadona({ warehouse: process.env.MERCADONA_WH || "svq1", pages }),
  mas: () => readMas({ pages }),
};

const results = await Promise.all(
  Object.entries(stores).map(async ([store, read]) => {
    const start = Date.now();
    try {
      const file = new URL(`${store}.json`, out);
      const r = cached ? JSON.parse(await readFile(file, "utf8")) : await read();
      const seconds = Math.round((Date.now() - start) / 1000);
      if (full && !cached) await writeFile(file, JSON.stringify(r, null, 1));
      return { store, seconds, status: r.products.length ? "ok" : "empty", ...r };
    } catch (err) {
      const status = err instanceof BlockedError ? "blocked" : "failed";
      return { store, status, error: err.message, products: [], pages: 0, truncated: [], seconds: Math.round((Date.now() - start) / 1000) };
    }
  }),
);

const matches = INGREDIENTS.map((ingredient) => ({
  ingredient,
  ...Object.fromEntries(results.map((r) => [r.store, candidates(ingredient, r.products)])),
}));
if (full) await writeFile(new URL("matches.json", out), JSON.stringify(matches, null, 1));

// Counts only: this runs in a public repo, so catalogs never reach logs or artifacts.
const pct = (n, total) => (total ? `${Math.round((100 * n) / total)}%` : "-");
const lines = [
  "| Store | Status | Pages | Products | Price | Unit price | Photo | Truncated | Ingredients with candidates | Seconds |",
  "|---|---|---|---|---|---|---|---|---|---|",
  ...results.map((r) => {
    const n = r.products.length;
    const count = (f) => pct(r.products.filter(f).length, n);
    return `| ${r.store} | ${r.status}${r.error ? ` (${r.error})` : ""} | ${r.pages} | ${n} | ${count((p) => p.price > 0)} | ${count((p) => p.unitPrice)} | ${count((p) => p.image?.startsWith("https://"))} | ${r.truncated.length} | ${matches.filter((m) => m[r.store].length).length}/${INGREDIENTS.length} | ${r.seconds} |`;
  }),
].join("\n");
console.log(lines);
if (process.env.GITHUB_STEP_SUMMARY) await appendFile(process.env.GITHUB_STEP_SUMMARY, `${lines}\n`);
if (results.some((r) => r.status !== "ok")) process.exitCode = 1;
