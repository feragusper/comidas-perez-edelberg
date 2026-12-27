import { normalizePantryName } from "@/hooks/usePantry";
import { aisleOf } from "@/lib/departments";

export interface Product {
  store: string;
  product_id: string;
  name: string;
  category: string;
  image_url: string | null;
  url: string | null;
  price: number;
  unit_price: number | null;
  unit: string | null;
}

export type ProductSort = "relevance" | "unitPrice" | "price";

export const MIN_QUERY_LENGTH = 3;

/** Cómo lo decimos en casa → cómo lo rotulan los súper de España. */
const SYNONYMS: Record<string, string[]> = {
  anana: ["piña"],
  arveja: ["guisante"],
  bacon: ["panceta"],
  banana: ["platano"],
  batata: ["boniato"],
  boniato: ["batata"],
  choclo: ["maiz"],
  durazno: ["melocoton"],
  frutilla: ["fresa"],
  manteca: ["mantequilla"],
  morron: ["pimiento"],
  palta: ["aguacate"],
  panceta: ["bacon"],
  papa: ["patata"],
  poroto: ["alubia"],
  ternera: ["vacuno", "añojo"],
  zapallito: ["calabacin"],
  zapallo: ["calabaza"],
};

const STOPWORDS = new Set(["de", "del", "la", "el", "los", "las", "con", "sin", "y", "en", "a", "al", "para", "un", "una"]);

/** Singular aproximado, para que "limones" encuentre "limón". */
export function stem(word: string): string {
  if (word.length > 4 && /[lrnzj]es$/.test(word)) return word.slice(0, -2);
  if (word.length > 3 && word.endsWith("s")) return word.slice(0, -1);
  return word;
}

export const tokenize = (s: string): string[] =>
  normalizePantryName(s).split(" ").filter((w) => w && !STOPWORDS.has(w)).map(stem);

/**
 * Formas alternativas de una búsqueda, cada una como lista de palabras.
 * "Bacon / Panceta" son dos alternativas, y los sinónimos suman más.
 */
export function queryAlternatives(query: string): string[][] {
  const out = new Map<string, string[]>();
  const add = (words: string[]) => {
    if (words.join("").length >= MIN_QUERY_LENGTH) out.set(words.join(" "), words);
  };
  for (const part of query.split("/")) {
    const words = tokenize(part);
    add(words);
    words.forEach((w, i) => {
      for (const synonym of SYNONYMS[w] ?? []) add([...words.slice(0, i), ...tokenize(synonym), ...words.slice(i + 1)]);
    });
  }
  return [...out.values()];
}

interface Match {
  score: number;
  /** El producto "es" lo buscado (leche entera), no solo lo menciona (chocolate con leche). */
  strong: boolean;
}

function matchOne(words: string[], name: string[], category: string[]): Match | null {
  const positions = words.map((w) => {
    const exact = name.indexOf(w);
    return exact >= 0 ? exact : name.findIndex((n) => n.startsWith(w));
  });
  if (positions.some((p) => p < 0)) return null;
  const exact = words.filter((w) => name.includes(w)).length / words.length;
  const inCategory = words.filter((w) => category.includes(w)).length / words.length;
  const strong = positions[0] === 0 && exact === 1;
  return {
    strong,
    score: (strong ? 5 : -positions[0]) + 6 * exact + 6 * inCategory - 0.4 * name.length,
  };
}

const byUnitPrice = (a: Product, b: Product) => (a.unit_price ?? Infinity) - (b.unit_price ?? Infinity) || 0;

/**
 * Alterna los súper respetando el orden dentro de cada uno, para que ninguno tape a los demás.
 */
export function interleaveStores(products: Product[]): Product[] {
  const seen = new Map<string, number>();
  return products
    .map((product) => {
      const position = seen.get(product.store) ?? 0;
      seen.set(product.store, position + 1);
      return { product, position };
    })
    .sort((a, b) => a.position - b.position)
    .map((m) => m.product);
}

/** Ordena productos ya filtrados (un pasillo, o los resultados comparables de una búsqueda). */
export function sortProducts(products: Product[], sort: ProductSort): Product[] {
  if (sort === "relevance") return interleaveStores(products);
  if (sort === "price") return [...products].sort((a, b) => a.price - b.price);
  // €/kg y €/l no se comparan entre sí: primero la unidad más común.
  const count = new Map<string | null, number>();
  for (const p of products) count.set(p.unit, (count.get(p.unit) ?? 0) + (p.unit ? 1 : 0));
  return [...products].sort(
    (a, b) =>
      count.get(b.unit)! - count.get(a.unit)! ||
      (a.unit ?? "~").localeCompare(b.unit ?? "~") ||
      byUnitPrice(a, b)
  );
}

/** Ordena los resultados. Por precio, solo compara productos que son lo buscado. */
export function rankProducts(query: string, products: Product[], sort: ProductSort = "relevance"): Product[] {
  const alternatives = queryAlternatives(query);
  const matched = products.flatMap((product) => {
    const name = tokenize(product.name);
    const category = tokenize(product.category);
    const best = alternatives
      .map((words) => matchOne(words, name, category))
      .filter((m): m is Match => m !== null)
      .sort((a, b) => b.score - a.score)[0];
    return best ? [{ product, ...best, food: aisleOf(product)?.department.food ?? true }] : [];
  });

  if (sort === "relevance") {
    // "Leche" es primero la de tomar: la corporal queda después de toda la comida.
    matched.sort((a, b) => Number(b.food) - Number(a.food) || b.score - a.score || byUnitPrice(a.product, b.product));
    return interleaveStores(matched.map((m) => m.product));
  }

  const strong = matched.filter((m) => m.strong);
  const strongFood = strong.filter((m) => m.food);
  const comparable = [strongFood, strong, matched].find((group) => group.length > 0) ?? [];
  return sortProducts(comparable.map((m) => m.product), sort);
}

const SIZE_WORD = /^\d|^(g|gr|kg|l|ml|cl|ud|uds|pack|brik|botella|lata|bolsa|bandeja|tarrina)$/;
const describingWords = (name: string) => [...new Set(tokenize(name).filter((w) => !SIZE_WORD.test(w)))];

/**
 * Alternativas a un producto dentro de su misma sección, de la más barata a la más cara por
 * kg/L. Las palabras que usa un solo súper (sus marcas propias) no cuentan como parecido.
 */
export function similarProducts(product: Product, candidates: Product[], limit = 12): Product[] {
  const aisle = aisleOf(product);
  const pool = candidates
    .filter((c) => aisleOf(c)?.section === aisle?.section && c.unit === product.unit && c.unit_price != null)
    .map((c) => ({ product: c, words: describingWords(c.name) }));
  const storesUsing = (word: string) => new Set(pool.filter((c) => c.words.includes(word)).map((c) => c.product.store)).size;
  const stores = new Set(pool.map((c) => c.product.store)).size;

  const [head, ...rest] = describingWords(product.name);
  if (!head) return [];
  const traits = rest.filter((w) => stores < 2 || storesUsing(w) > 1);
  const scored = pool
    .filter((c) => c.words[0] === head && !(c.product.store === product.store && c.product.product_id === product.product_id))
    .map((c) => ({ product: c.product, shared: traits.filter((t) => c.words.includes(t)).length }));
  const best = Math.max(0, ...scored.map((c) => c.shared));
  return scored
    .filter((c) => c.shared >= best - 1)
    .sort((a, b) => b.shared - a.shared || byUnitPrice(a.product, b.product))
    .slice(0, limit)
    .map((c) => c.product)
    .sort(byUnitPrice);
}

export const formatPrice = (n: number): string =>
  `${n.toLocaleString("es-ES", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} €`;

export const formatUnitPrice = (p: Pick<Product, "unit_price" | "unit">): string | null =>
  p.unit_price != null && p.unit ? `${formatPrice(p.unit_price)}/${p.unit === "l" ? "L" : p.unit}` : null;
