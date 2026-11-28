import productImages from "./product-images.json";
import snapshot from "./safia-catalog.json";
import type { Product } from "./data";
import { toUzLatin } from "./latin";

export const catalogSnapshot = {
  source: snapshot.source,
  retrievedOn: snapshot.retrievedOn,
  pages: snapshot.pages.length,
  categoryCount: snapshot.categories.length,
};

const aliases: Record<string, string> = {
  napoleon: "78839a1d-c8ee-40ea-bdcf-d1ee950e4ef3",
  honey: "55a3377c-694d-41e7-a484-16c8a35e0b64",
  choco: "184d133d-ffc0-4c45-894c-117d3dbb0ce1",
  cheesecake: "97aded5b-c022-4035-992d-67d5e5fdfb90",
  eclair: "316ce1b7-00d3-461f-92de-a1a8f5324193",
  fitness: "358f4255-5099-4b99-b79d-a37a74bd6b4c",
};

const supplies: [string, string, string, Product["unit"]][] = [
  [
    "coffee-decaf",
    "Кофе без кофеина в зернах",
    "Kofeinsiz qahva donalari",
    "kg",
  ],
  ["milk-barista", "Молоко для кофе 3,2%", "Qahva uchun 3,2% sut", "l"],
  ["milk-lactosefree", "Молоко безлактозное", "Laktozasiz sut", "l"],
  ["milk-oat", "Овсяная основа Barista", "Barista suli asosi", "l"],
  ["milk-almond", "Миндальная основа Barista", "Barista bodom asosi", "l"],
  ["milk-coconut", "Кокосовая основа Barista", "Barista kokos asosi", "l"],
  ["tea-green", "Чай зелёный листовой", "Bargli ko‘k choy", "kg"],
  ["tea-black", "Чай чёрный листовой", "Bargli qora choy", "kg"],
  ["tea-herbal", "Чай травяной", "Giyohli choy", "kg"],
  ["tea-fruit", "Чай фруктовый", "Mevali choy", "kg"],
  ["matcha", "Матча-порошок", "Matcha kukuni", "kg"],
  [
    "hot-chocolate",
    "Смесь для горячего шоколада",
    "Issiq shokolad aralashmasi",
    "kg",
  ],
  ["syrup-vanilla", "Сироп ванильный", "Vanilli sirop", "l"],
  ["syrup-hazelnut", "Сироп фундук", "Funduk siropi", "l"],
  ["sauce-chocolate", "Соус шоколадный", "Shokoladli sous", "l"],
  ["sauce-caramel", "Соус карамельный", "Karamelli sous", "l"],
  [
    "puree-strawberry",
    "Пюре клубничное для напитков",
    "Ichimliklar uchun qulupnay pyuresi",
    "kg",
  ],
  [
    "puree-mango",
    "Пюре манго для напитков",
    "Ichimliklar uchun mango pyuresi",
    "kg",
  ],
  ["lemon", "Лимон свежий", "Yangi limon", "kg"],
  ["mint", "Мята свежая", "Yangi yalpiz", "kg"],
  ["honey-drinks", "Мёд для напитков", "Ichimliklar uchun asal", "kg"],
  ["sugar-sticks", "Сахар в стиках", "Stikdagi shakar", "pcs"],
  [
    "sweetener",
    "Сахарозаменитель порционный",
    "Porsiyali shakar o‘rnini bosuvchi",
    "pcs",
  ],
  ["ice", "Лёд пищевой", "Oziq-ovqat muzi", "kg"],
  [
    "water-filtered",
    "Вода фильтрованная для приготовления",
    "Tayyorlash uchun filtrlangan suv",
    "l",
  ],
  ["cups-350", "Стаканчики 350 мл", "350 ml stakanlar", "pcs"],
  ["cups-450", "Стаканчики 450 мл", "450 ml stakanlar", "pcs"],
  [
    "cups-cold",
    "Стаканы для холодных напитков",
    "Sovuq ichimliklar stakanlari",
    "pcs",
  ],
  ["lids-80", "Крышки для стаканов 80 мм", "80 mm stakan qopqoqlari", "pcs"],
  ["lids-90", "Крышки для стаканов 90 мм", "90 mm stakan qopqoqlari", "pcs"],
  [
    "lids-cold",
    "Крышки для холодных напитков",
    "Sovuq ichimliklar qopqoqlari",
    "pcs",
  ],
  ["stirrers", "Размешиватели", "Aralashtirgichlar", "pcs"],
  ["straws", "Трубочки", "Naychalar", "pcs"],
  [
    "cup-carriers",
    "Держатели для двух стаканов",
    "Ikki stakan uchun ushlagichlar",
    "pcs",
  ],
  ["tea-filters", "Фильтр-пакеты для чая", "Choy uchun filtr-paketlar", "pcs"],
];

export function buildCatalog(legacy: Product[]): Product[] {
  const categoryById = new Map(snapshot.categories.map((c) => [c.id, c]));
  const sourceToLegacy = Object.fromEntries(
    Object.entries(aliases).map(([id, sourceId]) => [sourceId, id]),
  );
  const official: Product[] = snapshot.products
    .filter(
      (p) =>
        !p.categoryIds.some((id) => {
          const category = categoryById.get(id)?.name.ru || "";
          return /кофе|напитки|кофе доставка/i.test(category);
        }),
    )
    .map((row) => {
      const category = categoryById.get(row.categoryIds[0]);
      const group = {
        ru: category?.name.ru || "Каталог Safia",
        uz: toUzLatin(
          category?.name.uz || category?.name.ru || "Safia katalogi",
        ),
      };
      const isCake = /торт/.test(group.ru) && !/пирож/.test(group.ru);
      return {
        id: sourceToLegacy[row.id] || `web-${row.id}`,
        sku: `WEB-${row.id.slice(0, 8).toUpperCase()}`,
        name: { ru: row.name.ru.trim(), uz: toUzLatin(row.name.uz.trim()) },
        category: /свеч|мерч/.test(group.ru.toLowerCase())
          ? "packaging"
          : isCake
            ? "cakes"
            : "pastries",
        visualType: isCake ? "cake_box" : "pastry_tray",
        unit: "pcs",
        accentColor: isCake ? "#b6975c" : "#b58f72",
        source: "official",
        sourceId: row.id,
        sourceUrl: `${snapshot.source}?category=${row.categoryIds[0]}`,
        image:
          "image" in row
            ? (productImages as Record<string, string>)[row.image as string]
            : undefined,
        group,
      };
    });
  const barIds = new Set([
    "coffee",
    "syrup",
    "milk",
    "cream",
    "sugar",
    "cocoa",
    "tea",
    "cups",
    "napkins",
  ]);
  const internal: Product[] = legacy
    .filter((p) => !aliases[p.id])
    .map((p) => ({
      ...p,
      category: p.category === "drinks" ? "ingredients" : p.category,
      source: "internal",
      group:
        p.category === "packaging"
          ? {
              ru: "Упаковка и расходники",
              uz: "Qadoqlash va sarflov materiallari",
            }
          : { ru: "Сырьё и ингредиенты", uz: "Xomashyo va masalliqlar" },
      beverageSupply: barIds.has(p.id),
    }));
  const bar: Product[] = supplies.map(([id, ru, uz, unit]) => {
    const packaging = /cups|lids|stirrers|straws|carriers|filters/.test(id);
    return {
      id,
      name: { ru, uz },
      sku: `BAR-${id.toUpperCase()}`,
      category: packaging ? "packaging" : "ingredients",
      visualType: packaging
        ? "pack_stack"
        : unit === "l"
          ? "cream_carton"
          : "coffee_bag",
      accentColor: packaging ? "#ac9166" : "#7c947c",
      unit,
      source: "internal",
      beverageSupply: true,
      group: { ru: "Запасы для напитков", uz: "Ichimliklar uchun zaxiralar" },
    };
  });
  return [...official, ...internal, ...bar];
}
