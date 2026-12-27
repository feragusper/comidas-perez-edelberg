import { describe, expect, it } from "vitest";
import { formatUnitPrice, queryAlternatives, rankProducts, stem, type Product } from "./productSearch";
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
  expect(normalizeStorePrefs(undefined)).toEqual({ mercadona: true, mas: true });
  expect(normalizeStorePrefs({ mas: false, otro: true })).toEqual({ mercadona: true, mas: false });
});
