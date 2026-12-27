// Aldi: category pages are Next.js documents that carry their full product list as JSON.
import { get, sample, sleep, unitPrice } from "./lib.mjs";

const BASE = "https://www.aldi.es";
const SKIP = ["marcas", "bazar", "juguetes"];
// Campaign pages repeat regular products: read last, so a product keeps its regular category.
const SEASONAL = ["gourmet", "dulces-de-navidad", "verano"];

// The originals weigh several MB each; this is the size the store itself uses in listings.
const THUMB = "?quality=80&format=webply&width=360&height=360&fit=bounds&canvas=360%2C360";

const top = (path) => path.split("/")[0];

/** Leaf category paths, regular ones first. */
export function leafCategories(sitemapXml) {
  const paths = [...sitemapXml.matchAll(/<loc>[^<]*\/productos\/([^<]+)\.html<\/loc>/g)]
    .map((m) => m[1])
    .filter((p) => !SKIP.includes(top(p)));
  return paths
    .filter((p) => !paths.some((other) => other.startsWith(`${p}/`)))
    .sort((a, b) => Number(SEASONAL.includes(top(a))) - Number(SEASONAL.includes(top(b))));
}

/** Price per kg / l / ud: the published one, or worked out from the pack ("1 l unidad", "pack de 8 x 125 g"). */
function perUnit({ currentPrice, salesUnit }) {
  const base = currentPrice.basePrice?.[0];
  // Aldi also uses scales of its own ("lavado", "cápsula"): those fall back to the pack.
  const published = base && unitPrice(base.basePriceValue, base.basePriceScale);
  if (published) return published;
  const size = salesUnit ?? "";
  if (/^precio kg/i.test(size)) return unitPrice(currentPrice.priceValue, "kg");
  const pack = size.match(/^(?:pack de )?(?:(\d+)\s*x\s*)?([\d.,]+)\s*(kg|g|l|ml|uds?|unidad(?:es)?|cápsulas|bolsitas|toallitas|lavados)\b/i);
  if (!pack) return null;
  const amount = Number(pack[1] ?? 1) * Number(pack[2].replace(",", "."));
  const counted = /^(cápsulas|bolsitas|toallitas|lavados)$/i.test(pack[3]);
  return unitPrice(currentPrice.priceValue / amount, counted ? "ud" : pack[3]);
}

export function parsePage(html, category) {
  const json = html.match(/<script id="__NEXT_DATA__"[^>]*>(.*?)<\/script>/s)?.[1];
  if (!json) throw new Error(`no product data on ${category}`);
  const indexes = Object.values(JSON.parse(json).props?.pageProps?.algoliaState?.initialResults ?? {});
  const results = indexes.flatMap((i) => i.results ?? []);
  const products = results
    .flatMap((r) => r.hits ?? [])
    .filter((h) => h.currentPrice?.priceValue > 0 && !h.isRecall && !h.isComingSoon)
    .map((h) => {
      const size = (h.salesUnit ?? "").replace(/\s*unidad$/i, "").replace(/^precio kg.*/i, "a granel").trim();
      const image = h.assets?.find((a) => a.type === "primary")?.url;
      return {
        id: h.objectID,
        name: [[h.name, h.brandName?.replace(/[®™]/g, "").trim()].filter(Boolean).join(" "), size].filter(Boolean).join(", "),
        category,
        image: image ? encodeURI(decodeURI(image)) + THUMB : null,
        url: `${BASE}/producto/${h.productSlug}.html`,
        price: h.currentPrice.priceValue,
        unitPrice: perUnit(h),
      };
    });
  return { products, partial: results.some((r) => r.nbHits > (r.hits?.length ?? 0)) };
}

export async function readAldi({ pages = Infinity, delayMs = 1000 }) {
  const xml = await (await get(`${BASE}/sitemaps/.aldi-nord-sitemap-pages.xml`)).text();
  const leaves = sample(leafCategories(xml), pages);
  const byId = new Map();
  const truncated = [];
  for (const path of leaves) {
    await sleep(delayMs);
    const { products, partial } = parsePage(await (await get(`${BASE}/productos/${path}.html`)).text(), path);
    if (partial) truncated.push(path);
    for (const p of products) if (!byId.has(p.id)) byId.set(p.id, p);
  }
  return { products: [...byId.values()], pages: leaves.length, truncated };
}
