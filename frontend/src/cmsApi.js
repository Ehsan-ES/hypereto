import {
  blogs as fallbackBlogs,
  categories as fallbackCategories,
  products as fallbackProducts,
} from "./data.js";

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "http://localhost:8000/api/v1";
const categoryIcons = {
  "میوه و سبزیجات": "nutrition",
  "لبنیات": "water_drop",
  "خواربار": "grocery",
  "آرایشی و بهداشتی": "spa",
  "تنقلات": "cookie",
  "نوشیدنی": "local_cafe",
};

// محصول خنثی برای حالت CMS آنلاین — وقتی فیلدی از CMS نیامد، از محصول دمو قرض نگیر (باگ P1-B).
const neutralProductFallback = {
  id: null,
  title: "",
  brand: "هایپرتو",
  category: "",
  price: 0,
  oldPrice: 0,
  discount: 0,
  unit: "",
  stockQuantity: 0,
  image: "",
  iconName: "inventory_2",
  badge: "",
};


async function getList(path, { maxPages = 20 } = {}) {
  const all = [];
  let url = `${API_BASE_URL}/${path}`;
  let pages = 0;
  while (url && pages < maxPages) {
    const response = await fetch(url);
    if (!response.ok) throw new Error(`CMS API returned ${response.status}`);
    const payload = await response.json();
    if (Array.isArray(payload)) {
      all.push(...payload);
      break;
    }
    all.push(...(payload.results || []));
    url = payload.next || null;
    pages += 1;
  }
  if (url) {
    console.warn(
      `[cmsApi] getList("${path}") hit maxPages=${maxPages} at ${all.length} items. ` +
      `Consider increasing maxPages or migrating to lazy load (phase 2).`
    );
  }
  return all;
}

export function normalizeProduct(item, index = 0, fallbackOverride = null) {
  const fallback = fallbackOverride || fallbackProducts[index % fallbackProducts.length];
  const price = Number(item.price || 0);
  const oldPrice = Number(item.compare_at_price || item.old_price || price);
  return {
    ...fallback,
    id: item.id,
    title: item.name,
    category: item.category_name || item.category || fallback.category,
    categoryId: item.category ?? null,
    price,
    oldPrice,
    discount: Number(item.discount_percent ?? (oldPrice > price ? Math.round((oldPrice - price) * 100 / oldPrice) : 0)),
    unit: item.unit || fallback.unit,
    image: item.image_url || fallback.image,
    images: Array.isArray(item.images)
      ? item.images
          .filter((img) => img && img.image_url)
          .map((img, i) => ({
            image_url: img.image_url,
            alt: img.alt || "",
            sort_order: Number(img.sort_order ?? i),
          }))
      : [],
    description: item.description || "",
    specifications: item.specifications && typeof item.specifications === "object" ? item.specifications : {},
    sku: item.sku || "",
    iconName: item.icon_name || "inventory_2",
    brand: item.brand || "",
    stockQuantity: Number(item.stock_quantity ?? fallback.stockQuantity ?? 0),
    isAvailable: item.is_available !== false && Number(item.stock_quantity ?? fallback.stockQuantity ?? 0) > 0,
    badge: item.is_featured ? "پیشنهاد ویژه" : fallback.badge,
  };
}

export async function fetchCmsProduct(id) {
  const response = await fetch(`${API_BASE_URL}/products/${encodeURIComponent(id)}/`);
  if (!response.ok) throw new Error(`Product API returned ${response.status}`);
  return normalizeProduct(await response.json(), 0, neutralProductFallback);
}

function normalizeCategory(item, index) {
  const fallback = fallbackCategories.find((category) => category.name === item.name) || fallbackCategories[index % fallbackCategories.length];
  return {
    ...fallback,
    id: item.id,
    name: item.name,
    parentId: item.parent ?? null,
    image: item.image_url || fallback.image,
    // iconName خالی می‌ماند اگر در DB ست نشده — تا مگامنو بتواند تشخیص دهد
    iconName: item.icon_name || "",
    sortOrder: Number(item.sort_order ?? 0),
  };
}

function normalizeArticle(item, index) {
  const fallback = fallbackBlogs[index % fallbackBlogs.length];
  const body = (item.body || fallback.body.join("\n\n")).split(/\n\s*\n/).map((part) => part.trim()).filter(Boolean);
  const publishedAt = item.published_at ? new Date(item.published_at) : null;
  return {
    ...fallback,
    id: item.id,
    title: item.title,
    category: item.category || "مجله",
    date: publishedAt ? new Intl.DateTimeFormat("fa-IR", { dateStyle: "medium" }).format(publishedAt) : fallback.date,
    time: `${Math.max(1, Math.ceil(body.join(" ").split(/\s+/).length / 180))} دقیقه مطالعه`,
    image: item.cover_image_url || fallback.image,
    excerpt: item.excerpt || body[0] || fallback.excerpt,
    body,
  };
}

export async function fetchCmsData() {
  const [productsResult, categoriesResult, articlesResult, blocksResult] = await Promise.allSettled([
    getList("products/"),
    getList("categories/"),
    getList("articles/"),
    getList("content-blocks/?content_page=home&placement=home"),
  ]);
  const products = productsResult.status === "fulfilled" && productsResult.value.length
    ? productsResult.value.map(normalizeProduct)
    : fallbackProducts;
  const categories = categoriesResult.status === "fulfilled" && categoriesResult.value.length
  ? categoriesResult.value
      .map(normalizeCategory)
      .sort((a, b) => {
        if (a.sortOrder !== b.sortOrder) return a.sortOrder - b.sortOrder;
        return String(a.name || "").localeCompare(String(b.name || ""), "fa");
      })
  : fallbackCategories.map((category, i) => ({
      ...category,
      iconName: categoryIcons[category.name] || "category",
      sortOrder: i,
    }));
  const articles = articlesResult.status === "fulfilled" && articlesResult.value.length
    ? articlesResult.value.map(normalizeArticle)
    : fallbackBlogs;
  const configBlock = blocksResult.status === "fulfilled"
    ? blocksResult.value.find((block) => block.key === "homepage-config")
    : null;
  return {
    products,
    categories,
    blogs: articles,
    config: configBlock?.content && typeof configBlock.content === "object" ? configBlock.content : {},
    cmsOnline: [productsResult, categoriesResult, articlesResult, blocksResult].some((result) => result.status === "fulfilled"),
  };
}

export { API_BASE_URL, categoryIcons };