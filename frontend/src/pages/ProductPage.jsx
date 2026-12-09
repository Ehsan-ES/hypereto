import React from "react";
import { formatPrice, imageUrl } from "../data.js";
import MaterialIcon from "../components/MaterialIcon.jsx";
import QuantityButton from "../components/QuantityButton.jsx";
import ProductCard from "../components/ProductCard.jsx";

export default function ProductPage({ product, products, quantity, changeCart, onOpenProduct, onShop }) {
  if (!product) return <main className="container product-page-loading"><MaterialIcon name="progress_activity" size={32} /><p>در حال بارگذاری اطلاعات محصول…</p></main>;

  const alternatives = products.filter((item) => String(item.id) !== String(product.id));
  const sameCategory = alternatives.filter((item) => item.category === product.category);
  const similar = (sameCategory.length ? sameCategory : alternatives).slice(0, 4);
  const specifications = product.specifications && typeof product.specifications === "object" ? Object.entries(product.specifications).filter(([, value]) => value !== "" && value != null) : [];
  return <main className="container product-page">
    <nav className="product-page-breadcrumb" aria-label="مسیر صفحه"><button onClick={onShop}>فروشگاه</button><MaterialIcon name="chevron_left" size={16} /><span>{product.category}</span><MaterialIcon name="chevron_left" size={16} /><b>{product.title}</b></nav>
    <section className="product-page-main">
      <img className="product-page-image" src={imageUrl(product.image, 1000)} alt={product.title} />
      <div className="product-page-copy">
        <span className="product-category">{product.category}</span>
        <h1>{product.title}</h1>
        <div className="product-page-specs">
          <span><small>برند</small><b>{product.brand || "هایپرتو"}</b></span>
          <span><small>شناسهٔ کالا</small><b>{product.sku || "—"}</b></span>
          <span><small>وزن / حجم</small><b>{product.unit || "—"}</b></span>
          <span><small>موجودی قابل خرید</small><b>{Number(product.stockQuantity || 0).toLocaleString("fa-IR")} عدد</b></span>
        </div>
        <p>{product.description || "محصولی باکیفیت برای خرید روزانه؛ با خیال راحت به سبد خریدت اضافه کن."}</p>
        {specifications.length > 0 && <section className="product-specifications"><h2>مشخصات محصول</h2><dl>{specifications.map(([key, value]) => <div key={key}><dt>{key}</dt><dd>{String(value)}</dd></div>)}</dl></section>}
        <div className="product-page-price">{product.oldPrice > product.price && <del className="old-price">{formatPrice(product.oldPrice)}</del>}<strong>{formatPrice(product.price)}</strong>{product.discount > 0 && <span className="discount-pill">{Number(product.discount).toLocaleString("fa-IR")}٪ تخفیف</span>}</div>
        <div className="product-page-actions">{quantity > 0 && <QuantityButton value={quantity} onChange={(delta) => changeCart(product.id, delta)} />}{product.isAvailable === false ? <span className="out-of-stock">ناموجود</span> : <button className="dark-cta" onClick={() => changeCart(product.id, 1)}><MaterialIcon name="shopping_cart" size={18} /> افزودن به سبد خرید</button>}</div>
      </div>
    </section>
    {similar.length > 0 && <section className="similar-products"><h2>محصولات مشابه</h2><div className="product-grid">{similar.map((item) => <ProductCard key={item.id} product={item} changeCart={changeCart} cart={{ [item.id]: 0 }} onViewProduct={onOpenProduct} showQuickView={false} />)}</div></section>}
  </main>;
}
