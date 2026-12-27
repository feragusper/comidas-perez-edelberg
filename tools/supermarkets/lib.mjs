// Shared helpers: polite HTTP and unit-price normalization.

const USER_AGENT = "meal-planner-price-sync/1.0";
const TIMEOUT_MS = 30_000;

export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/** Raised when a store refuses us. We stop there: the sync never works around a block. */
export class BlockedError extends Error {}

export async function get(url, { retries = 2 } = {}) {
  for (let attempt = 0; ; attempt++) {
    let res;
    try {
      res = await fetch(url, {
        headers: { "User-Agent": USER_AGENT, "Accept-Language": "es-ES" },
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });
    } catch (err) {
      if (attempt >= retries) throw err;
      await sleep(2000 * (attempt + 1));
      continue;
    }
    if (res.ok) return res;
    if ([401, 403, 429].includes(res.status)) throw new BlockedError(`HTTP ${res.status} on ${url}`);
    if (res.status < 500 || attempt >= retries) throw new Error(`HTTP ${res.status} on ${url}`);
    await sleep(2000 * (attempt + 1));
  }
}

/** At most n items, evenly spread, so a short run still touches every section of a store. */
export function sample(items, n) {
  if (items.length <= n) return items;
  return Array.from({ length: n }, (_, i) => items[Math.floor((i * items.length) / n)]);
}

export function normalize(s) {
  return s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

const UNITS = {
  kg: ["kg", 1], kgr: ["kg", 1], kilo: ["kg", 1], kilogramo: ["kg", 1], g: ["kg", 1000], gr: ["kg", 1000], gramo: ["kg", 1000],
  "100 g": ["kg", 10], "100 gr": ["kg", 10],
  l: ["l", 1], litro: ["l", 1], ml: ["l", 1000], "100 ml": ["l", 10],
  ud: ["ud", 1], und: ["ud", 1], unidad: ["ud", 1], u: ["ud", 1],
  dc: ["ud", 1 / 12], dz: ["ud", 1 / 12], doce: ["ud", 1 / 12], docena: ["ud", 1 / 12],
};

/** Converts "price per <unit>" to price per kg / l / ud, or null when the unit is unknown. */
export function unitPrice(price, unit) {
  const key = normalize(unit ?? "").replace(/(\d)([a-z])/, "$1 $2");
  const hit = UNITS[key] ?? UNITS[key.replace(/(es|s)$/, "")] ?? UNITS[key.replace(/s$/, "")];
  if (!hit || !Number.isFinite(price)) return null;
  return { price: Math.round(price * hit[1] * 1000) / 1000, unit: hit[0] };
}

export const parseEuro = (s) => Number(s.replace(/\./g, "").replace(",", "."));
