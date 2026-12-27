// Supermercados MAS: server-rendered category pages, discovered through the sitemap.
// robots.txt disallows the search and any "?" URL, so only the first page (48 items) of
// each leaf category is read. Leaves that have more pages are reported as truncated.
import { get, sample, sleep, unitPrice, parseEuro } from "./lib.mjs";

const BASE = "https://www.supermercadosmas.com";
const TOP_LEVEL = [
  "frutas", "verduras-hortalizas", "carnes-aves", "pescados-mariscos", "charcuteria-quesos",
  "panaderia-bolleria-pasteleria", "alimentacion", "lacteos-sustitutivos", "congelados-helados",
  "bebidas", "bebe", "drogueria-limpieza", "hogar", "belleza-higiene", "parafarmacia", "mascotas",
];

const ENTITIES = { amp: "&", quot: '"', apos: "'", lt: "<", gt: ">", nbsp: " " };
const decode = (s) =>
  s
    .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(Number(d)))
    .replace(/&([a-z]+);/g, (m, n) => ENTITIES[n] ?? m);

/** Leaf categories. Products also live in the sitemap, but always carry an image. */
export function leafCategories(sitemapXml) {
  const urls = [...sitemapXml.matchAll(/<url>(.*?)<\/url>/gs)]
    .filter(([, body]) => !body.includes("<image:image>"))
    .map(([, body]) => body.match(/<loc>([^<]+)/)?.[1])
    .filter((u) => u?.endsWith("/") && TOP_LEVEL.includes(u.slice(BASE.length + 1).split("/")[0]));
  return urls.filter((u) => !urls.some((other) => other !== u && other.startsWith(u)));
}

export function parsePage(html, category) {
  // Each card is a <form> carrying the product in data-* attributes.
  return html
    .split(/(?=data-sku=")/)
    .slice(1)
    .map((card) => {
      const attr = (name) => decode(card.match(new RegExp(`${name}="([^"]*)"`))?.[1] ?? "");
      const perUnit = card.match(/([\d.,]+)\s*€\s*<span[^>]*>\s*\/\s*([^<]+?)\s*<\/span>\s*<\/span><\/div>/);
      return {
        id: attr("data-sku"),
        name: attr("data-name"),
        category,
        image: attr("src"),
        url: attr("data-url"),
        price: Number(card.match(/data-price-amount="([\d.]+)"\s*data-price-type="finalPrice"/)?.[1] ?? NaN),
        unitPrice: perUnit ? unitPrice(parseEuro(perUnit[1]), perUnit[2]) : null,
      };
    })
    .filter((p) => p.id && p.name);
}

export async function readMas({ pages = Infinity, delayMs = 1000 }) {
  const leaves = sample(leafCategories(await (await get(`${BASE}/sitemap.xml`)).text()), pages);
  const byId = new Map();
  const truncated = [];
  const missing = [];
  for (const url of leaves) {
    await sleep(delayMs);
    const path = url.slice(BASE.length + 1, -1);
    let html;
    try {
      html = await (await get(url)).text();
    } catch (err) {
      // The sitemap may list retired categories.
      if (!/HTTP 404/.test(err.message)) throw err;
      missing.push(path);
      continue;
    }
    if (/[?&;]p=2\b/.test(html)) truncated.push(path);
    for (const p of parsePage(html, path)) byId.set(p.id, p);
  }
  return { products: [...byId.values()], pages: leaves.length, truncated, missing };
}
