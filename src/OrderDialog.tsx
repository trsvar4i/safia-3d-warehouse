import { useState } from "react";
import { Download, Upload, ShoppingBag } from "lucide-react";
import { Dialog } from "./Dialog";
import { productById, type Lang, type Slot, type Warehouse } from "./data";
import { dictionary } from "./i18n";
import { shortages, orderBlob, importOrder } from "./order";

export function OrderDialog({
  warehouse,
  slots,
  lang,
  close,
}: {
  warehouse: Warehouse;
  slots: Slot[];
  lang: Lang;
  close: () => void;
}) {
  const [lines, setLines] = useState(() => shortages(slots));
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const ru = lang === "ru";
  const invalid = lines.some(
    (line) =>
      !Number.isFinite(line.quantity) ||
      line.quantity < 0 ||
      line.quantity > 1_000_000 ||
      (["pcs", "pack"].includes(productById[line.productId].unit) &&
        !Number.isInteger(line.quantity)),
  );
  async function download() {
    setBusy(true);
    setMessage("");
    try {
      const blob = await orderBlob(warehouse, lines, lang);
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "Safia-order-" + warehouse.id + ".docx";
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 30000);
    } catch {
      setMessage(
        ru
          ? "Не удалось сформировать документ. Попробуйте ещё раз."
          : "Hujjat yaratilmadi. Qayta urinib ko‘ring.",
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <Dialog
      wide
      title={ru ? "Заказ на пополнение" : "To‘ldirish buyurtmasi"}
      close={close}
      closeLabel={dictionary[lang].close}
    >
      <div className="order-body">
        <p>
          {warehouse.name[lang]} · {warehouse.area} м²
        </p>
        <p className="order-note">
          {ru
            ? "До минимального запаса по всем местам хранения. Просроченный товар исключён. Проверьте количество перед отправкой поставщику."
            : "Barcha joylar bo‘yicha minimal zaxiragacha. Muddati o‘tgan mahsulotlar chiqarilgan. Yetkazib beruvchiga yuborishdan oldin miqdorni tekshiring."}
        </p>
        {lines.length ? (
          <div className="order-table">
            <table>
              <thead>
                <tr>
                  {(ru
                    ? ["Товар", "Доступно", "Минимум", "Заказать"]
                    : ["Mahsulot", "Mavjud", "Minimum", "Buyurtma"]
                  ).map((s) => (
                    <th key={s}>{s}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {lines.map((line, index) => (
                  <tr key={line.productId}>
                    <td>
                      {productById[line.productId].name[lang]}
                      <small>{productById[line.productId].sku}</small>
                    </td>
                    <td>{line.available}</td>
                    <td>{line.minimum}</td>
                    <td>
                      <input
                        type="number"
                        aria-label={
                          (ru ? "Заказать " : "Buyurtma ") +
                          productById[line.productId].name[lang]
                        }
                        min="0"
                        max="1000000"
                        step={
                          ["pcs", "pack"].includes(
                            productById[line.productId].unit,
                          )
                            ? "1"
                            : "0.001"
                        }
                        value={Number.isNaN(line.quantity) ? "" : line.quantity}
                        onChange={(e) =>
                          setLines((rows) =>
                            rows.map((row, i) =>
                              i === index
                                ? {
                                    ...row,
                                    quantity:
                                      e.target.value === ""
                                        ? NaN
                                        : Number(e.target.value),
                                  }
                                : row,
                            ),
                          )
                        }
                      />{" "}
                      {
                        dictionary[lang][
                          `unit_${productById[line.productId].unit}`
                        ]
                      }
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="order-empty">
            <ShoppingBag />
            <p>
              {ru
                ? "Запасов достаточно. Пополнение не требуется."
                : "Zaxira yetarli. To‘ldirish shart emas."}
            </p>
          </div>
        )}
        {invalid && (
          <p role="alert">
            {ru
              ? "Проверьте количество. Для штук и упаковок нужны целые числа."
              : "Miqdorni tekshiring. Dona va qadoqlar butun son bo‘lishi kerak."}
          </p>
        )}
        {message && <p role="status">{message}</p>}
        <div className="order-actions">
          <label className="secondary order-import">
            <Upload size={16} />
            {ru ? "Импорт DOCX" : "DOCX import"}
            <input
              type="file"
              accept=".docx"
              disabled={busy}
              onChange={async (e) => {
                const file = e.target.files?.[0];
                e.target.value = "";
                if (!file) return;
                setBusy(true);
                setMessage("");
                try {
                  setLines(await importOrder(file, slots, warehouse.id));
                  setMessage(
                    ru
                      ? "Черновик загружен. Проверьте количество. Остатки склада не изменены."
                      : "Qoralama yuklandi. Miqdorni tekshiring. Ombor qoldiqlari o‘zgarmadi.",
                  );
                } catch {
                  setMessage(
                    ru
                      ? "Не удалось прочитать заказ. Используйте DOCX, выгруженный для этого склада, с исходными столбцами и артикулами."
                      : "Buyurtma o‘qilmadi. Shu ombor uchun chiqarilgan DOCX faylidan foydalaning.",
                  );
                } finally {
                  setBusy(false);
                }
              }}
            />
          </label>
          <button
            className="primary"
            disabled={
              busy || invalid || !lines.some((line) => line.quantity > 0)
            }
            onClick={download}
          >
            <Download size={16} />
            {busy ? "…" : ru ? "Скачать DOCX" : "DOCX yuklash"}
          </button>
        </div>
      </div>
    </Dialog>
  );
}
