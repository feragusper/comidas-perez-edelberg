import test from "node:test";
import assert from "node:assert/strict";
import { sample, unitPrice } from "./lib.mjs";
import * as aldi from "./aldi.mjs";
import { leafCategories, parsePage } from "./mas.mjs";
import { parseCategory } from "./mercadona.mjs";

test("unit prices normalize to kg, l and ud", () => {
  assert.deepEqual(unitPrice(3.25, "L"), { price: 3.25, unit: "l" });
  assert.deepEqual(unitPrice(1.5, "100GR"), { price: 15, unit: "kg" });
  assert.deepEqual(unitPrice(5.99, "Kgr."), { price: 5.99, unit: "kg" });
  assert.deepEqual(unitPrice(2.4, "dz"), { price: 0.2, unit: "ud" });
  assert.deepEqual(unitPrice(2, "Litros"), { price: 2, unit: "l" });
  assert.deepEqual(unitPrice(2, "Unidades"), { price: 2, unit: "ud" });
  assert.equal(unitPrice(1, "lavado"), null);
  assert.equal(unitPrice(NaN, "kg"), null);
});

test("sample spreads over the whole list", () => {
  assert.deepEqual(sample([0, 1, 2, 3, 4, 5], 3), [0, 2, 4]);
  assert.deepEqual(sample([1, 2], Infinity), [1, 2]);
});

test("MAS card yields price, price per litre and photo", () => {
  const html = `<form data-id="1" data-sku="114498" data-url="https://x/leche/" data-name="Leche &amp; m&#xE1;s"
    ><img src="https://assets/x.jpg"/><div><span>BRICK 1L </span><span class="t">0,83 € <span class='t'>/ Litro</span></span></div>
    <span id="p" data-price-amount="0.99" data-price-type="oldPrice"></span>
    <span id="p" data-price-amount="0.83" data-price-type="finalPrice"></span></form>`;
  const [p] = parsePage(html, "lacteos/leche");
  assert.equal(p.name, "Leche & más");
  assert.equal(p.price, 0.83);
  assert.deepEqual(p.unitPrice, { price: 0.83, unit: "l" });
  assert.equal(p.image, "https://assets/x.jpg");
});

test("MAS leaves skip products, parents and other sections", () => {
  const u = (path, extra = "") => `<url><loc>https://www.supermercadosmas.com/${path}</loc>${extra}</url>`;
  const xml = [u("frutas/"), u("frutas/melones/"), u("frutas/melon-1kg/", "<image:image></image:image>"), u("ofertas/semana/")].join("");
  assert.deepEqual(leafCategories(xml), ["https://www.supermercadosmas.com/frutas/melones/"]);
});

test("Mercadona category is flattened", () => {
  const json = { name: "Lácteos", categories: [{ name: "Leche", products: [{ id: "1", display_name: "Leche", thumbnail: "t", share_url: "s",
    price_instructions: { unit_price: "4.86", reference_price: "0.810", reference_format: "L" } }] }] };
  const [p] = parseCategory(json);
  assert.equal(p.price, 4.86);
  assert.deepEqual(p.unitPrice, { price: 0.81, unit: "l" });
});

test("Aldi leaves skip parents and brands, and leave campaigns for last", () => {
  const xml = ["verano/helados", "carne", "carne/cerdo", "marcas/bio"]
    .map((p) => `<loc>https://www.aldi.es/productos/${p}.html</loc>`).join("");
  assert.deepEqual(aldi.leafCategories(xml), ["carne/cerdo", "verano/helados"]);
});

test("Aldi page yields products with published or computed unit price", () => {
  const hit = (extra) => ({ objectID: "1", productSlug: "leche-1", name: "Leche", brandName: "MILSANI®", salesUnit: "1 l unidad", currentPrice: { priceValue: 1.03 }, ...extra });
  const hits = [
    hit({ assets: [{ type: "primary", url: "https://x/a b.png" }] }),
    hit({ objectID: "2", salesUnit: "340 g unidad", currentPrice: { priceValue: 0.92, basePrice: [{ basePriceValue: 2.71, basePriceScale: "kg" }] } }),
    hit({ objectID: "5", name: "Yogur", salesUnit: "pack de 8 x 125 g", currentPrice: { priceValue: 1.5 } }),
    hit({ objectID: "6", name: "Melón", brandName: undefined, salesUnit: "precio kg (a granel)", currentPrice: { priceValue: 1.49 } }),
    hit({ objectID: "7", name: "Café", salesUnit: "pack de 10 cápsulas", currentPrice: { priceValue: 2, basePrice: [{ basePriceValue: 0.2, basePriceScale: "cápsula" }] } }),
    hit({ objectID: "3", isComingSoon: true }),
    hit({ objectID: "4", currentPrice: undefined }),
  ];
  const data = { props: { pageProps: { algoliaState: { initialResults: { index: { results: [{ hits, nbHits: 7 }] } } } } } };
  const { products, partial } = aldi.parsePage(`<script id="__NEXT_DATA__" type="application/json">${JSON.stringify(data)}</script>`, "lacteos");
  assert.equal(partial, false);
  assert.deepEqual(products.map((p) => [p.name, p.unitPrice]), [
    ["Leche MILSANI, 1 l", { price: 1.03, unit: "l" }],
    ["Leche MILSANI, 340 g", { price: 2.71, unit: "kg" }],
    ["Yogur MILSANI, pack de 8 x 125 g", { price: 1.5, unit: "kg" }],
    ["Melón, a granel", { price: 1.49, unit: "kg" }],
    ["Café MILSANI, pack de 10 cápsulas", { price: 0.2, unit: "ud" }],
  ]);
  assert.match(products[0].image, /^https:\/\/x\/a%20b\.png\?.*width=360/);
});
