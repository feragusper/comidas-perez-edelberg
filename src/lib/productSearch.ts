import { normalizePantryName } from "@/hooks/usePantry";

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

export type ProductSort = "relevance" | "unitPrice";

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
    return best ? [{ product, ...best }] : [];
  });
  const byUnitPrice = (a: Product, b: Product) => (a.unit_price ?? Infinity) - (b.unit_price ?? Infinity);

  if (sort === "relevance") {
    matched.sort((a, b) => b.score - a.score || (byUnitPrice(a.product, b.product) || 0));
    // Cada súper nombra distinto (MAS suma marca y tamaño), así que el puntaje solo vale
    // dentro de cada uno: se intercalan para que ninguno tape a los demás.
    const seen = new Map<string, number>();
    return matched
      .map(({ product }) => {
        const position = seen.get(product.store) ?? 0;
        seen.set(product.store, position + 1);
        return { product, position };
      })
      .sort((a, b) => a.position - b.position)
      .map((m) => m.product);
  }

  const strong = matched.filter((m) => m.strong);
  const comparable = (strong.length > 0 ? strong : matched).map((m) => m.product);
  // €/kg y €/l no se comparan entre sí: primero la unidad más común.
  const count = new Map<string | null, number>();
  for (const p of comparable) count.set(p.unit, (count.get(p.unit) ?? 0) + (p.unit ? 1 : 0));
  return comparable.sort(
    (a, b) =>
      count.get(b.unit)! - count.get(a.unit)! ||
      (a.unit ?? "~").localeCompare(b.unit ?? "~") ||
      (byUnitPrice(a, b) || 0)
  );
}

export const formatPrice = (n: number): string =>
  `${n.toLocaleString("es-ES", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} €`;

export const formatUnitPrice = (p: Pick<Product, "unit_price" | "unit">): string | null =>
  p.unit_price != null && p.unit ? `${formatPrice(p.unit_price)}/${p.unit === "l" ? "L" : p.unit}` : null;
