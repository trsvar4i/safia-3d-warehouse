import { lazy, Suspense } from "react";
import { OrderDialog } from "./OrderDialog";
import "./warehouse-scene.css";
const WarehouseScene = lazy(() => import("./WarehouseScene"));
import { Catalog } from "./Catalog";
import { Dialog } from "./Dialog";
import { ThemeToggle } from "./ThemeToggle";
import { ProductVisual } from "./product-icons";
import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type ReactNode,
} from "react";
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Box,
  Check,
  CheckCheck,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  CircleAlert,
  Clock3,
  DoorOpen,
  History,
  LayoutGrid,
  Leaf,
  List,
  LogOut,
  Minus,
  Package,
  Plus,
  RotateCcw,
  Search,
  ShieldCheck,
  Snowflake,
  Sparkles,
  Warehouse as WarehouseIcon,
  X,
} from "lucide-react";
import {
  productById,
  warehouses,
  zoneNames,
  type Lang,
  type Product,
  type Slot,
  type Warehouse,
} from "./data";
import { dictionary, locale, number, type TextKey } from "./i18n";
import {
  changeQuantity,
  receiveProduct,
  confirmAudit,
  daysLeft,
  initialState,
  restoreState,
  startAudit,
  status,
  STORAGE_KEY,
  summary,
  validQuantity,
  type Audit,
  type Log,
  type LocalProfile,
  type Reason,
  type State,
} from "./inventory";

type Filter =
  "all" | "critical" | "dates" | "cold" | "dry" | "packaging" | "dispatch";
type Notice = { message: string; undoId?: string };
type Translate = (key: TextKey) => string;
const zoneIcons = {
  fridge: Snowflake,
  freezer: Snowflake,
  dry: WarehouseIcon,
  packaging: Package,
  dispatch: DoorOpen,
};

function ProductIcon({
  product,
  large = false,
}: {
  product: Product;
  large?: boolean;
}) {
  return (
    <span
      className={`product-icon ${large ? "large" : ""}`}
      style={{
        color: product.accentColor,
        backgroundColor: `${product.accentColor}15`,
      }}
    >
      <ProductVisual product={product} size={large ? 38 : 24} />
    </span>
  );
}
function Brand({ compact = false }: { compact?: boolean }) {
  return (
    <div className={`brand ${compact ? "compact" : ""}`}>
      <img
        className="brand-character"
        src="/brand/safia-girl.png"
        alt="Safia"
        width="72"
        height="72"
        decoding="async"
      />
      <span className="brand-divider" />
      <span className="brand-sub">
        SMART
        <br />
        STORAGE
      </span>
    </div>
  );
}
function Language({
  lang,
  onChange,
}: {
  lang: Lang;
  onChange: (lang: Lang) => void;
}) {
  return (
    <div className="language" aria-label="Language">
      {(["ru", "uz"] as const).map((l) => (
        <button
          key={l}
          className={lang === l ? "active" : ""}
          onClick={() => onChange(l)}
          aria-pressed={lang === l}
        >
          {l.toUpperCase()}
        </button>
      ))}
    </div>
  );
}
function Badge({ slot, t }: { slot: Slot; t: Translate }) {
  const value = status(slot);
  return (
    <span className={`badge ${value}`}>
      <i />
      {t(value)}
    </span>
  );
}
function Empty({
  title,
  hint,
  children,
}: {
  title: string;
  hint: string;
  children?: ReactNode;
}) {
  return (
    <div className="empty-state">
      <Search size={30} strokeWidth={1.2} />
      <h3>{title}</h3>
      <p>{hint}</p>
      {children}
    </div>
  );
}

function Auth({
  t,
  lang,
  setLang,
  localProfile,
  registerProfile,
  resumeProfile,
  openDemo,
}: {
  t: Translate;
  lang: Lang;
  setLang: (l: Lang) => void;
  localProfile: LocalProfile | null;
  registerProfile: (profile: LocalProfile) => void;
  resumeProfile: () => void;
  openDemo: () => void;
}) {
  const [newProfile, setNewProfile] = useState(false);
  const register = !localProfile || newProfile;
  const [name, setName] = useState("");
  const [contact, setContact] = useState("");
  const [error, setError] = useState(false);
  function submit(event: FormEvent) {
    event.preventDefault();
    if (!register) {
      resumeProfile();
      return;
    }
    const displayName = name.trim();
    const contactValue = contact.trim();
    if (!displayName) return;
    const validContact =
      /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contactValue) ||
      /^\+?[\d\s()-]{9,20}$/.test(contactValue);
    if (!validContact) {
      setError(true);
      return;
    }
    registerProfile({ name: displayName, contact: contactValue });
  }
  return (
    <main className="auth">
      <section className="auth-story">
        <Brand />
        <div className="auth-copy">
          <span className="eyebrow">SAFIA CAFE & BAKERY</span>
          <h1>{t("welcome")}</h1>
          <p>{t("loginIntro")}</p>
          <div className="pantry-art" aria-hidden="true">
            <div className="pantry-label">SAFIA · STORAGE</div>
            <div className="shelf-line">
              <span className="jar tall" />
              <span className="jar" />
              <span className="coffee-bag" />
              <span className="coffee-bag" />
            </div>
            <div className="shelf-line">
              <span className="cakebox" />
              <span className="cakebox" />
              <span className="cakebox" />
            </div>
            <div className="shelf-line">
              <span className="paper-bag" />
              <span className="paper-bag" />
              <span className="jar tall" />
            </div>
          </div>
        </div>
        <div className="auth-bottom">
          <Leaf size={17} />
          <span>{t("tagline")}</span>
        </div>
      </section>
      <section className="auth-form-side">
        <div className="auth-language">
          <ThemeToggle lang={lang} />
          <Language lang={lang} onChange={setLang} />
        </div>
        <form className="auth-form" onSubmit={submit}>
          <span className="eyebrow">SMART STORAGE</span>
          <h2>{register ? t("register") : t("login")}</h2>
          <p>
            {t("localProfile")} · {t("profileHint")}
          </p>
          {localProfile && (
            <div className="segmented">
              <button
                type="button"
                className={!register ? "selected" : ""}
                aria-pressed={!register}
                onClick={() => setNewProfile(false)}
              >
                {t("login")}
              </button>
              <button
                type="button"
                className={register ? "selected" : ""}
                aria-pressed={register}
                onClick={() => setNewProfile(true)}
              >
                {t("register")}
              </button>
            </div>
          )}
          {register && (
            <>
              <label>
                {t("name")}
                <input
                  autoComplete="name"
                  pattern=".*\S.*"
                  required
                  maxLength={50}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
              </label>
              <label>
                {t("contact")}
                <input
                  required
                  maxLength={100}
                  value={contact}
                  onChange={(e) => {
                    setContact(e.target.value);
                    setError(false);
                  }}
                  aria-invalid={error}
                  aria-describedby={
                    error ? "registration-contact-error" : undefined
                  }
                />
              </label>
              {error && (
                <p className="field-error" id="registration-contact-error">
                  {t("contactHint")}
                </p>
              )}
            </>
          )}
          <button className="primary full" type="submit">
            {register ? t("createProfile") : `${t("resumeAs")} ${localProfile?.name}`}
            <ArrowRight size={18} />
          </button>
          <div className="form-divider">
            <span>{t("demo")}</span>
          </div>
          <button
            type="button"
            className="secondary full"
            onClick={openDemo}
          >
            <Sparkles size={18} />
            {t("demoEnter")}
            <ArrowUpRight size={17} />
          </button>
          <p className="local-note">
            <ShieldCheck size={15} />
            {t("localNote")}
          </p>
        </form>
      </section>
    </main>
  );
}

function WarehouseCard({
  warehouse,
  slots,
  lang,
  t,
  open,
}: {
  warehouse: Warehouse;
  slots: Slot[];
  lang: Lang;
  t: Translate;
  open: () => void;
}) {
  const stats = summary(slots);
  return (
    <article className={`warehouse-card ${warehouse.id}`}>
      <div className="warehouse-card-top">
        <div className="warehouse-emblem">
          <WarehouseIcon size={39} strokeWidth={1.1} />
        </div>
        <span className="area">
          {warehouse.area} {t("areaUnit")}
        </span>
      </div>
      <div className="warehouse-card-body">
        <span className="eyebrow">{warehouse.subtitle[lang]}</span>
        <h2>{warehouse.name[lang]}</h2>
        <div className="warehouse-zones">
          {[...new Set(warehouse.units.map((u) => u.zone))].map((zone) => {
            const Icon = zoneIcons[zone];
            return (
              <span key={zone}>
                <Icon size={14} />
                {zoneNames[zone][lang]}
              </span>
            );
          })}
        </div>
        <div className="capacity-label">
          <span>{t("filled")}</span>
          <strong>{stats.filled}%</strong>
        </div>
        <div className="meter">
          <i style={{ width: `${Math.min(stats.filled, 100)}%` }} />
        </div>
        <div className="warehouse-meta">
          <span>
            {slots.length} {t("positions")}
          </span>
          <span className="attention">
            <i />
            {stats.attention} {t("needsAttention").toLowerCase()}
          </span>
        </div>
        <button className="primary full" onClick={open}>
          {t("open")}
          <ArrowRight size={17} />
        </button>
      </div>
    </article>
  );
}

function QuantityInput({
  slot,
  value,
  setValue,
  t,
  lang,
  id,
}: {
  slot: Slot;
  value: string;
  setValue: (s: string) => void;
  t: Translate;
  lang: Lang;
  id: string;
}) {
  const unit = productById[slot.productId].unit;
  const step = unit === "kg" || unit === "l" ? 0.1 : 1;
  const adjust = (delta: number) =>
    setValue(
      String(Math.max(0, Math.round((Number(value || 0) + delta) * 100) / 100)),
    );
  return (
    <>
      <label className="quantity-label" htmlFor={id}>
        {t("countEdit")}
      </label>
      <div className="quantity-control">
        <button
          type="button"
          aria-label={t("quantity") + " −"}
          disabled={Number(value) <= 0}
          onClick={() => adjust(-step)}
        >
          <Minus size={19} />
        </button>
        <div className="quantity-field">
          <input
            id={id}
            aria-label={t("quantity")}
            inputMode={unit === "kg" || unit === "l" ? "decimal" : "numeric"}
            type="number"
            min="0"
            max="999999"
            step={step}
            value={value}
            onFocus={(e) => e.currentTarget.select()}
            onChange={(e) => setValue(e.target.value)}
          />
          <span>{t(`unit_${unit}`)}</span>
        </div>
        <button
          type="button"
          aria-label={t("quantity") + " +"}
          onClick={() => adjust(step)}
          disabled={Number(value) >= 999999}
        >
          <Plus size={19} />
        </button>
      </div>
      <div className="quick-add">
        {[-10, -5, 5, 10].map((n) => (
          <button
            type="button"
            key={n}
            className={n < 0 ? "quick-minus" : undefined}
            disabled={n < 0 && Number(value) <= 0}
            aria-label={`${t("quantity")} ${n > 0 ? "+" : "−"}${number(Math.abs(n), lang)}`}
            onClick={() => adjust(n)}
          >
            {n > 0 ? "+" : "−"}
            {number(Math.abs(n), lang)}
          </button>
        ))}
      </div>
    </>
  );
}

export function App() {
  const [state, setState] = useState<State>(() => {
    try {
      return restoreState(localStorage.getItem(STORAGE_KEY));
    } catch {
      return initialState();
    }
  });
  const stateRef = useRef(state);
  const [storageError, setStorageError] = useState(false);
  const [warehouseId, setWarehouseId] = useState<string | null>(null);
  const [section, setSection] = useState<"inventory" | "history" | "catalog" | "scene">(
    "inventory",
  );
  const [filter, setFilter] = useState<Filter>("all");
  const [zone, setZone] = useState("all");
  const [query, setQuery] = useState("");
  const [view, setView] = useState<"cards" | "list">("cards");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [menu, setMenu] = useState(false);
  const [orderOpen, setOrderOpen] = useState(false);
  useEffect(() => {
    if (!menu) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setMenu(false);
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [menu]);
  const [resetOpen, setResetOpen] = useState(false);
  const [auditId, setAuditId] = useState<string | null>(null);
  const [notice, setNotice] = useState<Notice | null>(null);
  const lang = state.lang;
  const t: Translate = (key) => dictionary[lang][key];
  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);
  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(null), 6500);
    return () => clearTimeout(timer);
  }, [notice]);
  useEffect(() => {
    function sync(event: StorageEvent) {
      if (event.key === STORAGE_KEY) {
        const next = restoreState(event.newValue);
        stateRef.current = next;
        setState(next);
      }
    }
    window.addEventListener("storage", sync);
    return () => window.removeEventListener("storage", sync);
  }, []);
  function commit(update: (s: State) => State): State {
    let current = stateRef.current;
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw && !storageError) current = restoreState(raw);
    } catch {
      /* Memory state remains usable. */
    }
    const next = update(current);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      setStorageError(false);
    } catch {
      setStorageError(true);
    }
    stateRef.current = next;
    setState(next);
    return next;
  }
  function selectWarehouse(id: string | null) {
    setWarehouseId(id);
    setSelectedId(null);
    setFilter("all");
    setZone("all");
    setQuery("");
    setSection("inventory");
  }
  function updateQuantity(
    slot: Slot,
    value: number,
    reason: Reason,
    detail?: Log["detail"],
  ): boolean {
    let success = false;
    const next = commit((s) => {
      const current = s.slots.find((v) => v.id === slot.id);
      if (!current || current.quantity !== slot.quantity) {
        setNotice({ message: t("conflict") });
        return s;
      }
      if (!validQuantity(current, value)) return s;
      success = true;
      return changeQuantity(s, slot.id, value, reason, detail);
    });
    if (success)
      setNotice({
        message: `${t("saved")} · ${productById[slot.productId].name[lang]}`,
        undoId: next.logs[0]?.id,
      });
    return success;
  }
  function undo(id: string) {
    commit((s) => {
      const log = s.logs.find((l) => l.id === id);
      if (!log || s.logs.find((l) => l.slotId === log.slotId)?.id !== id) {
        setNotice({ message: t("undoConflict") });
        return s;
      }
      const next = changeQuantity(
        s,
        log.slotId,
        log.before,
        "adjustment",
        undefined,
        id,
      );
      setNotice({ message: t("undone") });
      return next;
    });
  }
  const warehouse = warehouses.find((w) => w.id === warehouseId);
  const slots = state.slots.filter((s) => s.warehouseId === warehouseId);
  const stats = summary(slots);
  const activeAudit = state.audits.find(
    (a) => a.warehouseId === warehouseId && !a.completedAt,
  );
  const lastAudit = state.audits.find(
    (a) => a.warehouseId === warehouseId && a.completedAt,
  );
  const audit = state.audits.find((a) => a.id === auditId);
  const selected = state.slots.find((s) => s.id === selectedId);
  const filtered = slots.filter((slot) => {
    const storage = warehouse!.units.find((u) => u.id === slot.unitId)!;
    const product = productById[slot.productId];
    const matchesQuery =
      `${product.name.ru} ${product.name.uz} ${product.sku} ${slot.label} ${storage.name[lang]}`
        .toLocaleLowerCase()
        .includes(query.trim().toLocaleLowerCase());
    const matchesFilter =
      filter === "all" ||
      (filter === "critical" && slot.quantity < slot.minThreshold) ||
      (filter === "dates" &&
        slot.quantity > 0 &&
        daysLeft(slot) !== null &&
        daysLeft(slot)! <= 2) ||
      (filter === "cold" && ["fridge", "freezer"].includes(storage.zone)) ||
      storage.zone === filter;
    return (
      matchesQuery && matchesFilter && (zone === "all" || slot.unitId === zone)
    );
  });
  // Problems first (empty/expired → expiring → low), shelf order otherwise.
  const priority = { empty: 0, expired: 0, expiring: 1, low: 2, available: 3 };
  filtered.sort((a, b) => priority[status(a)] - priority[status(b)]);
  const setLang = (lang: Lang) => commit((s) => ({ ...s, lang }));
  const registerProfile = (profile: LocalProfile) =>
    commit((s) => ({
      ...s,
      localProfile: profile,
      profile: { ...profile, demo: false },
    }));
  const resumeProfile = () =>
    commit((s) =>
      s.localProfile ? { ...s, profile: { ...s.localProfile, demo: false } } : s,
    );
  const openDemo = () =>
    commit((s) => ({
      ...s,
      profile: { name: t("demoGuest"), contact: "", demo: true },
    }));
  if (!state.profile)
    return (
      <>
        <Auth
          t={t}
          lang={lang}
          setLang={setLang}
          localProfile={state.localProfile}
          registerProfile={registerProfile}
          resumeProfile={resumeProfile}
          openDemo={openDemo}
        />
        {storageError && (
          <div className="storage-error" role="alert">
            {t("storageError")}
          </div>
        )}
      </>
    );
  return (
    <div className="app">
      <header className="main-header">
        <button
          className="brand-button"
          aria-label={t("warehouses")}
          onClick={() => selectWarehouse(null)}
        >
          <Brand compact />
        </button>
        <div className="header-right">
          {state.profile.demo && (
            <span className="demo-pill">
              <span />
              {t("demo")}
            </span>
          )}
          <ThemeToggle lang={lang} />
          <Language lang={lang} onChange={setLang} />
          <div className="profile-wrap">
            <button
              className="profile-button"
              aria-label={t("profile")}
              aria-expanded={menu}
              onClick={() => setMenu(!menu)}
            >
              <span className="avatar">
                {state.profile.name.slice(0, 1).toUpperCase()}
              </span>
              <span>{state.profile.name}</span>
              <ChevronDown size={15} />
            </button>
            {menu && (
              <>
                <button
                  className="menu-dismiss"
                  aria-label={t("close")}
                  onClick={() => setMenu(false)}
                />
                <div className="profile-menu">
                  <span>{t(state.profile.demo ? "demo" : "localProfile")}</span>
                  <strong>{state.profile.name}</strong>
                  <button
                    onClick={() => {
                      setMenu(false);
                      setResetOpen(true);
                    }}
                  >
                    <RotateCcw size={16} />
                    {t("reset")}
                  </button>
                  <button
                    onClick={() => {
                      commit((s) => ({ ...s, profile: null }));
                      selectWarehouse(null);
                      setMenu(false);
                    }}
                  >
                    <LogOut size={16} />
                    {t(
                      state.profile.demo && !state.localProfile
                        ? "createProfile"
                        : "logout",
                    )}
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      </header>
      {storageError && (
        <div className="storage-error" role="alert">
          {t("storageError")}
        </div>
      )}
      {!warehouse ? (
        <main className="lobby">
          <div className="lobby-heading">
            <div>
              <span className="eyebrow">
                {t("greeting")}, {state.profile.name}
              </span>
              <h1>{t("choose")}</h1>
              <p>{t("lobbyIntro")}</p>
            </div>
            <div className="date-mark">
              <span>
                {new Intl.DateTimeFormat(locale(lang), {
                  day: "numeric",
                  month: "long",
                }).format(new Date())}
              </span>
              <small>
                {new Intl.DateTimeFormat(locale(lang), {
                  weekday: "long",
                }).format(new Date())}
              </small>
            </div>
          </div>
          <div className="warehouse-grid">
            {warehouses.map((w) => (
              <WarehouseCard
                key={w.id}
                warehouse={w}
                slots={state.slots.filter((s) => s.warehouseId === w.id)}
                lang={lang}
                t={t}
                open={() => selectWarehouse(w.id)}
              />
            ))}
          </div>
          <div className="lobby-footer">
            <ShieldCheck size={17} />
            {t("localNote")}
            <span>SAFIA · SMART STORAGE</span>
          </div>
        </main>
      ) : (
        <div className="workspace">
          <aside className="sidebar">
            <button
              className="back-button"
              onClick={() => selectWarehouse(null)}
            >
              <ArrowLeft size={16} />
              {t("warehouses")}
            </button>
            <label className="warehouse-select">
              <WarehouseIcon size={19} />
              <select
                aria-label={t("warehouse")}
                value={warehouse.id}
                onChange={(e) => selectWarehouse(e.target.value)}
              >
                {warehouses.map((w) => (
                  <option value={w.id} key={w.id}>
                    {w.name[lang]}
                  </option>
                ))}
              </select>
              <ChevronDown size={15} />
            </label>
            <p className="sidebar-subtitle">{warehouse.subtitle[lang]}</p>
            <nav>
              <button
                className={section === "inventory" ? "nav-active" : ""}
                onClick={() => setSection("inventory")}
              >
                <LayoutGrid size={18} />
                <em className="nav-text">{t("inventory")}</em>
                <span>{slots.length}</span>
              </button>
              <button
                className={section === "history" ? "nav-active" : ""}
                onClick={() => setSection("history")}
              >
                <History size={18} />
                <em className="nav-text">{t("history")}</em>
              </button>
              <button
                className={section === "catalog" ? "nav-active" : ""}
                onClick={() => setSection("catalog")}
              >
                <Box size={18} />
                <em className="nav-text nav-long">
                  {lang === "ru" ? "Общий ассортимент" : "Umumiy assortiment"}
                </em>
                <em className="nav-short">
                  {lang === "ru" ? "Ассортимент" : "Assortiment"}
                </em>
              </button>
            </nav>
            {section === "inventory" && (
              <>
                <div className="filter-label">{t("zone")}</div>
                <div className="filter-list">
                  {(
                    [
                      "all",
                      "critical",
                      "dates",
                      "cold",
                      "dry",
                      "packaging",
                      "dispatch",
                    ] as Filter[]
                  )
                    .filter((f) => f !== "dispatch" || warehouse.id === "large")
                    .map((f) => {
                      const Icon = {
                        all: Box,
                        critical: CircleAlert,
                        dates: Clock3,
                        cold: Snowflake,
                        dry: WarehouseIcon,
                        packaging: Package,
                        dispatch: DoorOpen,
                      }[f];
                      return (
                        <button
                          key={f}
                          className={filter === f ? "filter-active" : ""}
                          onClick={() => {
                            setFilter(f);
                            setSection("inventory");
                          }}
                        >
                          <Icon size={17} />
                          {t(f)}
                          {f === "critical" && stats.low > 0 && (
                            <b className="count-dot">{stats.low}</b>
                          )}
                          {f === "dates" && stats.expiring > 0 && (
                            <b className="count-dot amber">{stats.expiring}</b>
                          )}
                        </button>
                      );
                    })}
                </div>
              </>
            )}
            <div className="sidebar-bottom">
              <span className="online-dot" />
              {t("localSync")}
              <small>
                {warehouse.area} {t("areaUnit")} · {slots.length}{" "}
                {t("shelfCount")}
              </small>
            </div>
          </aside>
          <main className="workspace-main">
            <div className="workspace-heading">
              <div>
                <div className="breadcrumbs">
                  {t("warehouse")}
                  <ChevronRight size={13} />
                  {warehouse.subtitle[lang]}
                </div>
                <h1>
                  {section === "catalog"
                    ? lang === "ru"
                      ? "Общий ассортимент"
                      : "Umumiy assortiment"
                    : section === "inventory"
                      ? t("stockTitle")
                      : t(section === "scene" ? "scene" : "history")}
                </h1>
                <p>
                  {section === "catalog"
                    ? lang === "ru"
                      ? "Продукция Safia, сырьё и расходники для кофейни."
                      : "Safia mahsulotlari, xomashyo va sarflov materiallari."
                    : section === "inventory"
                      ? t("stockHint")
                      : t(section === "scene" ? "sceneHint" : "historyHint")}
                </p>
              </div>
              {section === "inventory" && (
                <button
                  className="primary"
                  aria-label={activeAudit ? t("countResume") : t("countStart")}
                  onClick={() => {
                    const next = commit((s) => startAudit(s, warehouse.id));
                    setAuditId(
                      next.audits.find(
                        (a) => a.warehouseId === warehouse.id && !a.completedAt,
                      )!.id,
                    );
                  }}
                >
                  <CheckCheck size={18} />
                  <span className="desktop-label">
                    {activeAudit ? t("countResume") : t("countStart")}
                  </span>
                  <span className="mobile-label">
                    {lang === "ru"
                      ? activeAudit
                        ? "Продолжить"
                        : "Пересчёт"
                      : activeAudit
                        ? "Davom etish"
                        : "Sanash"}
                  </span>
                  {activeAudit && (
                    <small className="audit-progress-chip">
                      {Object.keys(activeAudit.results).length}/
                      {activeAudit.slotIds.length}
                    </small>
                  )}
                </button>
              )}
            </div>
            {section === "catalog" ? (
              <Catalog
                key={warehouse.id}
                warehouse={warehouse}
                slots={slots}
                lang={lang}
                receive={(receipt) => {
                  let success = false;
                  const next = commit((s) => {
                    const result = receiveProduct(s, receipt);
                    success = result !== s;
                    return result;
                  });
                  if (success)
                    setNotice({
                      message: `${t("saved")} · ${productById[receipt.productId].name[lang]}`,
                      undoId: next.logs[0]?.id,
                    });
                  return success;
                }}
              />
            ) : section === "scene" ? (
              <Suspense fallback={<p role="status">{lang === "ru" ? "Загружаем помещение…" : "Xona yuklanmoqda…"}</p>}>
                <WarehouseScene key={warehouse.id} warehouse={warehouse} slots={slots} lang={lang}
                  onBack={() => setSection("inventory")}
                  onSlot={setSelectedId} onOrder={() => setOrderOpen(true)} />
              </Suspense>
            ) : section === "inventory" ? (
              <>
                <div className="stats-grid">
                  <div className="stat-card">
                    <span className="stat-icon gold">
                      <Package size={21} />
                    </span>
                    <div>
                      <span>{t("statPositions")}</span>
                      <strong>
                        {slots.length}
                        <small>{t("shelfCount")}</small>
                      </strong>
                    </div>
                  </div>
                  <div className="stat-card">
                    <span className="stat-icon red">
                      <CircleAlert size={21} />
                    </span>
                    <div>
                      <span>{t("critical")}</span>
                      <strong>
                        {stats.low}
                        <small>{t("positions")}</small>
                      </strong>
                    </div>
                  </div>
                  <div className="stat-card">
                    <span className="stat-icon amber">
                      <Clock3 size={21} />
                    </span>
                    <div>
                      <span>{t("dates")}</span>
                      <strong>
                        {stats.expiring}
                        <small>{t("positions")}</small>
                      </strong>
                    </div>
                  </div>
                  <div className="stat-card fill-stat">
                    <div>
                      <span>{t("filled")}</span>
                      <strong>
                        {stats.filled}
                        <small>%</small>
                      </strong>
                    </div>
                    <div
                      className="fill-ring"
                      style={{
                        background: `conic-gradient(#b99b60 ${Math.min(stats.filled, 100)}%, var(--ring-track) 0)`,
                      }}
                    >
                      <span />
                    </div>
                  </div>
                </div>
                <section className="stock-panel">
                  <div className="stock-toolbar">
                    <div className="search-field">
                      <Search size={18} />
                      <input
                        aria-label={t("search")}
                        placeholder={t("search")}
                        value={query}
                        onChange={(e) => setQuery(e.target.value)}
                      />
                      {query && (
                        <button
                          className="icon-button"
                          aria-label={t("close")}
                          onClick={() => setQuery("")}
                        >
                          <X size={16} />
                        </button>
                      )}
                    </div>
                    <select
                      className="zone-select"
                      aria-label={t("zone")}
                      value={zone}
                      onChange={(e) => setZone(e.target.value)}
                    >
                      <option value="all">{t("everyZone")}</option>
                      {warehouse.units.map((u) => (
                        <option key={u.id} value={u.id}>
                          {u.name[lang]}
                        </option>
                      ))}
                    </select>
                    <div className="view-toggle">
                      <button
                        className={view === "cards" ? "active" : ""}
                        aria-label={t("cards")}
                        aria-pressed={view === "cards"}
                        onClick={() => setView("cards")}
                      >
                        <LayoutGrid size={18} />
                      </button>
                      <button
                        className={view === "list" ? "active" : ""}
                        aria-label={t("list")}
                        aria-pressed={view === "list"}
                        onClick={() => setView("list")}
                      >
                        <List size={20} />
                      </button>
                    </div>
                    <button className="secondary inventory-order" onClick={() => setOrderOpen(true)}>
                      <Package size={17} />{lang === "ru" ? "Заказ" : "Buyurtma"}
                    </button>
                    <button className="secondary scene-entry" onClick={() => setSection("scene")}>
                      <Box size={18} aria-hidden="true" />
                      {t("scene")}
                    </button>
                  </div>
                  <div className="results-label">
                    <span>
                      {t(query ? "searchResults" : filter)}{" "}
                      <b>{filtered.length}</b>
                    </span>
                    {(query || zone !== "all" || filter !== "all") && (
                      <button
                        onClick={() => {
                          setQuery("");
                          setFilter("all");
                          setZone("all");
                        }}
                      >
                        {t("clearFilters")}
                        <X size={13} />
                      </button>
                    )}
                  </div>
                  {filtered.length === 0 ? (
                    <Empty title={t("noResults")} hint={t("noResultsHint")} />
                  ) : view === "cards" ? (
                    <div className="product-grid">
                      {filtered.map((slot) => {
                        const product = productById[slot.productId],
                          unit = warehouse.units.find(
                            (u) => u.id === slot.unitId,
                          )!;
                        return (
                          <button
                            className={`product-card ${status(slot) === "empty" ? "is-empty" : ""}`}
                            key={slot.id}
                            onClick={() => setSelectedId(slot.id)}
                          >
                            <div className="product-card-head">
                              <ProductIcon product={product} />
                              <span className="shelf-code">{slot.label}</span>
                              <ArrowUpRight className="card-arrow" size={17} />
                            </div>
                            <div className="product-location">
                              {unit.name[lang]}
                              {unit.temperature !== undefined && (
                                <span>
                                  {unit.temperature > 0 ? "+" : ""}
                                  {unit.temperature}°C
                                </span>
                              )}
                            </div>
                            <h3>{product.name[lang]}</h3>
                            <div className="product-quantity">
                              {number(slot.quantity, lang)}
                              <small>{t(`unit_${product.unit}`)}</small>
                              <Badge slot={slot} t={t} />
                            </div>
                            <div className={`meter ${status(slot)}`}>
                              <i
                                style={{
                                  width: `${Math.min((slot.quantity / slot.maxCapacity) * 100, 100)}%`,
                                }}
                              />
                            </div>
                            <div className="product-card-footer">
                              <span>{product.sku}</span>
                              <span>
                                {slot.expiresAt
                                  ? `${t("expiryDate")} ${new Intl.DateTimeFormat(locale(lang), { day: "2-digit", month: "2-digit" }).format(new Date(slot.expiresAt + "T12:00:00"))}`
                                  : "—"}
                              </span>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="table-scroll">
                      <table>
                        <thead>
                          <tr>
                            <th>{t("product")}</th>
                            <th>{t("shelf")}</th>
                            <th>{t("quantity")}</th>
                            <th>{t("expiry")}</th>
                            <th>{t("status")}</th>
                            <th />
                          </tr>
                        </thead>
                        <tbody>
                          {filtered.map((slot) => {
                            const product = productById[slot.productId];
                            return (
                              <tr key={slot.id}>
                                <td>
                                  <button
                                    className="table-product"
                                    onClick={() => setSelectedId(slot.id)}
                                  >
                                    <ProductIcon product={product} />
                                    <span>
                                      <strong>{product.name[lang]}</strong>
                                      <small>{product.sku}</small>
                                    </span>
                                  </button>
                                </td>
                                <td>{slot.label}</td>
                                <td className="numeric">
                                  <strong>{number(slot.quantity, lang)}</strong>{" "}
                                  {t(`unit_${product.unit}`)}
                                </td>
                                <td>
                                  {slot.expiresAt
                                    ? new Intl.DateTimeFormat(locale(lang), {
                                        day: "numeric",
                                        month: "short",
                                      }).format(
                                        new Date(slot.expiresAt + "T12:00:00"),
                                      )
                                    : "—"}
                                </td>
                                <td>
                                  <Badge slot={slot} t={t} />
                                </td>
                                <td>
                                  <button
                                    className="icon-button"
                                    aria-label={`${t("product")} ${product.name[lang]}`}
                                    onClick={() => setSelectedId(slot.id)}
                                  >
                                    <ChevronRight size={18} />
                                  </button>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  )}
                </section>
                <footer className="workspace-footer">
                  <span>
                    {warehouse.name[lang]} · {slots.length} {t("positions")}
                  </span>
                  {lastAudit && (
                    <button onClick={() => setAuditId(lastAudit.id)}>
                      <CheckCheck size={14} />
                      {t("lastAudit")}
                      <ArrowUpRight size={14} />
                    </button>
                  )}
                </footer>
              </>
            ) : (
              <section className="history-panel">
                {state.logs.filter((l) => l.warehouseId === warehouse.id)
                  .length === 0 ? (
                  <Empty title={t("noHistory")} hint={t("noHistoryHint")}>
                    <button
                      className="secondary empty-action"
                      onClick={() => setSection("inventory")}
                    >
                      <LayoutGrid size={17} />
                      {lang === "ru"
                        ? "Перейти к остаткам"
                        : "Qoldiqlarga o‘tish"}
                    </button>
                  </Empty>
                ) : (
                  <div className="table-scroll">
                    <table className="history-table">
                      <thead>
                        <tr>
                          <th>{t("product")}</th>
                          <th>{t("change")}</th>
                          <th>{t("reason")}</th>
                          <th>{t("by")}</th>
                          <th>{t("when")}</th>
                          <th />
                        </tr>
                      </thead>
                      <tbody>
                        {state.logs
                          .filter((l) => l.warehouseId === warehouse.id)
                          .map((log) => {
                            const slot = state.slots.find(
                                (s) => s.id === log.slotId,
                              )!,
                              product = productById[slot.productId];
                            const undoable =
                              !log.undoOf &&
                              state.logs.find((l) => l.slotId === log.slotId)
                                ?.id === log.id;
                            return (
                              <tr key={log.id}>
                                <td>
                                  <strong>{product.name[lang]}</strong>
                                  <small className="block-muted">
                                    {slot.label}
                                  </small>
                                </td>
                                <td className="numeric">
                                  {number(log.before, lang)}
                                  <ArrowRight
                                    size={12}
                                    className="inline-icon"
                                  />
                                  {number(log.after, lang)}
                                  <small
                                    className={
                                      log.after >= log.before
                                        ? "positive"
                                        : "negative"
                                    }
                                  >
                                    {" "}
                                    ({log.after - log.before > 0 ? "+" : ""}
                                    {number(log.after - log.before, lang)})
                                  </small>
                                </td>
                                <td>
                                  {log.undoOf
                                    ? t("undone")
                                    : t(`reason_${log.reason}`)}
                                  {log.detail && (
                                    <small className="block-muted">
                                      {t(log.detail)}
                                    </small>
                                  )}
                                </td>
                                <td>{log.userName}</td>
                                <td>
                                  {new Intl.DateTimeFormat(locale(lang), {
                                    day: "2-digit",
                                    month: "short",
                                    hour: "2-digit",
                                    minute: "2-digit",
                                  }).format(new Date(log.timestamp))}
                                </td>
                                <td className="history-action">
                                  {undoable && (
                                    <button
                                      className="text-button undo-button"
                                      aria-label={`${t("undo")}: ${product.name[lang]}`}
                                      onClick={() => undo(log.id)}
                                    >
                                      <RotateCcw size={14} />
                                      {t("undo")}
                                    </button>
                                  )}
                                </td>
                              </tr>
                            );
                          })}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>
            )}
          </main>
        </div>
      )}
      {orderOpen && warehouse && <OrderDialog warehouse={warehouse} slots={slots} lang={lang} close={() => setOrderOpen(false)} />}
      {selected && warehouse && (
        <Inspector
          key={selected.id}
          slot={selected}
          warehouse={warehouse}
          t={t}
          lang={lang}
          close={() => setSelectedId(null)}
          update={updateQuantity}
        />
      )}
      {audit && (
        <AuditDialog
          audit={audit}
          state={state}
          t={t}
          lang={lang}
          close={() => setAuditId(null)}
          commit={commit}
          notify={(message) => setNotice({ message })}
        />
      )}
      {resetOpen && (
        <Dialog
          closeLabel={t("close")}
          title={t("resetTitle")}
          close={() => setResetOpen(false)}
        >
          <p className="dialog-copy">{t("resetBody")}</p>
          <div className="dialog-actions">
            <button className="secondary" onClick={() => setResetOpen(false)}>
              {t("cancel")}
            </button>
            <button
              className="danger"
              onClick={() => {
                commit((s) => ({
                  ...initialState(),
                  lang: s.lang,
                  profile: s.profile,
                  localProfile: s.localProfile,
                }));
                setResetOpen(false);
                setAuditId(null);
                setSelectedId(null);
                setNotice(null);
                selectWarehouse(null);
              }}
            >
              <RotateCcw size={17} />
              {t("resetConfirm")}
            </button>
          </div>
        </Dialog>
      )}
      {notice && (
        <div className="toast" role="status">
          <Check size={18} />
          <span>{notice.message}</span>
          {notice.undoId && (
            <button onClick={() => undo(notice.undoId!)}>{t("undo")}</button>
          )}
          <button
            className="icon-button"
            aria-label={t("close")}
            onClick={() => setNotice(null)}
          >
            <X size={15} />
          </button>
        </div>
      )}
    </div>
  );
}

function Inspector({
  slot,
  warehouse,
  t,
  lang,
  close,
  update,
}: {
  slot: Slot;
  warehouse: Warehouse;
  t: Translate;
  lang: Lang;
  close: () => void;
  update: (
    slot: Slot,
    value: number,
    reason: Reason,
    detail?: Log["detail"],
  ) => boolean;
}) {
  const [value, setValue] = useState(String(slot.quantity));
  const [reason, setReason] = useState<
    NonNullable<Log["detail"]> | "correction"
  >("defect");
  const [error, setError] = useState(false);
  const panel = useRef<HTMLDivElement>(null);
  const product = productById[slot.productId];
  const storage = warehouse.units.find((u) => u.id === slot.unitId)!;
  useEffect(() => {
    setValue(String(slot.quantity));
  }, [slot.quantity]);
  const valid = value.trim() !== "" && validQuantity(slot, Number(value));
  const decrease = valid && Number(value) < slot.quantity;
  useEffect(() => {
    if (decrease)
      panel.current?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }, [decrease]);
  // Increases save at once; a decrease waits for a reason so losses are logged.
  const save = (text: string) => {
    setValue(text);
    if (text.trim() !== "" && validQuantity(slot, Number(text))) {
      setError(false);
      if (Number(text) > slot.quantity) update(slot, Number(text), "restock");
    } else setError(true);
  };
  const confirmDecrease = () => {
    if (!decrease) return;
    update(
      slot,
      Number(value),
      reason === "correction" ? "adjustment" : "writeoff",
      reason === "correction" ? undefined : reason,
    );
  };
  return (
    <Dialog
      closeLabel={t("close")}
      title={`${storage.name[lang]} · ${slot.label}`}
      close={close}
    >
      <div className="inspector-product">
        <ProductIcon product={product} large />
        <span className="eyebrow">
          {product.sku}
          {storage.temperature !== undefined &&
            ` · ${storage.temperature > 0 ? "+" : ""}${storage.temperature}°C`}
        </span>
        <h2>{product.name[lang]}</h2>
        <Badge slot={slot} t={t} />
      </div>
      <div className="inspector-quantity">
        <QuantityInput
          slot={slot}
          value={value}
          setValue={save}
          t={t}
          lang={lang}
          id="edit-quantity"
        />
        {error && (
          <p className="field-error" role="alert">
            {t("invalidQuantity")}
          </p>
        )}
        {decrease ? (
          <div className="decrease-panel" ref={panel}>
            <p className="decrease-title">
              {t("decreaseTitle")}{" "}
              <strong>
                {number(
                  Math.round((slot.quantity - Number(value)) * 100) / 100,
                  lang,
                )}{" "}
                {t(`unit_${product.unit}`)}
              </strong>
            </p>
            <p className="decrease-hint">{t("decreaseHint")}</p>
            <div
              className="reason-options"
              role="radiogroup"
              aria-label={t("reason")}
            >
              {(["defect", "expiryReason", "other", "correction"] as const).map(
                (r) => (
                  <button
                    key={r}
                    role="radio"
                    aria-checked={reason === r}
                    className={reason === r ? "active" : ""}
                    onClick={() => setReason(r)}
                  >
                    {t(r)}
                  </button>
                ),
              )}
            </div>
            <div className="decrease-actions">
              <button
                className="secondary"
                onClick={() => {
                  setValue(String(slot.quantity));
                  setError(false);
                }}
              >
                {t("cancel")}
              </button>
              <button
                className={reason === "correction" ? "primary" : "danger"}
                onClick={confirmDecrease}
              >
                {reason === "correction"
                  ? t("decreaseSave")
                  : t("writeoffConfirm")}
              </button>
            </div>
          </div>
        ) : (
          !error && (
            <p className="save-note">
              <Check size={14} />
              {t("saved")}
            </p>
          )
        )}
      </div>
      <div className="inspector-info">
        <div>
          <span>{t("capacity")}</span>
          <strong>
            {number(slot.quantity, lang)} / {slot.maxCapacity}{" "}
            {t(`unit_${product.unit}`)}
          </strong>
        </div>
        <div className="meter">
          <i
            style={{
              width: `${Math.min((slot.quantity / slot.maxCapacity) * 100, 100)}%`,
            }}
          />
        </div>
        {slot.quantity > slot.maxCapacity && (
          <p className="field-error">{t("overCapacity")}</p>
        )}
        <div>
          <span>{t("threshold")}</span>
          <strong>
            {slot.minThreshold} {t(`unit_${product.unit}`)}
          </strong>
        </div>
        <div>
          <span>{t("expiryDate")}</span>
          <strong>
            {slot.expiresAt
              ? new Intl.DateTimeFormat(locale(lang), {
                  day: "numeric",
                  month: "long",
                  year: "numeric",
                }).format(new Date(slot.expiresAt + "T12:00:00"))
              : t("withoutExpiry")}
          </strong>
        </div>
        <div>
          <span>{t("lastCount")}</span>
          <strong>
            {slot.lastCountedAt
              ? new Intl.DateTimeFormat(locale(lang), {
                  day: "numeric",
                  month: "short",
                  hour: "2-digit",
                  minute: "2-digit",
                }).format(new Date(slot.lastCountedAt))
              : t("neverCounted")}
          </strong>
        </div>
      </div>
    </Dialog>
  );
}

function DiffNote({
  diff,
  unit,
  t,
  lang,
}: {
  diff: number;
  unit: string;
  t: Translate;
  lang: Lang;
}) {
  if (diff === 0)
    return (
      <p className="diff-note diff-none" aria-live="polite">
        <Check size={15} />
        {t("diffNone")}
      </p>
    );
  return (
    <p
      className={`diff-note ${diff < 0 ? "diff-less" : "diff-more"}`}
      aria-live="polite"
    >
      <CircleAlert size={15} />
      {t(diff < 0 ? "diffLess" : "diffMore")}{" "}
      <strong>
        {number(Math.abs(diff), lang)} {unit}
      </strong>
    </p>
  );
}

function AuditDialog({
  audit,
  state,
  t,
  lang,
  close,
  commit,
  notify,
}: {
  audit: Audit;
  state: State;
  t: Translate;
  lang: Lang;
  close: () => void;
  commit: (fn: (s: State) => State) => State;
  notify: (s: string) => void;
}) {
  const slotId = audit.slotIds[audit.cursor];
  const slot = state.slots.find((s) => s.id === slotId)!;
  const product = productById[slot.productId];
  const [value, setValue] = useState(
    String(audit.results[slotId] ?? slot.quantity),
  );
  useEffect(
    () => setValue(String(audit.results[slotId] ?? slot.quantity)),
    [slotId, audit.cursor, slot.quantity],
  );
  const differences = audit.slotIds.filter(
    (id) => audit.results[id] !== audit.baseline[id],
  );
  const warehouse = warehouses.find((w) => w.id === audit.warehouseId)!;
  const storage = warehouse.units.find((u) => u.id === slot.unitId)!;
  const last = audit.cursor === audit.slotIds.length - 1;
  const isValid = value.trim() !== "" && validQuantity(slot, Number(value));
  const pause = () => {
    if (!audit.completedAt) notify(t("confirmExit"));
    close();
  };
  return (
    <Dialog
      closeLabel={t("close")}
      title={t(audit.completedAt ? "auditComplete" : "countHeading")}
      close={pause}
      wide
    >
      {audit.completedAt ? (
        <div className="audit-result">
          <div className="success-seal">
            <CheckCheck size={38} />
          </div>
          <h2>{t("auditComplete")}</h2>
          <p>{t("auditSummary")}</p>
          <div className="audit-result-stats">
            <span>
              <strong>{audit.slotIds.length}</strong>
              {t("counted")}
            </span>
            <span>
              <strong>{differences.length}</strong>
              {t("differences")}
            </span>
          </div>
          {differences.length > 0 ? (
            <div className="audit-differences">
              <div className="difference-row difference-head">
                <span>{t("product")}</span>
                <span>
                  {t("before")} → {t("after")}
                </span>
              </div>
              {differences.map((id) => {
                const s = state.slots.find((s) => s.id === id)!;
                return (
                  <div className="difference-row" key={id}>
                    <span>
                      {productById[s.productId].name[lang]}
                      <small>{s.label}</small>
                    </span>
                    <strong>
                      {number(audit.baseline[id], lang)} →{" "}
                      {number(audit.results[id], lang)}
                    </strong>
                  </div>
                );
              })}
            </div>
          ) : (
            <p className="positive">
              <Check size={17} />
              {t("noDifferences")}
            </p>
          )}
          <button className="primary full" onClick={close}>
            {t("returnStock")}
            <ArrowRight size={18} />
          </button>
        </div>
      ) : (
        <>
          <div className="audit-progress-label">
            <span>{warehouse.name[lang]}</span>
            <strong>
              {t("step")} {audit.cursor + 1} {t("of")} {audit.slotIds.length}
            </strong>
          </div>
          <div className="meter audit-meter">
            <i
              style={{
                width: `${(Object.keys(audit.results).length / audit.slotIds.length) * 100}%`,
              }}
            />
          </div>
          <div className="audit-product">
            <ProductIcon product={product} large />
            <div>
              <span className="eyebrow">
                {storage.name[lang]} · {slot.label}
              </span>
              <h2>{product.name[lang]}</h2>
              <p>
                {t("system")}{" "}
                <strong>
                  {number(slot.quantity, lang)} {t(`unit_${product.unit}`)}
                </strong>
              </p>
            </div>
          </div>
          <p className="audit-question">{t("countActual")}</p>
          <QuantityInput
            slot={slot}
            value={value}
            setValue={setValue}
            t={t}
            lang={lang}
            id="audit-quantity"
          />
          {!isValid ? (
            <p className="field-error">{t("invalidQuantity")}</p>
          ) : (
            <DiffNote
              diff={Math.round((Number(value) - slot.quantity) * 100) / 100}
              unit={t(`unit_${product.unit}`)}
              t={t}
              lang={lang}
            />
          )}
          <div className="audit-actions">
            <button
              className="secondary"
              disabled={audit.cursor === 0}
              onClick={() =>
                commit((s) => ({
                  ...s,
                  audits: s.audits.map((a) =>
                    a.id === audit.id
                      ? { ...a, cursor: Math.max(0, a.cursor - 1) }
                      : a,
                  ),
                }))
              }
            >
              <ChevronLeft size={17} />
              {t("previous")}
            </button>
            <button
              className="primary"
              disabled={!isValid}
              onClick={() => {
                commit((s) => {
                  const current = s.slots.find((v) => v.id === slot.id);
                  const currentAudit = s.audits.find((a) => a.id === audit.id);
                  if (
                    current?.quantity !== slot.quantity ||
                    currentAudit?.cursor !== audit.cursor
                  ) {
                    notify(t("conflict"));
                    return s;
                  }
                  return confirmAudit(s, audit.id, Number(value));
                });
              }}
            >
              {t(
                last
                  ? "finish"
                  : Number(value) === slot.quantity
                    ? "correct"
                    : "next",
              )}
              {last ? <CheckCheck size={18} /> : <ArrowRight size={18} />}
            </button>
          </div>
          <button className="text-button full" onClick={pause}>
            {t("pause")}
          </button>
        </>
      )}
    </Dialog>
  );
}
