import test from "node:test";
import assert from "node:assert/strict";
import { candidates, sample, unitPrice } from "./lib.mjs";
import { leafCategories, parsePage } from "./mas.mjs";
import { parseCategory } from "./mercadona.mjs";

test("unit prices normalize to kg, l and ud", () => {
  assert.deepEqual(unitPrice(3.25, "L"), { price: 3.25, unit: "l" });
  assert.deepEqual(unitPrice(1.5, "100GR"), { price: 15, unit: "kg" });
  assert.deepEqual(unitPrice(5.99, "Kgr."), { price: 5.99, unit: "kg" });
  assert.deepEqual(unitPrice(2.4, "dz"), { price: 0.2, unit: "ud" });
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

test("MAS leaves skip products, parents and non-food", () => {
  const u = (path, extra = "") => `<url><loc>https://www.supermercadosmas.com/${path}</loc>${extra}</url>`;
  const xml = [u("frutas/"), u("frutas/melones/"), u("frutas/melon-1kg/", "<image:image></image:image>"), u("hogar/pilas/")].join("");
  assert.deepEqual(leafCategories(xml), ["https://www.supermercadosmas.com/frutas/melones/"]);
});

test("Mercadona category is flattened", () => {
  const json = { name: "Lácteos", categories: [{ name: "Leche", products: [{ id: "1", display_name: "Leche", thumbnail: "t", share_url: "s",
    price_instructions: { unit_price: "4.86", reference_price: "0.810", reference_format: "L" } }] }] };
  const [p] = parseCategory(json);
  assert.equal(p.price, 4.86);
  assert.deepEqual(p.unitPrice, { price: 0.81, unit: "l" });
});

test("a product named after the ingredient beats one that only contains it", () => {
  const products = ["Smoothie fresa y plátano", "Plátano de Canarias", "Tortilla"].map((name) => ({ name, category: "" }));
  assert.deepEqual(candidates("Plátano", products).map((p) => p.name), ["Plátano de Canarias", "Smoothie fresa y plátano"]);
});
