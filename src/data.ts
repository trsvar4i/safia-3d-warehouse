import { buildCatalog } from "./catalog-data";

export type Lang = "ru" | "uz";
export type LocalText = Record<Lang, string>;
export type Zone = "fridge" | "freezer" | "dry" | "packaging" | "dispatch";
export type VisualType =
  | "cake_box"
  | "pastry_tray"
  | "flour_sack"
  | "coffee_bag"
  | "cream_carton"
  | "chocolate_box"
  | "pack_stack";
export type Vec3 = [number, number, number];
export interface Product {
  id: string;
  sku: string;
  name: LocalText;
  category: "cakes" | "pastries" | "ingredients" | "drinks" | "packaging";
  visualType: VisualType;
  accentColor: string;
  unit: "pcs" | "kg" | "pack" | "l";
  source?: "official" | "internal";
  sourceId?: string;
  sourceUrl?: string;
  group?: LocalText;
  beverageSupply?: boolean;
  image?: string;
}
export interface Slot {
  id: string;
  label: string;
  warehouseId: string;
  unitId: string;
  productId: string;
  quantity: number;
  minThreshold: number;
  maxCapacity: number;
  expiresAt?: string;
  lastCountedAt: string | null;
  cameraFocus: { position: Vec3; target: Vec3 };
}
export interface StorageUnit {
  id: string;
  name: LocalText;
  zone: Zone;
  temperature?: number;
  position: Vec3;
  rotationY: number;
}
export interface Warehouse {
  id: string;
  name: LocalText;
  subtitle: LocalText;
  area: number;
  dimensions: { width: number; depth: number; height: number };
  defaultCamera: { position: Vec3; target: Vec3 };
  units: StorageUnit[];
}

export const zoneNames: Record<Zone, LocalText> = {
  fridge: { ru: "Холодильная зона", uz: "Sovutish zonasi" },
  freezer: { ru: "Морозильная зона", uz: "Muzlatish zonasi" },
  dry: { ru: "Сухой склад", uz: "Quruq ombor" },
  packaging: { ru: "Упаковка", uz: "Qadoqlash" },
  dispatch: { ru: "Отгрузка", uz: "Jo‘natish" },
};

const productRows: [
  string,
  string,
  string,
  Product["category"],
  VisualType,
  Product["unit"],
  string,
][] = [
  [
    "napoleon",
    "Наполеон классический",
    "Klassik Napoleon",
    "cakes",
    "cake_box",
    "pcs",
    "#be964e",
  ],
  ["honey", "Медовик", "Asalli tort", "cakes", "cake_box", "pcs", "#cc9f66"],
  [
    "choco",
    "Шоколадный торт",
    "Shokoladli tort",
    "cakes",
    "cake_box",
    "pcs",
    "#695044",
  ],
  [
    "cheesecake",
    "Чизкейк Сан-Себастьян",
    "San-Sebastyan chizkeyki",
    "pastries",
    "pastry_tray",
    "pcs",
    "#dab877",
  ],
  [
    "eclair",
    "Эклер ванильный",
    "Vanilli ekler",
    "pastries",
    "pastry_tray",
    "pcs",
    "#b49b85",
  ],
  [
    "coffee",
    "Кофе в зернах",
    "Qahva donalari",
    "drinks",
    "coffee_bag",
    "kg",
    "#52443a",
  ],
  [
    "syrup",
    "Сироп карамельный",
    "Karamelli sirop",
    "drinks",
    "cream_carton",
    "l",
    "#ac7b43",
  ],
  ["sugar", "Сахар", "Shakar", "ingredients", "flour_sack", "kg", "#b4aa92"],
  [
    "cups",
    "Стаканчики 250 мл",
    "250 ml stakanlar",
    "packaging",
    "pack_stack",
    "pack",
    "#be964e",
  ],
  [
    "boxes",
    "Коробки для тортов",
    "Tort qutilari",
    "packaging",
    "pack_stack",
    "pack",
    "#ad8e61",
  ],
  [
    "bags",
    "Бумажные пакеты",
    "Qog‘oz paketlar",
    "packaging",
    "pack_stack",
    "pack",
    "#ab8560",
  ],
  [
    "ribbon",
    "Лента фирменная",
    "Brend tasmasi",
    "packaging",
    "pack_stack",
    "pack",
    "#977356",
  ],
  [
    "cream",
    "Сливки 33%",
    "33% qaymoq",
    "ingredients",
    "cream_carton",
    "l",
    "#8aa79e",
  ],
  [
    "milk",
    "Молоко 3,2%",
    "3,2% sut",
    "ingredients",
    "cream_carton",
    "l",
    "#819eab",
  ],
  [
    "fitness",
    "Десерт без сахара",
    "Shakarsiz desert",
    "pastries",
    "pastry_tray",
    "pcs",
    "#97a683",
  ],
  [
    "croissant",
    "Круассаны замороженные",
    "Muzlatilgan kruassanlar",
    "pastries",
    "pastry_tray",
    "pack",
    "#c89461",
  ],
  [
    "berry",
    "Ягодное конфи",
    "Rezavorli konfi",
    "ingredients",
    "chocolate_box",
    "kg",
    "#a46c73",
  ],
  [
    "icecream",
    "Мороженое ванильное",
    "Vanilli muzqaymoq",
    "ingredients",
    "cream_carton",
    "l",
    "#c6b499",
  ],
  ["tea", "Чай чёрный", "Qora choy", "drinks", "coffee_bag", "pack", "#657367"],
  [
    "chocolate",
    "Шоколад бельгийский",
    "Belgiya shokoladi",
    "ingredients",
    "chocolate_box",
    "kg",
    "#796052",
  ],
  [
    "napkins",
    "Салфетки",
    "Salfetkalar",
    "packaging",
    "pack_stack",
    "pack",
    "#a7a195",
  ],
  [
    "flour",
    "Мука высшего сорта",
    "Oliy navli un",
    "ingredients",
    "flour_sack",
    "kg",
    "#bba57f",
  ],
  [
    "nuts",
    "Фундук очищенный",
    "Tozalangan funduk",
    "ingredients",
    "flour_sack",
    "kg",
    "#ab815b",
  ],
  [
    "cocoa",
    "Какао-порошок",
    "Kakao kukuni",
    "ingredients",
    "flour_sack",
    "kg",
    "#796052",
  ],
  [
    "powder",
    "Сахарная пудра",
    "Shakar kukuni",
    "ingredients",
    "flour_sack",
    "kg",
    "#bdb29f",
  ],
  [
    "butter",
    "Масло сливочное",
    "Sariyog‘",
    "ingredients",
    "chocolate_box",
    "kg",
    "#c2b070",
  ],
  [
    "dough",
    "Тесто слоёное",
    "Qatlama xamir",
    "ingredients",
    "pastry_tray",
    "kg",
    "#bba37c",
  ],
];
const legacyProducts: Product[] = productRows.map(
  ([id, ru, uz, category, visualType, unit, accentColor], i) => ({
    id,
    name: { ru, uz },
    sku: `SF-${String(i + 1).padStart(4, "0")}`,
    category,
    visualType,
    unit,
    accentColor,
  }),
);
export const products = buildCatalog(legacyProducts);
export const productById = Object.fromEntries(
  products.map((p) => [p.id, p]),
) as Record<string, Product>;

function unit(
  id: string,
  ru: string,
  uz: string,
  zone: Zone,
  x: number,
  z: number,
  temperature?: number,
): StorageUnit {
  return {
    id,
    name: { ru, uz },
    zone,
    position: [x, 0, z],
    rotationY: 0,
    temperature,
  };
}
export const warehouses: Warehouse[] = [
  {
    id: "small",
    name: { ru: "Маленький склад", uz: "Kichik ombor" },
    subtitle: { ru: "Кофейня «У дома»", uz: "Mahalla qahvaxonasi" },
    area: 18,
    dimensions: { width: 4.5, depth: 4, height: 2.8 },
    defaultCamera: { position: [8, 7, 9], target: [0, 1, 0] },
    units: [
      unit("s-fridge", "Холодильник №1", "1-sovutkich", "fridge", -1.5, -1, 4),
      unit("s-dry", "Стеллаж №1", "1-javon", "dry", 0, -1),
      unit("s-pack", "Упаковка", "Qadoqlash", "packaging", 1.5, -1),
    ],
  },
  {
    id: "medium",
    name: { ru: "Средний склад", uz: "O‘rta ombor" },
    subtitle: { ru: "Флагманский филиал", uz: "Asosiy filial" },
    area: 45,
    dimensions: { width: 7.5, depth: 6, height: 3 },
    defaultCamera: { position: [11, 10, 13], target: [0, 1, 0] },
    units: [
      unit("m-fridge1", "Холодильник №1", "1-sovutkich", "fridge", -2.5, -2, 4),
      unit("m-fridge2", "Холодильник №2", "2-sovutkich", "fridge", -1, -2, 4),
      unit(
        "m-freezer",
        "Морозильный ларь",
        "Muzlatkich",
        "freezer",
        1,
        -2,
        -18,
      ),
      unit("m-dry1", "Стеллаж №1", "1-javon", "dry", -2, 1),
      unit("m-dry2", "Стеллаж №2", "2-javon", "dry", 0, 1),
      unit("m-pack", "Упаковка", "Qadoqlash", "packaging", 2, 1),
    ],
  },
  {
    id: "large",
    name: { ru: "Большой склад", uz: "Katta ombor" },
    subtitle: { ru: "Цеховой мини-хаб", uz: "Ishlab chiqarish markazi" },
    area: 95,
    dimensions: { width: 10, depth: 9.5, height: 3.5 },
    defaultCamera: { position: [16, 13, 18], target: [0, 1, 0] },
    units: [
      unit(
        "l-fridge1",
        "Холодильная камера · А",
        "Sovutish kamerasi · A",
        "fridge",
        -3.5,
        -3,
        4,
      ),
      unit(
        "l-fridge2",
        "Холодильная камера · Б",
        "Sovutish kamerasi · B",
        "fridge",
        -1.5,
        -3,
        4,
      ),
      unit(
        "l-freezer1",
        "Морозильная секция · А",
        "Muzlatish bo‘limi · A",
        "freezer",
        1,
        -3,
        -18,
      ),
      unit(
        "l-freezer2",
        "Морозильная секция · Б",
        "Muzlatish bo‘limi · B",
        "freezer",
        3,
        -3,
        -18,
      ),
      unit("l-dry1", "Сырьё · ряд А", "Xomashyo · A qator", "dry", -3, 0),
      unit("l-dry2", "Сырьё · ряд Б", "Xomashyo · B qator", "dry", 0, 0),
      unit("l-dry3", "Сырьё · ряд В", "Xomashyo · C qator", "dry", 3, 0),
      unit("l-pack", "Упаковка", "Qadoqlash", "packaging", -2, 3),
      unit(
        "l-dispatch",
        "Комплектация и отгрузка",
        "Yig‘ish va jo‘natish",
        "dispatch",
        2,
        3,
      ),
    ],
  },
];

const contents: Record<string, string[]> = {
  "s-fridge": ["napoleon", "honey", "choco", "cheesecake"],
  "s-dry": ["coffee", "syrup", "sugar", "cups"],
  "s-pack": ["boxes", "bags", "ribbon", "napkins"],
  "m-fridge1": ["napoleon", "honey", "choco", "cheesecake"],
  "m-fridge2": ["cream", "milk", "fitness", "eclair"],
  "m-freezer": ["croissant", "berry", "icecream", "butter"],
  "m-dry1": ["coffee", "tea", "sugar", "syrup"],
  "m-dry2": ["chocolate", "nuts", "cocoa", "powder"],
  "m-pack": ["boxes", "cups", "bags", "napkins"],
  "l-fridge1": ["napoleon", "honey", "choco", "cheesecake", "eclair"],
  "l-fridge2": ["cream", "milk", "fitness", "eclair", "cheesecake"],
  "l-freezer1": ["berry", "croissant", "dough", "butter"],
  "l-freezer2": ["icecream", "berry", "butter", "dough"],
  "l-dry1": ["flour", "sugar", "powder", "cocoa", "nuts"],
  "l-dry2": ["chocolate", "flour", "nuts", "cocoa", "sugar"],
  "l-dry3": ["coffee", "tea", "syrup", "chocolate"],
  "l-pack": ["boxes", "cups", "bags", "napkins"],
  "l-dispatch": ["boxes", "napoleon", "honey", "choco"],
};

export function createSeed(now = new Date()): Slot[] {
  return warehouses.flatMap((warehouse, w) =>
    warehouse.units.flatMap((storage, u) =>
      contents[storage.id].map((productId, i) => {
        const capacity = w === 2 ? 40 : 20;
        const quantity =
          [6, 14, 0, 18, 3, 12, 16][(u * 3 + i + w) % 7] * (w === 2 ? 2 : 1);
        const perishable =
          storage.zone === "fridge" || storage.zone === "freezer";
        const expiry = new Date(now);
        expiry.setDate(
          expiry.getDate() +
            (storage.zone === "freezer" ? 90 : i === 1 ? 1 : 5 + i),
        );
        const target: Vec3 = [
          storage.position[0],
          0.5 + i * 0.45,
          storage.position[2],
        ];
        return {
          id: `${storage.id}-${i + 1}`,
          label: `${String.fromCharCode(65 + u)}-${String(i + 1).padStart(2, "0")}`,
          warehouseId: warehouse.id,
          unitId: storage.id,
          productId,
          quantity,
          minThreshold: capacity * 0.25,
          maxCapacity: capacity,
          expiresAt: perishable ? expiry.toISOString().slice(0, 10) : undefined,
          lastCountedAt: null,
          cameraFocus: {
            position: [target[0], target[1] + 1, target[2] + 3],
            target,
          },
        };
      }),
    ),
  );
}
