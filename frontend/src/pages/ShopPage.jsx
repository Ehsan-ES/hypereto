import React from "react";
import { useCmsData } from "../storefront/CmsContext.jsx";
import ProductCard from "../components/ProductCard.jsx";
import QuantityButton from "../components/QuantityButton.jsx";
import MaterialIcon from "../components/MaterialIcon.jsx";

export default function ShopPage({ changeCart, cart, onViewProduct, onQuickView, category: controlledCategory, setCategory: controlledSetCategory, sort: controlledSort, setSort: controlledSetSort, query: controlledQuery, setQuery: controlledSetQuery }) {
  const { products, categories } = useCmsData();
  const [localCategory, setLocalCategory] = React.useState("همه دسته‌ها");
  const [localSort, setLocalSort] = React.useState("پیشنهاد هایپرتو");
  const [localQuery, setLocalQuery] = React.useState("");
  const category = controlledCategory ?? localCategory;
  const setCategory = controlledSetCategory ?? setLocalCategory;
  const sort = controlledSort ?? localSort;
  const setSort = controlledSetSort ?? setLocalSort;
  const query = controlledQuery ?? localQuery;
  const setQuery = controlledSetQuery ?? setLocalQuery;
  let items = products.filter((item) => (category === "همه دسته‌ها" || item.category === category) && item.title.toLowerCase().includes(query.toLowerCase()));
  if (sort === "ارزان‌ترین") items = [...items].sort((a, b) => a.price - b.price);
  if (sort === "بیشترین تخفیف") items = [...items].sort((a, b) => b.discount - a.discount);

  return <main className="container shop-page">
    <div className="breadcrumb"><span>خانه</span><MaterialIcon name="chevron_left" size={14} /><b>فروشگاه</b></div>
    <div className="shop-heading"><div><span className="section-kicker">همه‌چیز برای سبد خریدت</span><h1>فروشگاه هایپرتو</h1><p>محصول مورد علاقه‌ات رو تازه و سریع پیدا کن.</p></div><div className="shop-count">{items.length.toLocaleString("fa-IR")} محصول</div></div>
    <div className="shop-toolbar"><div className="shop-categories"><button className={category === "همه دسته‌ها" ? "selected" : ""} onClick={() => setCategory("همه دسته‌ها")}>همه</button>{categories.map((item) => <button className={category === item.name ? "selected" : ""} key={item.id || item.name} onClick={() => setCategory(item.name)}><MaterialIcon name={item.iconName || "category"} size={16} /> {item.name}</button>)}</div><label className="sort-select"><MaterialIcon name="sort" size={16} /><select value={sort} onChange={(event) => setSort(event.target.value)}><option>پیشنهاد هایپرتو</option><option>ارزان‌ترین</option><option>بیشترین تخفیف</option></select><MaterialIcon name="keyboard_arrow_down" size={14} /></label></div>
    {query && <p className="search-results">نتایج جستجو برای «{query}»</p>}{items.length ? <div className="product-grid shop-grid">{items.map((item) => <ProductCard key={item.id} product={item} changeCart={changeCart} cart={cart} onViewProduct={onViewProduct} onQuickView={onQuickView} />)}</div> : <div className="empty-state"><MaterialIcon name="search" size={30} /><h3>چیزی پیدا نکردیم!</h3><p>عبارت جستجو یا فیلتر دسته‌بندی رو تغییر بده.</p></div>}
  </main>;
}
