import {
  CakeSlice,
  Candy,
  Citrus,
  Coffee,
  Cookie,
  Croissant,
  CupSoda,
  Dessert,
  Egg,
  Flame,
  Gift,
  IceCreamCone,
  Leaf,
  Milk,
  Package,
  Sandwich,
  Wheat,
  type LucideIcon,
} from "lucide-react";
import { useState } from "react";
import type { Product } from "./data";

// Order matters: the first matching rule wins.
const rules: [RegExp, LucideIcon][] = [
  [/свеч|мерч/, Flame],
  [/safia сет|комбо/, Gift],
  [/чизкейк|торт|рулет/, CakeSlice],
  [/эклер|пирожн|тарталет|кекс|вкусняш/, Dessert],
  [/печень|пряник|макарон/, Cookie],
  [/слоен|круассан|сладкая выпечка/, Croissant],
  [/хлеб|мук|дрожж/, Wheat],
  [/пирог|сытная|grab|кухн|сомс|блин/, Sandwich],
  [/морожен/, IceCreamCone],
  [/молок|сливк|основа|йогурт/, Milk],
  [/кофе|какао|шоколад/, Coffee],
  [/чай|матча|мят|ягод|пюре/, Leaf],
  [/лимон|апельсин|фрукт/, Citrus],
  [/сироп|соус|сахар|мёд|мед/, Candy],
  [/яйц/, Egg],
  [/стакан|крышк|трубоч|мешал|держател/, CupSoda],
];

/** Product photo from the Safia catalog, falling back to a category icon. */
export function ProductVisual({
  product,
  size,
}: {
  product: Product;
  size: number;
}) {
  const [state, setState] = useState<"loading" | "loaded" | "failed">(
    "loading",
  );
  const Icon = productIcon(product);
  const showPhoto = product.image && state !== "failed";
  return (
    <>
      {state !== "loaded" && <Icon size={size} strokeWidth={1.5} />}
      {showPhoto && (
        <img
          className={`product-photo ${state === "loaded" ? "loaded" : ""}`}
          src={product.image}
          alt=""
          loading="lazy"
          decoding="async"
          referrerPolicy="no-referrer"
          onLoad={() => setState("loaded")}
          onError={() => setState("failed")}
        />
      )}
    </>
  );
}

export function productIcon(product: Product): LucideIcon {
  const text =
    `${product.group?.ru ?? ""} ${product.name.ru}`.toLocaleLowerCase("ru");
  if (product.category === "packaging") {
    if (/свеч|мерч|цифр|топпер/.test(text)) return Flame;
    if (/стакан|крышк|трубоч|держател/.test(text)) return CupSoda;
    return Package;
  }
  for (const [re, icon] of rules) if (re.test(text)) return icon;
  if (product.category === "cakes") return CakeSlice;
  if (product.category === "pastries") return Croissant;
  if (product.beverageSupply) return Coffee;
  return Leaf;
}
