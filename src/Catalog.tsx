import { useEffect, useMemo, useState, type FormEvent } from "react";
import {
  PackagePlus,
  ListChecks,
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  Coffee,
  Search,
  X,
} from "lucide-react";
import {
  products,
  type Lang,
  type Product,
  type Slot,
  type Warehouse,
} from "./data";
import { catalogSnapshot } from "./catalog-data";
import { groupCatalog, type ProductFamily } from "./catalog-groups";
import { number } from "./i18n";
import { Dialog } from "./Dialog";
import { ProductVisual } from "./product-icons";
import type { Receipt } from "./inventory";

const copy = {
  ru: {
    all: "Все позиции",
    official: "Продукция Safia",
    bar: "Для напитков",
    internal: "Сырьё и расходники",
    search: "Название, категория или код товара",
    everyCategory: "Все категории",
    product: "Наименование",
    group: "Категория",
    stock: "На этом складе",
    receive: "Принять",
    noStock: "Не размещён",
    source: "Официальный каталог",
    snapshot: "Снимок каталога",
    pages: "страниц проверено",
    about: "О каталоге",
    note: "Названия и группы продукции взяты с сайта Safia. Состав запасов для напитков предложен для демо. Коды WEB и BAR — внутренние коды приложения.",
    receipt: "Приёмка товара",
    instruction: "Выберите товар для приёмки",
    zone: "Куда разместить",
    quantity: "Поступило",
    expiry: "Годен до (если указан на упаковке)",
    min: "Минимальный запас",
    capacity: "Вместимость",
    confirm: "Принять на склад",
    cancel: "Отмена",
    close: "Закрыть",
    receiptNote:
      "Укажите фактическое количество и срок с упаковки. При совпадении товара, зоны и срока поступление увеличит существующий остаток.",
    noResults: "Ничего не найдено",
    clear: "Сбросить поиск",
    invalid: "Проверьте выделенные поля.",
    errQuantity: "Укажите, сколько поступило — больше нуля.",
    errMin: "Минимальный запас не может быть отрицательным.",
    errCapacity: "Вместимость должна быть больше нуля.",
    errCapacityLow: "Вместимость меньше минимального запаса.",
    errExpiry: "Срок годности уже прошёл. Проверьте дату на упаковке.",
    total: "записей",
    names: "наименований",
    page: "Страница",
    of: "из",
    unknown: "Не указан",
    choose: "Выбрать",
    records: "Записей",
    compare: "Выберите запись каталога",
    compareHint:
      "На сайте есть несколько записей с этим названием. Сравните фото, категорию и остаток. Каждая запись учитывается отдельно.",
    record: "Запись",
    sourceRecord: "Открыть источник",
    previousPage: "Предыдущая страница",
    nextPage: "Следующая страница",
  },
  uz: {
    all: "Barcha mahsulotlar",
    official: "Safia mahsulotlari",
    bar: "Ichimliklar uchun",
    internal: "Xomashyo va materiallar",
    search: "Nom, kategoriya yoki mahsulot kodi",
    everyCategory: "Barcha kategoriyalar",
    product: "Nomi",
    group: "Kategoriya",
    stock: "Shu omborda",
    receive: "Qabul qilish",
    noStock: "Joylashtirilmagan",
    source: "Rasmiy katalog",
    snapshot: "Katalog nusxasi",
    pages: "sahifa tekshirildi",
    about: "Katalog haqida",
    note: "Mahsulot nomlari va guruhlari Safia saytidan olingan. Ichimlik zaxiralari demo uchun taklif qilingan. WEB va BAR kodlari ilovaning ichki kodlari.",
    receipt: "Mahsulotni qabul qilish",
    instruction: "Qabul qilish uchun mahsulotni tanlang",
    zone: "Joylashtirish zonasi",
    quantity: "Kelgan miqdor",
    expiry: "Yaroqlilik (qadoqda ko‘rsatilgan bo‘lsa)",
    min: "Eng kam zaxira",
    capacity: "Sig‘im",
    confirm: "Omborga qabul qilish",
    cancel: "Bekor qilish",
    close: "Yopish",
    receiptNote:
      "Haqiqiy miqdor va qadoqdagi muddatni kiriting. Mahsulot, zona va muddat mos kelsa mavjud qoldiq oshiriladi.",
    noResults: "Hech narsa topilmadi",
    clear: "Qidiruvni tiklash",
    invalid: "Belgilangan maydonlarni tekshiring.",
    errQuantity: "Kelgan miqdorni kiriting — noldan katta.",
    errMin: "Eng kam zaxira manfiy bo‘lishi mumkin emas.",
    errCapacity: "Sig‘im noldan katta bo‘lishi kerak.",
    errCapacityLow: "Sig‘im eng kam zaxiradan kichik.",
    errExpiry: "Yaroqlilik muddati o‘tgan. Qadoqdagi sanani tekshiring.",
    total: "yozuv",
    names: "nom",
    page: "Sahifa",
    of: "/",
    unknown: "Ko‘rsatilmagan",
    choose: "Tanlash",
    records: "Yozuvlar",
    compare: "Katalog yozuvini tanlang",
    compareHint:
      "Saytda shu nomli bir nechta yozuv bor. Rasm, kategoriya va qoldiqni solishtiring. Har bir yozuv alohida hisoblanadi.",
    record: "Yozuv",
    sourceRecord: "Manbani ochish",
    previousPage: "Oldingi sahifa",
    nextPage: "Keyingi sahifa",
  },
};
const units = {
  ru: { pcs: "шт", kg: "кг", pack: "уп", l: "л" },
  uz: { pcs: "dona", kg: "kg", pack: "qadoq", l: "l" },
};
const PAGE_SIZE = 24;

export function Catalog({
  warehouse,
  slots,
  lang,
  receive,
}: {
  warehouse: Warehouse;
  slots: Slot[];
  lang: Lang;
  receive: (receipt: Receipt) => boolean;
}) {
  const t = copy[lang];
  const [query, setQuery] = useState("");
  const [kind, setKind] = useState("all");
  const [group, setGroup] = useState("");
  const [page, setPage] = useState(0);
  const [selected, setSelected] = useState<Product | null>(null);
  const [comparing, setComparing] = useState<ProductFamily | null>(null);
  const groups = useMemo(
    () =>
      [
        ...new Map(
          products.filter((p) => p.group).map((p) => [p.group!.ru, p.group!]),
        ).values(),
      ].sort((a, b) => a.ru.localeCompare(b.ru)),
    [],
  );
  const results = useMemo(
    () =>
      products.filter((p) => {
        const matchesKind =
          kind === "all" ||
          (kind === "official" && p.source === "official") ||
          (kind === "bar" && p.beverageSupply) ||
          (kind === "internal" && p.source === "internal");
        const text =
          `${p.name.ru} ${p.name.uz} ${p.sku} ${p.group?.ru} ${p.group?.uz}`.toLocaleLowerCase();
        return (
          matchesKind &&
          (!group || p.group?.ru === group) &&
          text.includes(query.trim().toLocaleLowerCase())
        );
      }),
    [query, kind, group],
  );
  const families = useMemo(() => groupCatalog(results), [results]);
  useEffect(() => setPage(0), [query, kind, group]);
  useEffect(() => {
    setSelected(null);
    setComparing(null);
  }, [warehouse.id]);
  const maxPage = Math.max(1, Math.ceil(families.length / PAGE_SIZE));
  const safePage = Math.min(page, maxPage - 1);
  const stockByProduct = new Map<string, number>();
  for (const slot of slots)
    stockByProduct.set(
      slot.productId,
      (stockByProduct.get(slot.productId) || 0) + slot.quantity,
    );
  const pagination = (
    <div className="catalog-page-controls">
      <span>
        {t.page} {safePage + 1} {t.of} {maxPage}
      </span>
      <button
        className="icon-button"
        aria-label={t.previousPage}
        disabled={safePage === 0}
        onClick={() => setPage(safePage - 1)}
      >
        <ChevronLeft size={18} />
      </button>
      <button
        className="icon-button"
        aria-label={t.nextPage}
        disabled={safePage >= maxPage - 1}
        onClick={() => setPage(safePage + 1)}
      >
        <ChevronRight size={18} />
      </button>
    </div>
  );
  return (
    <section className="catalog-section">
      <div className="catalog-instruction">
        <PackagePlus size={17} />
        {t.instruction}
      </div>
      <div className="catalog-tabs">
        {(["all", "official", "bar", "internal"] as const).map((value) => (
          <button
            key={value}
            className={kind === value ? "active" : ""}
            aria-pressed={kind === value}
            onClick={() => {
              setKind(value);
              setGroup("");
            }}
          >
            {value === "bar" && <Coffee size={15} />} {t[value]}
            <small>
              {
                products.filter(
                  (p) =>
                    value === "all" ||
                    (value === "official" && p.source === "official") ||
                    (value === "bar" && p.beverageSupply) ||
                    (value === "internal" && p.source === "internal"),
                ).length
              }
            </small>
          </button>
        ))}
      </div>
      {selected && (
        <ReceiptForm
          key={`${warehouse.id}-${selected.id}`}
          product={selected}
          warehouse={warehouse}
          slots={slots}
          lang={lang}
          receive={(receipt) => {
            if (receive(receipt)) {
              setSelected(null);
              return true;
            }
            return false;
          }}
          close={() => setSelected(null)}
        />
      )}
      {comparing && (
        <Dialog
          title={t.compare}
          close={() => setComparing(null)}
          closeLabel={t.close}
          wide
        >
          <div className="record-comparison">
            <h2>{comparing.records[0].name[lang]}</h2>
            <p>{t.compareHint}</p>
            <div className="record-grid">
              {comparing.records.map((product, index) => (
                <article className="record-card" key={product.id}>
                  <span className="product-icon large">
                    <ProductVisual product={product} size={40} />
                  </span>
                  <span className="eyebrow">
                    {t.record} {index + 1}
                  </span>
                  <h3>{product.group?.[lang]}</h3>
                  <code>{product.sku}</code>
                  <p>
                    {t.stock}
                    <strong>
                      {stockByProduct.has(product.id)
                        ? `${number(stockByProduct.get(product.id)!, lang)} ${units[lang][product.unit]}`
                        : t.noStock}
                    </strong>
                  </p>
                  {product.sourceUrl && (
                    <a
                      href={product.sourceUrl}
                      target="_blank"
                      rel="noreferrer"
                    >
                      {t.sourceRecord}
                      <ArrowUpRight size={13} />
                    </a>
                  )}
                  <button
                    className="primary full"
                    aria-label={`${t.choose} ${product.sku}`}
                    onClick={() => {
                      setComparing(null);
                      setSelected(product);
                    }}
                  >
                    {t.choose}
                    <ListChecks size={16} />
                  </button>
                </article>
              ))}
            </div>
          </div>
        </Dialog>
      )}
      <div className="stock-panel">
        <div className="stock-toolbar">
          <div className="search-field">
            <Search size={18} />
            <input
              aria-label={t.search}
              placeholder={t.search}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
            {query && (
              <button
                className="icon-button"
                aria-label={t.clear}
                onClick={() => setQuery("")}
              >
                <X size={16} />
              </button>
            )}
          </div>
          <select
            className="zone-select"
            aria-label={t.group}
            value={group}
            onChange={(e) => setGroup(e.target.value)}
          >
            <option value="">{t.everyCategory}</option>
            {groups.map((g) => (
              <option key={g.ru} value={g.ru}>
                {g[lang]}
              </option>
            ))}
          </select>
        </div>
        <div className="catalog-results-bar">
          <span>
            {families.length} {t.names}
            <small>
              {results.length} {t.total}
            </small>
          </span>
          {pagination}
        </div>
        {families.length === 0 ? (
          <div className="empty-state">
            <Search size={25} />
            <h3>{t.noResults}</h3>
          </div>
        ) : (
          <div className="table-scroll">
            <table className="catalog-table">
              <thead>
                <tr>
                  <th>{t.product}</th>
                  <th>{t.group}</th>
                  <th>{t.stock}</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {families
                  .slice(safePage * PAGE_SIZE, (safePage + 1) * PAGE_SIZE)
                  .map((family) => {
                    const product = family.records[0];
                    const assigned = family.records.filter((p) =>
                      stockByProduct.has(p.id),
                    );
                    const stock = assigned.reduce(
                      (sum, p) => sum + (stockByProduct.get(p.id) || 0),
                      0,
                    );
                    const stockLabel = assigned.length
                      ? `${number(stock, lang)} ${units[lang][product.unit]}`
                      : t.noStock;
                    const action =
                      family.records.length > 1 ? t.choose : t.receive;
                    return (
                      <tr key={family.key}>
                        <td>
                          <div className="catalog-product">
                            <span
                              className="product-icon"
                              style={{
                                color: product.accentColor,
                                background: `${product.accentColor}15`,
                              }}
                            >
                              <ProductVisual product={product} size={24} />
                            </span>
                            <span>
                              <strong>{product.name[lang]}</strong>
                              <small className="block-muted">
                                {family.records.length > 1
                                  ? `${t.records}: ${family.records.length}`
                                  : product.sku}
                              </small>
                              <small className="catalog-mobile-meta">
                                {product.group?.[lang]} · {stockLabel}
                              </small>
                            </span>
                          </div>
                        </td>
                        <td>{product.group?.[lang]}</td>
                        <td className="numeric">{stockLabel}</td>
                        <td>
                          <button
                            className="receive-button"
                            aria-label={`${action}: ${product.name[lang]}`}
                            onClick={() =>
                              family.records.length > 1
                                ? setComparing(family)
                                : setSelected(product)
                            }
                          >
                            {family.records.length > 1 ? (
                              <ListChecks size={17} />
                            ) : (
                              <PackagePlus size={17} />
                            )}
                            <span>{action}</span>
                          </button>
                        </td>
                      </tr>
                    );
                  })}
              </tbody>
            </table>
          </div>
        )}
        <div className="catalog-pagination">{pagination}</div>
      </div>
      <details className="catalog-provenance">
        <summary>{t.about}</summary>
        <div className="catalog-source">
          <span>
            {t.snapshot} <strong>{catalogSnapshot.retrievedOn}</strong> ·{" "}
            {catalogSnapshot.pages} {t.pages}
          </span>
          <a href={catalogSnapshot.source} target="_blank" rel="noreferrer">
            {t.source}
            <ArrowUpRight size={14} />
          </a>
        </div>
        <p>{t.note}</p>
      </details>
    </section>
  );
}

type FieldError = "quantity" | "min" | "capacity" | "expiry";

function ReceiptForm({
  product,
  warehouse,
  slots,
  lang,
  receive,
  close,
}: {
  product: Product;
  warehouse: Warehouse;
  slots: Slot[];
  lang: Lang;
  receive: (receipt: Receipt) => boolean;
  close: () => void;
}) {
  const t = copy[lang];
  const [unitId, setUnitId] = useState(warehouse.units[0].id);
  const [quantity, setQuantity] = useState("");
  const [min, setMin] = useState("0");
  const [capacity, setCapacity] = useState("20");
  const [expiry, setExpiry] = useState("");
  const [errors, setErrors] = useState<Partial<Record<FieldError, string>>>({});
  const [failed, setFailed] = useState(false);
  const existing = slots.find(
    (s) =>
      s.productId === product.id &&
      s.unitId === unitId &&
      s.expiresAt === (expiry || undefined),
  );
  const step = product.unit === "kg" || product.unit === "l" ? 0.01 : 1;
  const unit = units[lang][product.unit];
  function clear(field: FieldError) {
    setFailed(false);
    setErrors((e) => ({ ...e, [field]: undefined }));
  }
  function validate() {
    const next: Partial<Record<FieldError, string>> = {};
    const q = Number(quantity.replace(",", "."));
    const m = Number(String(existing?.minThreshold ?? min).replace(",", "."));
    const c = Number(
      String(existing?.maxCapacity ?? capacity).replace(",", "."),
    );
    if (!quantity.trim() || !Number.isFinite(q) || q <= 0)
      next.quantity = t.errQuantity;
    if (!existing) {
      if (!String(min).trim() || !Number.isFinite(m) || m < 0)
        next.min = t.errMin;
      if (!String(capacity).trim() || !Number.isFinite(c) || c <= 0)
        next.capacity = t.errCapacity;
      else if (!next.min && c < m) next.capacity = t.errCapacityLow;
    }
    const now = new Date();
    const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
    if (expiry && expiry < today) next.expiry = t.errExpiry;
    return { next, q, m, c };
  }
  function submit(event: FormEvent) {
    event.preventDefault();
    const { next, q, m, c } = validate();
    setErrors(next);
    if (Object.keys(next).length) {
      const first = (Object.keys(next) as FieldError[])[0];
      document.getElementById(`receipt-${first}`)?.focus();
      return;
    }
    const ok = receive({
      warehouseId: warehouse.id,
      unitId,
      productId: product.id,
      quantity: q,
      minThreshold: m,
      maxCapacity: c,
      expiresAt: expiry || undefined,
    });
    if (!ok) setFailed(true);
  }
  const fieldProps = (field: FieldError) => ({
    id: `receipt-${field}`,
    "aria-invalid": errors[field] ? true : undefined,
    "aria-describedby": errors[field] ? `receipt-${field}-error` : undefined,
    className: errors[field] ? "input-invalid" : undefined,
  });
  const fieldError = (field: FieldError) =>
    errors[field] ? (
      <span className="field-hint-error" id={`receipt-${field}-error`}>
        {errors[field]}
      </span>
    ) : null;
  return (
    <Dialog title={t.receipt} close={close} wide closeLabel={t.close}>
      <form className="receipt-panel" onSubmit={submit} noValidate>
        <h2>{product.name[lang]}</h2>
        <p className="receipt-sku">
          {product.sku}
          {product.group ? ` · ${product.group[lang]}` : ""}
        </p>
        <div className="receipt-fields">
          <label>
            {t.quantity}, {unit}
            <input
              data-autofocus
              {...fieldProps("quantity")}
              type="number"
              inputMode="decimal"
              min={step}
              max="999999"
              step={step}
              value={quantity}
              placeholder="0"
              onChange={(e) => {
                setQuantity(e.target.value);
                clear("quantity");
              }}
            />
            {fieldError("quantity")}
          </label>
          <label>
            {t.zone}
            <select value={unitId} onChange={(e) => setUnitId(e.target.value)}>
              {warehouse.units.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.name[lang]}
                </option>
              ))}
            </select>
          </label>
          <label className="receipt-wide">
            {t.expiry}
            <input
              {...fieldProps("expiry")}
              type="date"
              value={expiry}
              onChange={(e) => {
                setExpiry(e.target.value);
                clear("expiry");
              }}
            />
            {fieldError("expiry")}
          </label>
          <label>
            {t.min}, {unit}
            <input
              {...fieldProps("min")}
              type="number"
              inputMode="decimal"
              min="0"
              max="999999"
              step={step}
              value={existing?.minThreshold ?? min}
              disabled={!!existing}
              onChange={(e) => {
                setMin(e.target.value);
                clear("min");
              }}
            />
            {fieldError("min")}
          </label>
          <label>
            {t.capacity}, {unit}
            <input
              {...fieldProps("capacity")}
              type="number"
              inputMode="decimal"
              min={step}
              max="999999"
              step={step}
              value={existing?.maxCapacity ?? capacity}
              disabled={!!existing}
              onChange={(e) => {
                setCapacity(e.target.value);
                clear("capacity");
              }}
            />
            {fieldError("capacity")}
          </label>
        </div>
        <p className="receipt-note">{t.receiptNote}</p>
        {failed && (
          <p className="field-error" role="alert">
            {t.invalid}
          </p>
        )}
        <div className="dialog-actions">
          <button type="button" className="secondary" onClick={close}>
            {t.cancel}
          </button>
          <button type="submit" className="primary">
            <PackagePlus size={17} />
            {t.confirm}
          </button>
        </div>
      </form>
    </Dialog>
  );
}
