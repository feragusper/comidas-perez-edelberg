import { describe, expect, it } from "vitest";
import { DEPARTMENTS, aisleOf, departmentById, departmentPrefixes } from "./departments";

const path = (store: string, category: string) => {
  const a = aisleOf({ store, category });
  return a && `${a.department.id}/${a.section.id}`;
};

describe("aisleOf", () => {
  it("junta los mismos productos de distintos súper", () => {
    expect(path("mercadona", "Huevos Huevos")).toBe("lacteos-huevos/huevos");
    expect(path("mas", "alimentacion/huevos/clasicos")).toBe("lacteos-huevos/huevos");
  });
  it("gana el comienzo más específico", () => {
    expect(path("mercadona", "Fruta Cítricos")).toBe("fruta-verdura/fruta");
    expect(path("mercadona", "Fruta y verdura Verdura")).toBe("congelados/verdura-congelada");
    expect(path("mercadona", "Fruta variada Smoothie")).toBe("bebidas/zumos");
    expect(path("mas", "alimentacion/salsas/tomate-frito")).toBe("despensa/tomate");
  });
  it("no corta palabras ni adivina categorías nuevas", () => {
    expect(path("mercadona", "Aguacate")).toBeNull();
    expect(path("mas", "ofertas/semana")).toBeNull();
  });
});

it("los ids de pasillos y secciones no se repiten", () => {
  const ids = DEPARTMENTS.flatMap((d) => [d.id, ...d.sections.map((s) => `${d.id}/${s.id}`)]);
  expect(new Set(ids).size).toBe(ids.length);
});

it("departmentPrefixes no pide lo que ya cubre otro comienzo", () => {
  expect(departmentPrefixes(departmentById("carne")!, "mas")).toEqual(["carnes-aves"]);
  expect(departmentPrefixes(departmentById("fruta-verdura")!, "mercadona")).toContain("Fruta");
});
