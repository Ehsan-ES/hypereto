// import React from "react";
// import { useSearchParams } from "react-router-dom";
// import { useCmsData } from "../storefront/CmsContext.jsx";
// import ProductCard from "../components/ProductCard.jsx";
// import MaterialIcon from "../components/MaterialIcon.jsx";

// export default function ShopPage({ changeCart, cart, onViewProduct, onQuickView }) {
//   const { products, categories, config, loading } = useCmsData();
//   const [params, setParams] = useSearchParams();
//   const [sort, setSort] = React.useState("پیشنهاد هایپرتو");

//   const categoryParam = params.get("category") || "";
//   const subcategoryParam = params.get("subcategory") || "";
//   const brandParam = params.get("brand") || "";
//   const queryParam = params.get("q") || "";
//   const isDeal = params.get("deal") === "1";
//   const isSale = params.get("sale") === "1";

//   const rootCategories = categories.filter((c) => !c.parentId);
//   const currentRoot = categoryParam ? categories.find((c) => c.name === categoryParam && !c.parentId) : null;
//   const subcategories = currentRoot ? categories.filter((c) => c.parentId === currentRoot.id) : [];
//   const descendants = currentRoot ? categories.filter((c) => c.parentId === currentRoot.id).map((c) => c.name) : [];

//   const dealIds = (config?.dealProductIds || []).map(Number);
//   const saleIds = (config?.saleProductIds || []).map(Number);

//   let items = products;
//   if (isDeal) items = items.filter((p) => dealIds.includes(Number(p.id)));
//   else if (isSale) items = items.filter((p) => saleIds.includes(Number(p.id)));
//   else if (subcategoryParam) items = items.filter((p) => p.category === subcategoryParam);
//   else if (categoryParam) items = items.filter((p) => p.category === categoryParam || descendants.includes(p.category));

//   if (brandParam) items = items.filter((p) => p.brand === brandParam);
//   if (queryParam) items = items.filter((p) => (p.title || "").toLowerCase().includes(queryParam.toLowerCase()));

//   if (sort === "ارزان‌ترین") items = [...items].sort((a, b) => a.price - b.price);
//   if (sort === "بیشترین تخفیف") items = [...items].sort((a, b) => b.discount - a.discount);

//   const setCategory = (name) => {
//     const next = new URLSearchParams();
//     if (name && name !== "همه دسته‌ها") next.set("category", name);
//     setParams(next, { replace: false });
//   };
//   const setSubcategory = (name) => {
//     const next = new URLSearchParams(params);
//     if (name) next.set("subcategory", name);
//     else next.delete("subcategory");
//     setParams(next, { replace: false });
//   };
//   const clearBrand = () => {
//     const next = new URLSearchParams(params);
//     next.delete("brand");
//     setParams(next, { replace: false });
//   };

//   const scrollRef = React.useRef(null);
//   const scrollBy = (dir) => {
//     if (scrollRef.current) scrollRef.current.scrollBy({ left: dir * 300, behavior: "smooth" });
//   };

//   const emptyMessage = brandParam ? "محصولات این برند هنوز موجود نشده" : "چیزی پیدا نکردیم!";

//   return (
//     <main className="container shop-page">
//       <div className="breadcrumb"><span>خانه</span><MaterialIcon name="chevron_left" size={14} /><b>فروشگاه</b></div>
//       <div className="shop-heading">
//         <div><span className="section-kicker">همه‌چیز برای سبد خریدت</span><h1>فروشگاه هایپرتو</h1><p>محصول مورد علاقه‌ات رو تازه و سریع پیدا کن.</p></div>
//         <div className="shop-count">{loading ? "…" : `${items.length.toLocaleString("fa-IR")} محصول`}</div>
//       </div>

//       {/* ردیف دسته‌بندی اسکرول‌دار */}
//       { !loading && (
//       <div className="shop-cat-scroll">
//         <button className="shop-cat-scroll__btn" onClick={() => scrollBy(-1)} aria-label="اسکرول به راست"><MaterialIcon name="chevron_right" size={18} /></button>
//         <div className="shop-cat-scroll__track" ref={scrollRef}>
//           <button className={!categoryParam ? "selected" : ""} onClick={() => setCategory("همه دسته‌ها")}>همه</button>
//           {rootCategories.map((item) => (
//             <button className={categoryParam === item.name ? "selected" : ""} key={item.id || item.name} onClick={() => setCategory(item.name)}>
//               <MaterialIcon name={item.iconName || "category"} size={16} /> {item.name}
//             </button>
//           ))}
//         </div>
//         <button className="shop-cat-scroll__btn" onClick={() => scrollBy(1)} aria-label="اسکرول به چپ"><MaterialIcon name="chevron_left" size={18} /></button>
//       </div>
//       )}

//       {/* ردیف زیردسته */}
      
//       {!loading && subcategories.length > 0 && (
//         <div className="shop-subcat-row">
//           <button className={!subcategoryParam ? "selected" : ""} onClick={() => setSubcategory("")}>همه</button>
//           {subcategories.map((item) => (
//             <button className={subcategoryParam === item.name ? "selected" : ""} key={item.id || item.name} onClick={() => setSubcategory(item.name)}>{item.name}</button>
//           ))}
//         </div>
//       )}

//       {/* نشان برند فعال */}
//       {brandParam && (
//         <div className="shop-active-filters">
//           <span>برند: <b>{brandParam}</b></span>
//           <button onClick={clearBrand}>حذف فیلتر</button>
//         </div>
//       )}

//       {/* فیلتر مرتب‌سازی */}
//       <div className="shop-toolbar">
//         <label className="sort-select">
//           <MaterialIcon name="sort" size={16} />
//           <select value={sort} onChange={(event) => setSort(event.target.value)}>
//             <option>پیشنهاد هایپرتو</option>
//             <option>ارزان‌ترین</option>
//             <option>بیشترین تخفیف</option>
//           </select>
//           <MaterialIcon name="keyboard_arrow_down" size={14} />
//         </label>
//       </div>

//       {queryParam && <p className="search-results">نتایج جستجو برای «{queryParam}»</p>}
//       {loading ? (
//         <div className="shop-loading">
//           <MaterialIcon name="progress_activity" size={28} />
//           <p>در حال بارگذاری محصولات…</p>
//         </div>
//       ) : items.length ? (
//           <div className="product-grid shop-grid">
//             {items.map((item) => (
//               <ProductCard key={item.id} product={item} changeCart={changeCart} cart={cart} onViewProduct={onViewProduct} onQuickView={onQuickView} />
//             ))}
//           </div>
//         ) : (
//         <div className="empty-state"><MaterialIcon name="search" size={30} /><h3>{emptyMessage}</h3><p>عبارت جستجو یا فیلتر دسته‌بندی رو تغییر بده.</p></div>
//       )}
//     </main>
//   );
// }

import React, { Fragment } from "react";
import { useSearchParams } from "react-router-dom";
import { useCmsData } from "../storefront/CmsContext.jsx";
import ProductCard from "../components/ProductCard.jsx";
import MaterialIcon from "../components/MaterialIcon.jsx";

function getDescendantsRecursive(categories, parentId) {
  const names = new Set();
  if (parentId == null) return names;
  const visited = new Set([parentId]);
  let guard = 0;
  const walk = (pid) => {
    if (guard++ > 200) return;
    categories.forEach((c) => {
      if (c.parentId === pid && c.id !== pid && !visited.has(c.id)) {
        names.add(c.name);
        if (c.id != null) {
          visited.add(c.id);
          walk(c.id);
        }
      }
    });
  };
  walk(parentId);
  return names;
}

function buildPath(categories, catId) {
  const path = [];
  if (catId == null) return path;
  let current = categories.find((c) => c.id === catId);
  while (current) {
    path.unshift(current);
    current = current.parentId != null
      ? categories.find((c) => c.id === current.parentId)
      : null;
  }
  return path;
}

export default function ShopPage({ changeCart, cart, onViewProduct, onQuickView }) {
  const { products, categories, config, loading } = useCmsData();
  const [params, setParams] = useSearchParams();
  const [sort, setSort] = React.useState("پیشنهاد هایپرتو");

  const categoryParam = params.get("category") || "";
  const brandParam = params.get("brand") || "";
  const queryParam = params.get("q") || "";
  const isDeal = params.get("deal") === "1";
  const isSale = params.get("sale") === "1";

  const rootCategories = categories.filter((c) => !c.parentId);

  const currentCategory = categoryParam
    ? categories.find((c) => c.name === categoryParam)
    : null;

  const subcategories =
    currentCategory && currentCategory.id != null
      ? categories.filter((c) => c.parentId != null && c.parentId === currentCategory.id)
      : [];

  const descendants =
    currentCategory && currentCategory.id != null
      ? getDescendantsRecursive(categories, currentCategory.id)
      : new Set();

  const categoryPath =
    currentCategory && currentCategory.id != null
      ? buildPath(categories, currentCategory.id)
      : [];

  const dealIds = (config?.dealProductIds || []).map(Number);
  const saleIds = (config?.saleProductIds || []).map(Number);

  let items = products;
  if (isDeal) items = items.filter((p) => dealIds.includes(Number(p.id)));
  else if (isSale) items = items.filter((p) => saleIds.includes(Number(p.id)));
  else if (categoryParam) {
    items = items.filter(
      (p) => p.category === categoryParam || descendants.has(p.category)
    );
  }

  if (brandParam) items = items.filter((p) => p.brand === brandParam);
  if (queryParam)
    items = items.filter((p) => (p.title || "").toLowerCase().includes(queryParam.toLowerCase()));

  if (sort === "ارزان‌ترین") items = [...items].sort((a, b) => a.price - b.price);
  if (sort === "بیشترین تخفیف") items = [...items].sort((a, b) => b.discount - a.discount);

  const setCategory = (name) => {
    const next = new URLSearchParams();
    if (name && name !== "همه دسته‌ها") next.set("category", name);
    setParams(next, { replace: false });
  };
  const clearBrand = () => {
    const next = new URLSearchParams(params);
    next.delete("brand");
    setParams(next, { replace: false });
  };

  const scrollRef = React.useRef(null);
  const scrollBy = (dir) => {
    if (scrollRef.current) scrollRef.current.scrollBy({ left: dir * 300, behavior: "smooth" });
  };

  const emptyMessage = brandParam ? "محصولات این برند هنوز موجود نشده" : "چیزی پیدا نکردیم!";

  return (
    <main className="container shop-page">
      <div className="breadcrumb">
        <span>خانه</span>
        <MaterialIcon name="chevron_left" size={14} />
        <b>فروشگاه</b>
      </div>
      <div className="shop-heading">
        <div>
          <span className="section-kicker">همه‌چیز برای سبد خریدت</span>
          <h1>فروشگاه هایپرتو</h1>
          <p>محصول مورد علاقه‌ات رو تازه و سریع پیدا کن.</p>
        </div>
        <div className="shop-count">
          {loading ? "…" : `${items.length.toLocaleString("fa-IR")} محصول`}
        </div>
      </div>

      {!loading && (
        <div className="shop-cat-scroll">
          <button
            className="shop-cat-scroll__btn"
            onClick={() => scrollBy(-1)}
            aria-label="اسکرول به راست"
          >
            <MaterialIcon name="chevron_right" size={18} />
          </button>
          <div className="shop-cat-scroll__track" ref={scrollRef}>
            <button
              className={!categoryParam ? "selected" : ""}
              onClick={() => setCategory("همه دسته‌ها")}
            >
              همه
            </button>
            {rootCategories.map((item) => (
              <button
                className={categoryParam === item.name ? "selected" : ""}
                key={item.id ?? item.name}
                onClick={() => setCategory(item.name)}
              >
                <MaterialIcon name={item.iconName || "category"} size={16} /> {item.name}
              </button>
            ))}
          </div>
          <button
            className="shop-cat-scroll__btn"
            onClick={() => scrollBy(1)}
            aria-label="اسکرول به چپ"
          >
            <MaterialIcon name="chevron_left" size={18} />
          </button>
        </div>
      )}

      {!loading && categoryPath.length > 0 && (
        <div className="shop-path">
          {categoryPath.map((cat, idx) => (
            <Fragment key={cat.id ?? cat.name}>
              {idx > 0 && <MaterialIcon name="chevron_left" size={12} />}
              <button
                className={cat.name === categoryParam ? "current" : ""}
                onClick={() => setCategory(cat.name)}
              >
                {cat.name}
              </button>
            </Fragment>
          ))}
        </div>
      )}

      {!loading && subcategories.length > 0 && (
        <div className="shop-subcat-row">
          {subcategories.map((item) => (
            <button
              className={categoryParam === item.name ? "selected" : ""}
              key={item.id ?? item.name}
              onClick={() => setCategory(item.name)}
            >
              {item.name}
            </button>
          ))}
        </div>
      )}

      {brandParam && (
        <div className="shop-active-filters">
          <span>
            برند: <b>{brandParam}</b>
          </span>
          <button onClick={clearBrand}>حذف فیلتر</button>
        </div>
      )}

      <div className="shop-toolbar">
        <label className="sort-select">
          <MaterialIcon name="sort" size={16} />
          <select value={sort} onChange={(event) => setSort(event.target.value)}>
            <option>پیشنهاد هایپرتو</option>
            <option>ارزان‌ترین</option>
            <option>بیشترین تخفیف</option>
          </select>
          <MaterialIcon name="keyboard_arrow_down" size={14} />
        </label>
      </div>

      {queryParam && <p className="search-results">نتایج جستجو برای «{queryParam}»</p>}

      {loading ? (
        <div className="shop-loading">
          <MaterialIcon name="progress_activity" size={28} />
          <p>در حال بارگذاری محصولات…</p>
        </div>
      ) : items.length ? (
        <div className="product-grid shop-grid">
          {items.map((item) => (
            <ProductCard
              key={item.id}
              product={item}
              changeCart={changeCart}
              cart={cart}
              onViewProduct={onViewProduct}
              onQuickView={onQuickView}
            />
          ))}
        </div>
      ) : (
        <div className="empty-state">
          <MaterialIcon name="search" size={30} />
          <h3>{emptyMessage}</h3>
          <p>عبارت جستجو یا فیلتر دسته‌بندی رو تغییر بده.</p>
        </div>
      )}
    </main>
  );
}