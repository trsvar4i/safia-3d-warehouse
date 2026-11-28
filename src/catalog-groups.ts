import type { Product } from "./data";

export interface ProductFamily {
  key: string;
  records: Product[];
}

/** Group names for browsing while preserving every source record for receipts. */
export function groupCatalog(products: Product[]): ProductFamily[] {
  const groups = new Map<string, ProductFamily>();
  for (const product of products) {
    const name = product.name.ru
      .normalize("NFKC")
      .trim()
      .replace(/[.!]+$/, "")
      .replace(/\s+/g, " ")
      .toLocaleLowerCase("ru");
    const key = `${product.source}:${name}:${product.unit}`;
    const family = groups.get(key);
    if (family) family.records.push(product);
    else groups.set(key, { key, records: [product] });
  }
  return [...groups.values()];
}
