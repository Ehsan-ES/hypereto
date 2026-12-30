// import React, { useEffect, useState } from "react";
// import { formatPrice, imageUrl } from "../data.js";
// import MaterialIcon from "../components/MaterialIcon.jsx";
// import QuantityButton from "../components/QuantityButton.jsx";
// import ProductCard from "../components/ProductCard.jsx";

// export default function ProductPage({ product, products, quantity, changeCart, onOpenProduct, onShop }) {
//   const [activeIndex, setActiveIndex] = useState(0);

//   useEffect(() => {
//     setActiveIndex(0);
//   }, [product?.id]);

//   if (!product) return <main className="container product-page-loading"><MaterialIcon name="progress_activity" size={32} /><p>در حال بارگذاری اطلاعات محصول…</p></main>;

//   const galleryImages = [];
//   const seen = new Set();
//   const extras = Array.isArray(product.images)
//     ? product.images.map((img) => img?.image_url).filter(Boolean)
//     : [];
//   for (const url of [product.image, ...extras]) {
//     if (!url || seen.has(url)) continue;
//     seen.add(url);
//     galleryImages.push(url);
//   }
//   const safeIndex = activeIndex >= 0 && activeIndex < galleryImages.length ? activeIndex : 0;
//   const activeImage = galleryImages[safeIndex] || product.image;
//   const hasGallery = galleryImages.length > 1;

//   const alternatives = products.filter((item) => String(item.id) !== String(product.id));
//   const sameCategory = alternatives.filter((item) => item.category === product.category);
//   const similar = (sameCategory.length ? sameCategory : alternatives).slice(0, 4);
//   const specifications = product.specifications && typeof product.specifications === "object" ? Object.entries(product.specifications).filter(([, value]) => value !== "" && value != null) : [];

//   return <main className="container product-page">
//     <nav className="product-page-breadcrumb" aria-label="مسیر صفحه"><button onClick={onShop}>فروشگاه</button><MaterialIcon name="chevron_left" size={16} /><span>{product.category}</span><MaterialIcon name="chevron_left" size={16} /><b>{product.title}</b></nav>
//     <section className="product-page-main">
//       <div className="product-detail-gallery">
//         <img className="product-page-image" src={imageUrl(activeImage, 1000)} alt={product.title} />
//         {hasGallery && (
//           <div className="product-detail-thumbs">
//             {galleryImages.map((src, idx) => (
//               <button
//                 key={`${src}-${idx}`}
//                 type="button"
//                 className={`product-detail-thumb ${idx === safeIndex ? "active" : ""}`}
//                 onClick={() => setActiveIndex(idx)}
//                 aria-label={`عکس ${idx + 1}`}
//               >
//                 <img src={imageUrl(src, 120)} alt="" />
//               </button>
//             ))}
//           </div>
//         )}
//       </div>
//       <div className="product-page-copy">
//         <span className="product-category">{product.category}</span>
//         <h1>{product.title}</h1>
//         <div className="product-page-specs">
//           <span><small>برند</small><b>{product.brand || "هایپرتو"}</b></span>
//           <span><small>شناسهٔ کالا</small><b>{product.sku || "—"}</b></span>
//           <span><small>وزن / حجم</small><b>{product.unit || "—"}</b></span>
//           <span><small>موجودی قابل خرید</small><b>{Number(product.stockQuantity || 0).toLocaleString("fa-IR")} عدد</b></span>
//         </div>
//         <p>{product.description || "محصولی باکیفیت برای خرید روزانه؛ با خیال راحت به سبد خریدت اضافه کن."}</p>
//         {specifications.length > 0 && <section className="product-specifications"><h2>مشخصات محصول</h2><dl>{specifications.map(([key, value]) => <div key={key}><dt>{key}</dt><dd>{String(value)}</dd></div>)}</dl></section>}
//         <div className="product-page-price">{product.oldPrice > product.price && <del className="old-price">{formatPrice(product.oldPrice)}</del>}<strong>{formatPrice(product.price)}</strong>{product.discount > 0 && <span className="discount-pill">{Number(product.discount).toLocaleString("fa-IR")}٪ تخفیف</span>}</div>
//         <div className="product-page-actions">{quantity > 0 && <QuantityButton value={quantity} onChange={(delta) => changeCart(product.id, delta)} />}{product.isAvailable === false ? <span className="out-of-stock">ناموجود</span> : <button className="dark-cta" onClick={() => changeCart(product.id, 1)}><MaterialIcon name="shopping_cart" size={18} /> افزودن به سبد خرید</button>}</div>
//       </div>
//     </section>
//     {similar.length > 0 && <section className="similar-products"><h2>محصولات مشابه</h2><div className="product-grid">{similar.map((item) => <ProductCard key={item.id} product={item} changeCart={changeCart} cart={{ [item.id]: 0 }} onViewProduct={onOpenProduct} showQuickView={false} />)}</div></section>}
//   </main>;
// }

import React, { useEffect, useState, Fragment } from "react";
import { useNavigate } from "react-router-dom";
import { useCmsData } from "../storefront/CmsContext.jsx";
import { formatPrice, imageUrl } from "../data.js";
import MaterialIcon from "../components/MaterialIcon.jsx";
import QuantityButton from "../components/QuantityButton.jsx";
import ProductCard from "../components/ProductCard.jsx";

function buildPath(categories, catId) {
  const path = [];
  if (catId == null) return path;
  const visited = new Set();
  let current = categories.find((c) => c.id === catId);
  let guard = 0;
  while(current && guard++ < 20){
    if (visited.has(current.id)) break;
    visited.add(current.id);
    path.unshift(current);
    current = current.parentId != null
      ? categories.find((c) => c.id === current.parentId)
      : null;
  }
  return path;
  }

export default function ProductPage({ product, products, quantity, changeCart, onOpenProduct, onShop }) {
  const { categories } = useCmsData();
  const navigate = useNavigate();
  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => {
    setActiveIndex(0);
  }, [product?.id]);

  if (!product) return <main className="container product-page-loading"><MaterialIcon name="progress_activity" size={32} /><p>در حال بارگذاری اطلاعات محصول…</p></main>;

  const galleryImages = [];
  const seen = new Set();
  const extras = Array.isArray(product.images)
    ? product.images.map((img) => img?.image_url).filter(Boolean)
    : [];
  for (const url of [product.image, ...extras]) {
    if (!url || seen.has(url)) continue;
    seen.add(url);
    galleryImages.push(url);
  }
  const safeIndex = activeIndex >= 0 && activeIndex < galleryImages.length ? activeIndex : 0;
  const activeImage = galleryImages[safeIndex] || product.image;
  const hasGallery = galleryImages.length > 1;

  const alternatives = products.filter((item) => String(item.id) !== String(product.id));
  const sameCategory = alternatives.filter((item) => item.category === product.category);
  const similar = (sameCategory.length ? sameCategory : alternatives).slice(0, 4);
  const specifications = product.specifications && typeof product.specifications === "object" ? Object.entries(product.specifications).filter(([, value]) => value !== "" && value != null) : [];

  // مسیر دسته‌بندی محصول: از categoryId استفاده می‌کنیم؛ اگر نبود از نام
  let catId = product.categoryId;
  if (!catId && product.category) {
    const found = categories.find((c) => c.name === product.category);
    if (found) catId = found.id;
  }
  let categoryPath = catId ? buildPath(categories, catId) : [];
  if (categoryPath.length === 0 && product.category) {
    categoryPath = [{ id: null, name: product.category }];
  }

  const goCategory = (name) => navigate(`/shop?category=${encodeURIComponent(name)}`);

  return <main className="container product-page">
    <nav className="product-page-breadcrumb" aria-label="مسیر صفحه">
      <button type="button" onClick={onShop}>فروشگاه</button>
      {categoryPath.map((cat) => (
        <Fragment key={cat.id || cat.name}>
          <MaterialIcon name="chevron_left" size={16} />
          <button type="button" onClick={() => goCategory(cat.name)}>
            {cat.name}
          </button>
        </Fragment>
      ))}
      <MaterialIcon name="chevron_left" size={16} />
      <b>{product.title}</b>
    </nav>
    <section className="product-page-main">
      <div className="product-detail-gallery">
        <img className="product-page-image" src={imageUrl(activeImage, 1000)} alt={product.title} />
        {hasGallery && (
          <div className="product-detail-thumbs">
            {galleryImages.map((src, idx) => (
              <button
                key={`${src}-${idx}`}
                type="button"
                className={`product-detail-thumb ${idx === safeIndex ? "active" : ""}`}
                onClick={() => setActiveIndex(idx)}
                aria-label={`عکس ${idx + 1}`}
              >
                <img src={imageUrl(src, 120)} alt="" />
              </button>
            ))}
          </div>
        )}
      </div>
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
        {specifications.length > 0 && (
          <section className="product-specifications">
            <h2>مشخصات محصول</h2>
            <dl>
              {specifications.map(([key, value]) => (
                <div key={key}><dt>{key}</dt><dd>{String(value)}</dd></div>
              ))}
            </dl>
          </section>
        )}
        <div className="product-page-price">
          {product.oldPrice > product.price && <del className="old-price">{formatPrice(product.oldPrice)}</del>}
          <strong>{formatPrice(product.price)}</strong>
          {product.discount > 0 && <span className="discount-pill">{Number(product.discount).toLocaleString("fa-IR")}٪ تخفیف</span>}
        </div>
        <div className="product-page-actions">
          {quantity > 0 && <QuantityButton value={quantity} onChange={(delta) => changeCart(product.id, delta)} />}
          {product.isAvailable === false ? (
            <span className="out-of-stock">ناموجود</span>
          ) : (
            <button className="dark-cta" onClick={() => changeCart(product.id, 1)}>
              <MaterialIcon name="shopping_cart" size={18} /> افزودن به سبد خرید
            </button>
          )}
        </div>
      </div>
    </section>
    {similar.length > 0 && (
      <section className="similar-products">
        <h2>محصولات مشابه</h2>
        <div className="product-grid">
          {similar.map((item) => (
            <ProductCard
              key={item.id}
              product={item}
              changeCart={changeCart}
              cart={{ [item.id]: 0 }}
              onViewProduct={onOpenProduct}
              showQuickView={false}
            />
          ))}
        </div>
      </section>
    )}
  </main>;
}