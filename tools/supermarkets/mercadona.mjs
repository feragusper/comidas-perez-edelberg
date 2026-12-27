// Mercadona: internal JSON used by tienda.mercadona.es. Catalog and prices depend on the warehouse.
import { get, sample, sleep, unitPrice } from "./lib.mjs";

const API = "https://tienda.mercadona.es/api";

export function parseCategory(json) {
  return (json.categories ?? []).flatMap((sub) =>
    (sub.products ?? []).map((p) => {
      const pi = p.price_instructions;
      return {
        id: p.id,
        name: p.display_name,
        category: `${json.name} ${sub.name}`,
        image: p.thumbnail,
        url: p.share_url,
        price: Number(pi.unit_price),
        unitPrice: unitPrice(Number(pi.reference_price), pi.reference_format),
      };
    }),
  );
}

export async function readMercadona({ warehouse, pages = Infinity, delayMs = 400 }) {
  const query = `?lang=es&wh=${warehouse}`;
  const tree = await (await get(`${API}/categories/${query}`)).json();
  const cats = sample(tree.results.flatMap((c) => c.categories), pages);
  const byId = new Map();
  for (const c of cats) {
    await sleep(delayMs);
    const json = await (await get(`${API}/categories/${c.id}/${query}`)).json();
    for (const p of parseCategory(json)) byId.set(p.id, p);
  }
  return { products: [...byId.values()], pages: cats.length, truncated: [] };
}
