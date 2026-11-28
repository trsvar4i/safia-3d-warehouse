import { productById, type Slot, type Lang, type Warehouse } from "./data";
import { daysLeft } from "./inventory";

export interface OrderLine {
  productId: string;
  available: number;
  minimum: number;
  quantity: number;
}
export function shortages(slots: Slot[]): OrderLine[] {
  const groups = new Map<string, OrderLine>();
  for (const slot of slots) {
    const row = groups.get(slot.productId) ?? {
      productId: slot.productId,
      available: 0,
      minimum: 0,
      quantity: 0,
    };
    const usable = (daysLeft(slot) ?? 0) < 0 ? 0 : slot.quantity;
    row.available += usable;
    row.minimum += slot.minThreshold;
    groups.set(slot.productId, row);
  }
  return [...groups.values()]
    .map((row) => ({
      ...row,
      quantity:
        Math.round(Math.max(0, row.minimum - row.available) * 1000) / 1000,
    }))
    .filter((row) => row.quantity > 0);
}
export async function orderBlob(
  warehouse: Warehouse,
  lines: OrderLine[],
  lang: Lang,
) {
  const {
    Document,
    Packer,
    Paragraph,
    TextRun,
    Table,
    TableRow,
    TableCell,
    WidthType,
    HeadingLevel,
  } = await import("docx");
  const ru = lang === "ru";
  const units = ru
    ? { pcs: "шт", kg: "кг", pack: "уп", l: "л" }
    : { pcs: "dona", kg: "kg", pack: "qadoq", l: "l" };
  const cell = (text: string, header = false) =>
    new TableCell({
      shading: header ? { fill: "EEE7DA" } : undefined,
      margins: { top: 110, bottom: 110, left: 100, right: 100 },
      children: [
        new Paragraph({
          children: [new TextRun({ text, bold: header, size: 20 })],
        }),
      ],
    });
  const selected = lines.filter((line) => line.quantity > 0);
  const doc = new Document({
    creator: "Safia Smart Storage",
    subject: "safia-order-v1:" + warehouse.id,
    styles: {
      default: {
        document: {
          run: { font: "Arial", size: 22 },
          paragraph: { spacing: { after: 160 } },
        },
      },
    },
    sections: [
      {
        properties: {
          page: { margin: { top: 1000, bottom: 1000, left: 850, right: 850 } },
        },
        children: [
          new Paragraph({
            text: ru
              ? "Заказ на пополнение склада"
              : "Omborni to‘ldirish buyurtmasi",
            heading: HeadingLevel.TITLE,
          }),
          new Paragraph({
            text: warehouse.name[lang] + " · " + warehouse.subtitle[lang],
          }),
          new Paragraph({
            text: new Intl.DateTimeFormat(ru ? "ru-RU" : "uz-UZ", {
              dateStyle: "long",
              timeZone: "Asia/Tashkent",
            }).format(new Date()),
          }),
          new Paragraph({
            text: ru
              ? "Пополнение до минимального запаса по сумме всех мест хранения. Просроченные остатки исключены из доступного количества. Количество к заказу согласовывается менеджером."
              : "Barcha saqlash joylari bo‘yicha minimal zaxiragacha to‘ldirish. Muddati o‘tgan mahsulotlar mavjud miqdorga kiritilmagan. Buyurtma miqdorini menejer tasdiqlaydi.",
          }),
          new Table({
            width: { size: 100, type: WidthType.PERCENTAGE },
            rows: [
              new TableRow({
                tableHeader: true,
                children: (ru
                  ? [
                      "Артикул",
                      "Товар",
                      "Доступно",
                      "Минимум",
                      "Заказать",
                      "Ед.",
                    ]
                  : [
                      "Artikul",
                      "Mahsulot",
                      "Mavjud",
                      "Minimum",
                      "Buyurtma",
                      "Birlik",
                    ]
                ).map((text) => cell(text, true)),
              }),
              ...selected.map(
                (line) =>
                  new TableRow({
                    cantSplit: true,
                    children: [
                      productById[line.productId].sku,
                      productById[line.productId].name[lang],
                      String(line.available),
                      String(line.minimum),
                      String(line.quantity),
                      units[productById[line.productId].unit],
                    ].map((text) => cell(text)),
                  }),
              ),
            ],
          }),
          new Paragraph({
            text: ru
              ? "Ответственный __________________    Подпись __________________"
              : "Mas’ul __________________    Imzo __________________",
            spacing: { before: 400 },
          }),
        ],
      },
    ],
  });
  return Packer.toBlob(doc);
}

export async function importOrder(
  file: File,
  slots: Slot[],
  warehouseId: string,
): Promise<OrderLine[]> {
  if (file.size > 5_000_000) throw new Error("file");
  const { default: JSZip } = await import("jszip");
  const zip = await JSZip.loadAsync(await file.arrayBuffer());
  const metadata = zip.file("docProps/core.xml");
  if (!metadata) throw new Error("warehouse");
  const core = new DOMParser().parseFromString(
    await metadata.async("string"),
    "application/xml",
  );
  const subject = core.getElementsByTagNameNS(
    "http://purl.org/dc/elements/1.1/",
    "subject",
  )[0]?.textContent;
  if (subject !== "safia-order-v1:" + warehouseId) throw new Error("warehouse");
  const entry = zip.file("word/document.xml");
  if (!entry) throw new Error("file");
  const xml = await entry.async("string");
  if (xml.length > 2_000_000) throw new Error("file");
  const doc = new DOMParser().parseFromString(xml, "application/xml");
  const ns = "http://schemas.openxmlformats.org/wordprocessingml/2006/main";
  const rows = [...doc.getElementsByTagNameNS(ns, "tr")];
  if (rows.length < 2 || rows.length > 2000) throw new Error("rows");
  const current = new Map(shortages(slots).map((row) => [row.productId, row]));
  const allowed = new Set(slots.map((slot) => slot.productId));
  const imported: OrderLine[] = [];
  const seen = new Set<string>();
  for (const row of rows.slice(1)) {
    const cells = [...row.getElementsByTagNameNS(ns, "tc")].map((cell) =>
      [...cell.getElementsByTagNameNS(ns, "t")]
        .map((t) => t.textContent)
        .join(""),
    );
    if (cells.length !== 6) throw new Error("columns");
    const product = Object.values(productById).find((p) => p.sku === cells[0]);
    const quantity = Number(cells[4].trim().replace(",", "."));
    if (
      !product ||
      !allowed.has(product.id) ||
      seen.has(product.id) ||
      !Number.isFinite(quantity) ||
      quantity <= 0 ||
      quantity > 1_000_000 ||
      (["pcs", "pack"].includes(product.unit) && !Number.isInteger(quantity))
    )
      throw new Error("data");
    seen.add(product.id);
    const matching = slots.filter((slot) => slot.productId === product.id);
    imported.push({
      productId: product.id,
      available: matching.reduce(
        (sum, slot) => sum + ((daysLeft(slot) ?? 0) < 0 ? 0 : slot.quantity),
        0,
      ),
      minimum: matching.reduce((sum, slot) => sum + slot.minThreshold, 0),
      ...current.get(product.id),
      quantity,
    });
  }
  return imported;
}
