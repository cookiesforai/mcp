import type { Product } from "./types.ts";

export { PRODUCT_CATEGORIES, type Product, type ProductCategory } from "./types.ts";
export const productUrl = (p: Pick<Product, "slug">) => `/apps/${p.slug}`;
