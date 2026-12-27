import React, { useState } from "react";
import { formatPrice, imageUrl } from "../data.js";
import MaterialIcon from "./MaterialIcon.jsx";
import QuantityButton from "./QuantityButton.jsx";

export default function ProductDetailModal({ product, quantity, onClose, onQuantityChange }) {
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
  const [activeIndex, setActiveIndex] = useState(0);
  const safeIndex = activeIndex >= 0 && activeIndex < galleryImages.length ? activeIndex : 0;
  const activeImage = galleryImages[safeIndex] || product.image;
  const hasGallery = galleryImages.length > 1;

  return (
    <div className="modal-backdrop product-modal-backdrop" onClick={onClose}>
      <section
        className="product-detail-modal"
        role="dialog"
        aria-modal="true"
        aria-label={`جزئیات ${product.title}`}
        onClick={(event) => event.stopPropagation()}
      >
        <button
          className="modal-close"
          aria-label="بستن جزئیات محصول"
          onClick={onClose}
        >
          <MaterialIcon name="close" size={20} />
        </button>
        <div className="product-detail-gallery">
          <img
            className="product-detail-image"
            src={imageUrl(activeImage, 900)}
            alt={product.title}
          />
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
        <div className="product-detail-copy">
          <span className="product-category">{product.category}</span>
          <h2>{product.title}</h2>
          <div className="product-detail-meta">
            <span><small>دسته‌بندی</small><b>{product.category || "—"}</b></span>
            <span><small>برند</small><b>{product.brand || "هایپرتو"}</b></span>
            <span><small>وزن / حجم</small><b>{product.unit || "—"}</b></span>
            <span><small>موجودی</small><b>{Number(product.stockQuantity || 0).toLocaleString("fa-IR")} عدد</b></span>
          </div>
          <p>{product.description || `محصول باکیفیت هایپرتو؛ انتخابی تازه برای خرید روزانه.`}</p>
          <div className="product-detail-unit">
            <MaterialIcon name="inventory_2" size={17} /> موجودی قابل خرید در انبار
          </div>
          <div className="product-detail-price">
            {product.oldPrice > product.price && (
              <span className="old-price">{formatPrice(product.oldPrice)}</span>
            )}
            <strong>{formatPrice(product.price)}</strong>
            {product.discount > 0 && (
              <span className="discount-pill">{product.discount}٪ تخفیف</span>
            )}
          </div>
          <div className="product-detail-actions">
            {quantity > 0 && (
              <QuantityButton value={quantity} onChange={onQuantityChange} />
            )}
            {product.isAvailable === false ? (
              <span className="out-of-stock">ناموجود</span>
            ) : (
              <button className="dark-cta" onClick={() => onQuantityChange(1)}>
                <MaterialIcon name="shopping_cart" size={17} /> افزودن به سبد
              </button>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}