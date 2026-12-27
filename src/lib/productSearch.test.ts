import { describe, expect, it } from "vitest";
import { formatUnitPrice, queryAlternatives, rankProducts, similarProducts, sortProducts, stem, type Product } from "./productSearch";
import { normalizeStorePrefs } from "./stores";

const product = (name: string, unit_price: number | null = 1, unit: string | null = "kg", category = ""): Product => ({
  store: "mas", product_id: name, name, category, image_url: null, url: null, price: 1, unit_price, unit,
});
const names = (ps: Product[]) => ps.map((p) => p.name);

describe("queryAlternatives", () => {
  it("separa alternativas y suma sinónimos", () => {
    expect(queryAlternatives("Bacon / Panceta")).toEqual([["bacon"], ["panceta"]]);
    expect(queryAlternatives("puré de papas")).toEqual([["pure", "papa"], ["pure", "patata"]]);
    expect(queryAlternatives("Ternera")).toEqual([["ternera"], ["vacuno"], ["anojo"]]);
  });
  it("ignora búsquedas muy cortas", () => {
    expect(queryAlternatives("le")).toEqual([]);
    expect(queryAlternatives(" de la ")).toEqual([]);
  });
});

it("stem une plurales", () => {
  expect(["tomates", "limones", "leches", "ajos"].map(stem)).toEqual(["tomate", "limon", "leche", "ajo"]);
});

describe("rankProducts", () => {
  it("prioriza lo que es, sobre lo que solo lo menciona", () => {
    const r = rankProducts("leche", [product("Chocolate con leche"), product("Lechera condensada"), product("Leche entera")]);
    expect(names(r)[0]).toBe("Leche entera");
  });
  it("intercala los súper", () => {
    const merca = (n: string) => ({ ...product(n), store: "mercadona" });
    const r = rankProducts("leche", [merca("Leche A"), merca("Leche B"), product("Leche marca brick grande 1l"), product("Leche marca brick grande 2l")]);
    expect(r.map((p) => p.store)).toEqual(["mercadona", "mas", "mercadona", "mas"]);
  });
  it("por precio, descarta lo que solo lo menciona", () => {
    const r = rankProducts("leche", [product("Chocolate con leche", 0.1), product("Leche entera", 0.95, "l"), product("Leche desnatada", 0.8, "l")], "unitPrice");
    expect(names(r)).toEqual(["Leche desnatada", "Leche entera"]);
  });
  it("por precio, no mezcla unidades y deja al final lo que no tiene", () => {
    const r = rankProducts("huevos", [product("Huevos A", null, null), product("Huevos B", 9), product("Huevos C", 0.3, "ud"), product("Huevos D", 0.2, "ud")], "unitPrice");
    expect(names(r)).toEqual(["Huevos D", "Huevos C", "Huevos B", "Huevos A"]);
  });
});

it("formatea el precio por unidad", () => {
  expect(formatUnitPrice(product("x", 1.5, "l"))).toBe("1,50 €/L");
  expect(formatUnitPrice(product("x", null, null))).toBeNull();
});

it("los súper arrancan prendidos y respetan lo guardado", () => {
  expect(normalizeStorePrefs(undefined)).toEqual({ mercadona: true, mas: true, aldi: true });
  expect(normalizeStorePrefs({ mas: false, otro: true })).toEqual({ mercadona: true, mas: false, aldi: true });
});

it("en una búsqueda la comida va antes que lo que no es comida", () => {
  const lotion = product("Leche corporal", 1, "l", "belleza-higiene/higiene-corporal/cremas-corporales");
  const milk = product("Leche entera de vaca del norte", 2, "l", "lacteos-sustitutivos/leche/entera");
  expect(names(rankProducts("leche", [lotion, milk]))[0]).toBe(milk.name);
  expect(names(rankProducts("leche", [lotion, milk], "unitPrice"))).toEqual([milk.name]);
});

it("sortProducts ordena un pasillo por precio", () => {
  const cheap = { ...product("A", 9), price: 1 };
  const dear = { ...product("B", 2), price: 5 };
  expect(names(sortProducts([dear, cheap], "price"))).toEqual(["A", "B"]);
  expect(names(sortProducts([cheap, dear], "unitPrice"))).toEqual(["B", "A"]);
});

describe("similarProducts", () => {
  const mas = (name: string, unit_price: number, unit = "l") => product(name, unit_price, unit, "lacteos-sustitutivos/leche/entera");
  const mercadona = (name: string, unit_price: number): Product => ({
    ...product(name, unit_price, "l", "Leche y bebidas vegetales Leche entera"), store: "mercadona",
  });
  const milk = mercadona("Leche semidesnatada Hacendado", 1);

  it("trae los de todos los súper, del más barato al más caro, sin el propio", () => {
    const r = similarProducts(milk, [milk, mas("Leche semidesnatada Puleva 1 l", 1.2), mercadona("Leche semidesnatada sin lactosa Hacendado", 0.9)]);
    expect(names(r)).toEqual(["Leche semidesnatada sin lactosa Hacendado", "Leche semidesnatada Puleva 1 l"]);
  });
  it("descarta otra unidad, otra sección y otra cosa", () => {
    const cream = product("Leche corporal", 0.1, "l", "belleza-higiene/higiene-corporal/cremas-corporales");
    expect(similarProducts(milk, [mas("Leche en polvo", 0.1, "kg"), cream, mas("Batido de cacao", 0.1)])).toEqual([]);
  });
});
