import type { StoreId } from "@/lib/stores";

/**
 * Pasillos propios, comunes a todos los súper. Cada súper organiza distinto, así que cada
 * sección lista los comienzos de categoría que le corresponden en cada uno. Si una categoría
 * coincide con varias, gana el comienzo más largo ("Fruta y verdura" le gana a "Fruta").
 */
export interface Section {
  id: string;
  label: string;
  sources: Partial<Record<StoreId, string[]>>;
}

export interface Department {
  id: string;
  label: string;
  emoji: string;
  food: boolean;
  sections: Section[];
}

const section = (id: string, label: string, mercadona: string[], mas: string[], aldi: string[] = []): Section => ({
  id,
  label,
  sources: { mercadona, mas, aldi },
});

export const DEPARTMENTS: Department[] = [
  {
    id: "fruta-verdura", label: "Fruta y verdura", emoji: "🥦", food: true,
    sections: [
      section("fruta", "Fruta", ["Fruta"], ["frutas"], ["fruta-y-verdura/fruta"]),
      section("verdura", "Verdura", ["Verdura"], ["verduras-hortalizas"], ["fruta-y-verdura"]),
      section("ensaladas", "Lechugas y ensaladas", ["Lechuga y ensalada preparada"], ["verduras-hortalizas/lechugas-ensaladas"], ["fruta-y-verdura/lechuga-y-ensaladas"]),
    ],
  },
  {
    id: "carne", label: "Carne", emoji: "🥩", food: true,
    sections: [
      section("pollo-aves", "Pollo y aves", ["Aves y pollo"], ["carnes-aves/pollo", "carnes-aves/pavo-otras-aves"], ["carne/pollo-y-pavo"]),
      section("vacuno", "Vacuno", ["Vacuno"], ["carnes-aves/ternera-anojo-buey"], ["carne/ternera"]),
      section("cerdo", "Cerdo", ["Cerdo"], ["carnes-aves/cerdo"], ["carne/cerdo"]),
      section("picadas", "Picada y hamburguesas", ["Hamburguesas y picadas"], ["carnes-aves/hamburguesas-albondigas-carne-picada"], ["carne/hamburguesas-y-carne-picada"]),
      section("cordero-conejo", "Cordero y conejo", ["Conejo y cordero"], ["carnes-aves/cordero", "carnes-aves/conejo-otras-carnes"]),
      section("embutido-fresco", "Embutido fresco", ["Embutido"], ["carnes-aves/embutidos-salchichas-frescas"]),
      section("elaborados", "Empanados y elaborados", ["Empanados y elaborados", "Arreglos"], ["carnes-aves"], ["carne", "gourmet/carnes", "verano/carnes-barbacoa"]),
    ],
  },
  {
    id: "pescado", label: "Pescado y marisco", emoji: "🐟", food: true,
    sections: [
      section("pescado-fresco", "Pescado fresco", ["Pescado fresco"], ["pescados-mariscos"], ["pescado-y-marisco"]),
      section("marisco", "Marisco", ["Marisco"], ["pescados-mariscos/marisco"], ["pescado-y-marisco/mariscos", "gourmet/pescados-y-mariscos"]),
      section("ahumados", "Ahumados y salazones", ["Salazones y ahumados"], ["pescados-mariscos/salazones-ahumados-pescado-preparado"], ["pescado-y-marisco/ahumados-y-salazones"]),
    ],
  },
  {
    id: "charcuteria-quesos", label: "Fiambres y quesos", emoji: "🧀", food: true,
    sections: [
      section("jamon-cocido", "Jamón cocido y pavo", ["Aves y jamón cocido"], ["charcuteria-quesos/cocidos-fiambres", "charcuteria-quesos/asados"], ["charcuteria/pollo-pavo-y-jamon-cocido"]),
      section("jamon-curados", "Jamón serrano y curados", ["Jamón serrano", "Embutido curado"], ["charcuteria-quesos/curados-ibericos"], ["charcuteria", "gourmet/embutidos"]),
      section("bacon-salchichas", "Panceta y salchichas", ["Bacón y salchichas"], ["charcuteria-quesos/cocidos-fiambres/bacon", "charcuteria-quesos/cocidos-fiambres/salchichas"], ["charcuteria/bacon-y-salchichas"]),
      section("mortadela", "Mortadela y chopped", ["Chopped y mortadela"], ["charcuteria-quesos/cocidos-fiambres/mortadela-chopped"]),
      section("pates", "Patés y sobrasada", ["Paté y sobrasada"], ["charcuteria-quesos/pates-sobrasada"], ["charcuteria/pates-y-untables"]),
      section("quesos-curados", "Quesos curados y tiernos", ["Queso curado, semicurado y tierno"], [
        "charcuteria-quesos/quesos/queso-curado", "charcuteria-quesos/quesos/queso-semicurado", "charcuteria-quesos/quesos/queso-tierno-de-cabra",
      ], ["quesos/queso-curado-semicurado-y-tierno"]),
      section("quesos-lonchas", "Quesos en lonchas y rallados", ["Queso lonchas, rallado y en porciones"], [
        "charcuteria-quesos/quesos/queso-en-lonchas", "charcuteria-quesos/quesos/queso-rallado", "charcuteria-quesos/quesos/queso-en-porciones-quesitos",
      ], ["quesos/queso-en-lonchas", "quesos/queso-rallado", "quesos/queso-fundido"]),
      section("quesos-frescos", "Quesos frescos, untables y otros", ["Queso untable, fresco y especialidades"], ["charcuteria-quesos/quesos"], ["quesos", "gourmet/quesos"]),
    ],
  },
  {
    id: "lacteos-huevos", label: "Lácteos y huevos", emoji: "🥛", food: true,
    sections: [
      section("leche", "Leche", ["Leche y bebidas vegetales"], ["lacteos-sustitutivos/leche"], ["lacteos-y-huevos"]),
      section("bebidas-vegetales", "Bebidas vegetales", ["Leche y bebidas vegetales Bebidas vegetales"], ["lacteos-sustitutivos/bebidas-vegetales", "lacteos-sustitutivos/horchatas"]),
      section("batidos", "Batidos y cafés fríos", ["Leche y bebidas vegetales Batidos", "Café soluble y otras bebidas Bebidas frías"], ["lacteos-sustitutivos/batidos", "lacteos-sustitutivos/bebidas-para-llevar"]),
      section("huevos", "Huevos", ["Huevos"], ["alimentacion/huevos"]),
      section("yogures", "Yogures", ["Yogures desnatados", "Yogures griegos", "Yogures líquidos", "Yogures naturales y sabores", "Yogures y postres infantiles", "Bífidus"], ["lacteos-sustitutivos/yogures"], ["lacteos-y-huevos/yogures-y-postres-lacteos"]),
      section("postres", "Postres", ["Flan y natillas", "Gelatina y otros postres", "Postres de soja"], ["lacteos-sustitutivos/postres"], ["gourmet/postres"]),
      section("mantequilla-nata", "Mantequilla y nata", ["Mantequilla y margarina"], ["lacteos-sustitutivos/mantequillas-margarinas-nata"], ["lacteos-y-huevos/mantequilla-margarina-y-nata"]),
    ],
  },
  {
    id: "panaderia", label: "Panadería y repostería", emoji: "🥖", food: true,
    sections: [
      section("pan", "Pan del día", ["Pan de horno"], ["panaderia-bolleria-pasteleria/horno-de-pan"], ["panaderia-y-bolleria/pan-de-horno"]),
      section("pan-molde", "Pan de molde y especiales", ["Pan de molde y otras especialidades"], ["panaderia-bolleria-pasteleria/panaderia"], ["panaderia-y-bolleria"]),
      section("pan-tostado", "Tostados, picos y pan rallado", ["Pan tostado y rallado", "Picos, rosquilletas y picatostes"], [
        "panaderia-bolleria-pasteleria/panaderia/pan-tostado-biscotes-picatostes", "panaderia-bolleria-pasteleria/panaderia/pan-rallado", "panaderia-bolleria-pasteleria/panaderia/picos-reganas",
      ], ["panaderia-y-bolleria/pan-tostado"]),
      section("bolleria", "Bollería", ["Bollería de horno", "Bollería envasada"], ["panaderia-bolleria-pasteleria/bolleria-pasteleria"], ["panaderia-y-bolleria/bolleria-fresca", "panaderia-y-bolleria/bolleria-envasada"]),
      section("tartas", "Tartas y pasteles", ["Tartas y pasteles"], ["panaderia-bolleria-pasteleria/bolleria-pasteleria/tartas-pasteles", "panaderia-bolleria-pasteleria/bolleria-pasteleria/pastelitos"], ["dulces-de-navidad/roscon-de-reyes", "dulces-de-navidad/panettones"]),
      section("reposteria", "Harinas, masas y repostería", ["Harina y preparado repostería", "Velas y decoración", "Leche y bebidas vegetales Leche condensada"], [
        "lacteos-sustitutivos/leche/en-polvo-condensadas-evaporadas",
        "alimentacion/harinas-levaduras", "panaderia-bolleria-pasteleria/reposteria", "panaderia-bolleria-pasteleria/panaderia/tartaletas-masas-frescas-bases",
      ], ["despensa/harinas-levadura-y-pan-rallado", "platos-preparados-y-pizza/masas"]),
    ],
  },
  {
    id: "despensa", label: "Despensa", emoji: "🫙", food: true,
    sections: [
      section("aceite-vinagre", "Aceite, vinagre y sal", ["Aceite, vinagre y sal"], ["alimentacion/aceites-vinagres-sal-especias"], ["despensa/aceites-y-vinagres"]),
      section("especias", "Especias", ["Especias"], ["alimentacion/aceites-vinagres-sal-especias/especias-sazonadores"], ["despensa/especias-y-condimentos"]),
      section("arroz", "Arroz y granos", ["Arroz"], ["alimentacion/arroz"], ["despensa/arroz"]),
      section("pasta", "Pasta", ["Pasta y fideos"], ["alimentacion/pastas"], ["despensa/pasta", "platos-preparados-y-pizza/pasta-fresca"]),
      section("legumbres", "Legumbres", ["Legumbres"], ["alimentacion/legumbres"], ["despensa/legumbres-y-cereales"]),
      section("tomate", "Tomate en conserva", ["Tomate"], ["alimentacion/salsas/tomate-frito", "alimentacion/conservas-vegetales/tomates"]),
      section("salsas", "Salsas", ["Mayonesa, ketchup y mostaza", "Otras salsas"], ["alimentacion/salsas"], ["despensa/tomates-y-salsas", "platos-preparados-y-pizza/salsas-dips-y-untables"]),
      section("conservas-pescado", "Conservas de pescado", ["Atún y otras conservas de pescado", "Berberechos y mejillones"], ["alimentacion/conservas-de-pescado-marisco"], ["despensa/conservas-de-pescado"]),
      section("conservas-vegetales", "Conservas de verdura y fruta", ["Conservas de verdura y frutas"], ["alimentacion/conservas-vegetales"], ["despensa"]),
      section("caldos", "Caldos, sopas y cremas", ["Sopa y caldo", "Gazpacho y cremas"], ["alimentacion/caldos-pures"], ["despensa/caldos-cremas-y-sopas"]),
      section("dietetica", "Dietética", [], ["alimentacion/nutricion-dietetica", "alimentacion"]),
    ],
  },
  {
    id: "desayuno-dulces", label: "Desayuno y dulces", emoji: "☕", food: true,
    sections: [
      section("cafe", "Café", ["Café cápsula y monodosis", "Café molido y en grano", "Café soluble y otras bebidas"], ["alimentacion/cafe-cacao-infusiones"], ["cafe-cacao-e-infusiones"]),
      section("te", "Té e infusiones", ["Té e infusiones"], [
        "alimentacion/cafe-cacao-infusiones/te", "alimentacion/cafe-cacao-infusiones/manzanilla", "alimentacion/cafe-cacao-infusiones/menta-poleo",
        "alimentacion/cafe-cacao-infusiones/tila", "alimentacion/cafe-cacao-infusiones/otras-infusiones",
      ], ["cafe-cacao-e-infusiones/tes-e-infusiones"]),
      section("cacao", "Cacao", ["Cacao soluble y chocolate a la taza"], ["alimentacion/cafe-cacao-infusiones/cacao-soluble", "alimentacion/cafe-cacao-infusiones/chocolate-a-la-taza"], ["cafe-cacao-e-infusiones/cacao"]),
      section("cereales", "Cereales y tortitas", ["Cereales", "Tortitas"], [
        "alimentacion/cereales-galletas/cereales", "alimentacion/cereales-galletas/cereales-integrales-muesli",
        "alimentacion/cereales-galletas/barritas-de-cereales", "alimentacion/nutricion-dietetica/tortitas",
      ], ["desayuno"]),
      section("galletas", "Galletas", ["Galletas"], ["alimentacion/cereales-galletas"], ["desayuno/galletas"]),
      section("mermelada-miel", "Mermelada y miel", ["Mermelada y miel"], ["alimentacion/mermeladas-miel"], ["desayuno/mermeladas", "desayuno/miel-y-sirope"]),
      section("azucar", "Azúcar y edulcorante", ["Azúcar y edulcorante"], ["alimentacion/azucar-edulcorantes"], ["despensa/azucar-y-edulcorantes"]),
      section("chocolate", "Chocolate", ["Chocolate"], ["alimentacion/chocolates-snacks-dulces"], ["chocolates-y-dulces", "desayuno/crema-de-avellanas-cacao-y-untables"]),
      section("golosinas", "Golosinas, chicles y turrones", ["Golosinas", "Chicles y caramelos", "Turrones"], ["alimentacion/caramelos-chicles", "navidad"], ["chocolates-y-dulces/golosinas-y-caramelos", "dulces-de-navidad"]),
    ],
  },
  {
    id: "aperitivos", label: "Aperitivos", emoji: "🥜", food: true,
    sections: [
      section("patatas-snacks", "Papas fritas y snacks", ["Patatas fritas y snacks"], ["alimentacion/aperitivos"], ["aperitivos", "gourmet"]),
      section("frutos-secos", "Frutos secos", ["Frutos secos y fruta desecada"], ["alimentacion/frutos-secos"], ["aperitivos/frutos-secos-y-semillas"]),
      section("aceitunas", "Aceitunas y encurtidos", ["Aceitunas y encurtidos"], [
        "alimentacion/aperitivos/aceitunas", "alimentacion/aperitivos/banderillas-cocktails", "alimentacion/aperitivos/pepinillos-otros-encurtidos",
      ], ["aperitivos/aceitunas-y-encurtidos"]),
    ],
  },
  {
    id: "preparados", label: "Platos preparados", emoji: "🍕", food: true,
    sections: [
      section("pizzas", "Pizzas", ["Pizzas"], ["alimentacion/platos-preparados/pizzas"], ["platos-preparados-y-pizza/pizzas"]),
      section("calientes", "Para calentar", ["Platos preparados calientes", "Listo para Comer"], ["alimentacion/platos-preparados"], ["platos-preparados-y-pizza", "gourmet/platos-preparados", "verano/platos-preparados-y-snacks"]),
      section("frios", "Fríos y ensaladas", ["Platos preparados fríos", "Listo para Comer Platos fríos"], [
        "alimentacion/platos-preparados/ensaladas-ensaladillas", "alimentacion/platos-preparados/gazpachos-salmorejos",
        "alimentacion/platos-preparados/empanadillas-bocadillos-sandwiches", "alimentacion/platos-preparados/sushi",
      ], ["platos-preparados-y-pizza/listo-para-comer", "verano/gazpachos-y-salmorejos"]),
    ],
  },
  {
    id: "congelados", label: "Congelados", emoji: "❄️", food: true,
    sections: [
      section("verdura-congelada", "Verdura y fruta", ["Fruta y verdura"], ["congelados-helados/verduras-hortalizas", "congelados-helados/frutas"], ["congelados/frutas-y-verduras-congeladas"]),
      section("pescado-congelado", "Pescado y marisco", ["Pescado congelado", "Pescado"], ["congelados-helados/pescado-congelado", "congelados-helados/marisco-congelado"], ["congelados/pescado-y-marisco-congelado"]),
      section("carne-congelada", "Carne", ["Carne", "Carne congelada"], ["congelados-helados/platos-preparados/de-carnes-aves"], ["congelados/carne-congelada"]),
      section("pizzas-congeladas", "Pizzas", ["Pizzas Pizzas congeladas"], ["congelados-helados/pizzas-snacks"], ["congelados/pizzas-congeladas"]),
      section("platos-congelados", "Platos y rebozados", ["Arroz y pasta", "Rebozados", "Tartas y churros"], ["congelados-helados"], ["congelados"]),
      section("helados", "Helados y hielo", ["Helados", "Hielo"], ["congelados-helados/helados-postres", "congelados-helados/hielos"], ["congelados/helados-y-postres", "verano/helados"]),
    ],
  },
  {
    id: "bebidas", label: "Bebidas", emoji: "🥤", food: true,
    sections: [
      section("agua", "Agua", ["Agua"], ["bebidas/aguas"], ["bebidas/agua"]),
      section("refrescos", "Refrescos", [
        "Refresco de cola", "Refresco de naranja y de limón", "Refresco de té y sin gas", "Tónica y bitter", "Isotónico y energético", "Agua Gaseosa",
      ], ["bebidas/refrescos", "bebidas"], ["bebidas", "verano/bebidas"]),
      section("zumos", "Jugos", ["Fruta variada", "Melocotón y piña", "Naranja", "Tomate y otros sabores"], ["bebidas/zumos-nectares"], ["bebidas/zumos"]),
      section("cerveza", "Cerveza", ["Cerveza", "Cerveza sin alcohol"], ["bebidas/cervezas"], ["bebidas-alcoholicas/cerveza"]),
      section("vino", "Vino", ["Vino tinto", "Vino blanco", "Vino rosado", "Vino lambrusco y espumoso", "Tinto de verano y sangría"], [
        "bebidas/vinos-tintos", "bebidas/vinos-blancos", "bebidas/vinos-rosados", "bebidas/vinos-dulces-generosos", "bebidas/sangrias-tintos-de-verano",
      ], ["bebidas-alcoholicas/vino-tinto", "bebidas-alcoholicas/vino-blanco", "bebidas-alcoholicas/vino-rosado"]),
      section("cava-sidra", "Cava y sidra", ["Sidra y cava"], ["bebidas/espumosos"], ["bebidas-alcoholicas/espumosos", "bebidas-alcoholicas/sidra-sangria-y-tinto-de-verano"]),
      section("licores", "Licores", ["Licores"], ["bebidas/alcoholes-licores"], ["bebidas-alcoholicas", "verano/bebidas-alcoholicas-verano"]),
    ],
  },
  {
    id: "bebe", label: "Bebé", emoji: "🍼", food: false,
    sections: [
      section("comida-bebe", "Alimentación", ["Alimentación infantil"], ["bebe/alimentacion-infantil"], ["bebe-e-infantil/alimentacion-infantil"]),
      section("panales", "Pañales y toallitas", ["Toallitas y pañales"], ["bebe/panales-toallitas"], ["bebe-e-infantil/panales"]),
      section("higiene-bebe", "Higiene y accesorios", ["Higiene y cuidado", "Biberón y chupete"], ["bebe"], ["bebe-e-infantil"]),
    ],
  },
  {
    id: "limpieza", label: "Limpieza y hogar", emoji: "🧽", food: false,
    sections: [
      section("ropa", "Lavado de ropa", ["Detergente y suavizante ropa"], ["drogueria-limpieza/detergentes-suavizantes-para-la-ropa", "drogueria-limpieza/tratamientos-para-la-ropa"], ["limpieza-y-hogar/cuidado-de-la-ropa"]),
      section("vajilla", "Lavavajillas", ["Limpieza vajilla"], ["drogueria-limpieza/lavavajillas"], ["limpieza-y-hogar/lavavajillas"]),
      section("papel", "Papel higiénico y cocina", ["Papel higiénico y celulosa"], ["drogueria-limpieza/papel-higienico-celulosa"], ["limpieza-y-hogar/papel-higienico-y-celulosa"]),
      section("limpiadores", "Limpiadores", [
        "Lejía y líquidos fuertes", "Limpiacristales", "Limpiahogar y friegasuelos", "Limpieza baño y WC", "Limpieza cocina", "Limpieza muebles y multiusos",
      ], ["drogueria-limpieza/limpiadores-para-el-hogar", "drogueria-limpieza"], ["limpieza-y-hogar"]),
      section("utensilios", "Esponjas y utensilios", ["Estropajo, bayeta y guantes", "Utensilios de limpieza y calzado"], ["drogueria-limpieza/accesorios-de-limpieza", "drogueria-limpieza/cuidados-del-calzado"], ["limpieza-y-hogar/utensilios-de-limpieza"]),
      section("ambientador", "Ambientadores e insecticidas", ["Insecticida y ambientador"], ["drogueria-limpieza/ambientadores", "drogueria-limpieza/insecticidas"], ["limpieza-y-hogar/ambientadores", "limpieza-y-hogar/insecticidas"]),
      section("bolsas-pilas", "Bolsas, conservación y pilas", ["Pilas y bolsas de basura", "Menaje y conservación de alimentos"], [
        "drogueria-limpieza/bolsas-de-basura", "drogueria-limpieza/conservacion-preparacion-de-alimentos", "hogar",
      ], ["limpieza-y-hogar/bolsas-de-basura-conservacion-y-preparacion"]),
    ],
  },
  {
    id: "cuidado-personal", label: "Cuidado personal", emoji: "🧴", food: false,
    sections: [
      section("cabello", "Cabello", ["Acondicionador y mascarilla", "Champú", "Coloración cabello", "Fijación cabello"], ["belleza-higiene/cuidado-del-cabello"], ["cuidado-personal/cuidado-del-cabello"]),
      section("ducha-cuerpo", "Ducha y cuerpo", ["Gel y jabón de manos", "Cuidado corporal", "Desodorante", "Manicura y pedicura", "Depilación"], [
        "belleza-higiene/higiene-corporal", "belleza-higiene/desodorantes", "belleza-higiene/depilacion", "belleza-higiene",
      ], ["cuidado-personal"]),
      section("bucal", "Higiene bucal", ["Higiene bucal"], ["belleza-higiene/higiene-bucal"], ["cuidado-personal/higiene-bucal"]),
      section("intima", "Higiene íntima", ["Higiene íntima"], ["belleza-higiene/higiene-intima"], ["cuidado-personal/higiene-intima"]),
      section("facial", "Cara y afeitado", ["Cuidado e higiene facial", "Afeitado y cuidado para hombre"], ["belleza-higiene/cuidado-facial", "belleza-higiene/afeitado-cuidado-masculino"], ["cuidado-personal/afeitado-y-depilacion"]),
      section("solar", "Protección solar", ["Protector solar y aftersun"], ["belleza-higiene/productos-solares"], ["cuidado-personal/proteccion-solar", "verano/cremas-solares"]),
      section("maquillaje", "Maquillaje y colonias", [
        "Bases de maquillaje y corrector", "Colorete y polvos", "Labios", "Ojos", "Pinceles y brochas", "Perfume y colonia",
      ], ["belleza-higiene/cosmetica-maquillaje", "belleza-higiene/colonias"], ["cuidado-personal/cosmetica"]),
      section("farmacia", "Parafarmacia", ["Fitoterapia", "Parafarmacia"], ["parafarmacia"], ["cuidado-personal/parafarmacia"]),
    ],
  },
  {
    id: "mascotas", label: "Mascotas", emoji: "🐾", food: false,
    sections: [
      section("perro", "Perro", ["Perro"], ["mascotas/perros"], ["mascotas/comida-de-perro"]),
      section("gato", "Gato", ["Gato"], ["mascotas/gatos"], ["mascotas/comida-de-gato"]),
      section("otras-mascotas", "Otras mascotas", ["Otros"], ["mascotas"], ["mascotas"]),
    ],
  },
];

export interface Aisle {
  department: Department;
  section: Section;
}

const PREFIXES = DEPARTMENTS.flatMap((department) =>
  department.sections.flatMap((s) =>
    Object.entries(s.sources).flatMap(([store, list]) =>
      list.map((prefix) => ({ store, prefix, aisle: { department, section: s } as Aisle }))
    )
  )
).sort((a, b) => b.prefix.length - a.prefix.length);

const startsWithWhole = (category: string, prefix: string) =>
  category.startsWith(prefix) && ["", " ", "/"].includes(category.charAt(prefix.length));

const cache = new Map<string, Aisle | null>();

/** Pasillo de un producto, o null si su súper estrenó una categoría que no conocemos. */
export function aisleOf(product: { store: string; category: string }): Aisle | null {
  const key = `${product.store}|${product.category}`;
  let aisle = cache.get(key);
  if (aisle === undefined) {
    aisle = PREFIXES.find((p) => p.store === product.store && startsWithWhole(product.category, p.prefix))?.aisle ?? null;
    cache.set(key, aisle);
  }
  return aisle;
}

export const departmentById = (id: string | null): Department | undefined => DEPARTMENTS.find((d) => d.id === id);

/** Comienzos de categoría a pedirle a la base para un pasillo. Puede traer de más: filtrar con `aisleOf`. */
export function departmentPrefixes(department: Department, store: StoreId): string[] {
  const all = department.sections.flatMap((s) => s.sources[store] ?? []);
  return all.filter((p) => !all.some((other) => other !== p && startsWithWhole(p, other)));
}
