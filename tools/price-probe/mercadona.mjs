// Mercadona: internal JSON used by tienda.mercadona.es. Catalog and prices depend on the warehouse.
import { get, sample, sleep, unitPrice, normalize } from "./lib.mjs";

const API = "https://tienda.mercadona.es/api";
const NON_FOOD = /mascota|bebe|cabello|facial|corporal|maquillaje|limpieza|fitoterapia|parafarmacia/;

export function parseCategory(json) {
  return (json.categories ?? []).flatMap((sub) =>
    (sub.products ?? []).map((p) => {
      const pi = p.price_instructions;
      return {
        store: "mercadona",
        id: p.id,
        name: p.display_name,
        category: `${json.name} ${sub.name}`,
        image: p.thumbnail,
        url: p.share_url,
        price: Number(pi.unit_price),
        unitPrice: unitPrice(Number(pi.reference_price), pi.reference_format),
        rawUnit: pi.reference_format,
      };
    }),
  );
}

export async function readMercadona({ warehouse, pages = Infinity, delayMs = 400 }) {
  const query = `?lang=es&wh=${warehouse}`;
  const tree = await (await get(`${API}/categories/${query}`)).json();
  const food = tree.results.filter((c) => !NON_FOOD.test(normalize(c.name)));
  const cats = sample(food.flatMap((c) => c.categories), pages);
  const byId = new Map();
  for (const c of cats) {
    await sleep(delayMs);
    const json = await (await get(`${API}/categories/${c.id}/${query}`)).json();
    for (const p of parseCategory(json)) byId.set(p.id, p);
  }
  return { products: [...byId.values()], pages: cats.length, truncated: [] };
}
