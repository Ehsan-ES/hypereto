import React from "react";
import { formatPrice, imageUrl } from "../data.js";
import MaterialIcon from "./MaterialIcon.jsx";
import QuantityButton from "./QuantityButton.jsx";

export default function ProductDetailModal({ product, quantity, onClose, onQuantityChange }) {
  return <div className="modal-backdrop product-modal-backdrop" onClick={onClose}><section className="product-detail-modal" role="dialog" aria-modal="true" aria-label={`جزئیات ${product.title}`} onClick={(event) => event.stopPropagation()}><button className="modal-close" aria-label="بستن جزئیات محصول" onClick={onClose}><MaterialIcon name="close" size={20} /></button><img className="product-detail-image" src={imageUrl(product.image, 900)} alt={product.title} /><div className="product-detail-copy"><span className="product-category">{product.category}</span><h2>{product.title}</h2><div className="product-detail-meta"><span><small>دسته‌بندی</small><b>{product.category || "—"}</b></span><span><small>برند</small><b>{product.brand || "هایپرتو"}</b></span><span><small>وزن / حجم</small><b>{product.unit || "—"}</b></span><span><small>موجودی</small><b>{Number(product.stockQuantity || 0).toLocaleString("fa-IR")} عدد</b></span></div><p>{product.description || `محصول باکیفیت هایپرتو؛ انتخابی تازه برای خرید روزانه.`}</p><div className="product-detail-unit"><MaterialIcon name="inventory_2" size={17} /> موجودی قابل خرید در انبار</div><div className="product-detail-price">
  {product.oldPrice > product.price && (
    <span className="old-price">{formatPrice(product.oldPrice)}</span>
  )}
  <strong>{formatPrice(product.price)}</strong>
  {product.discount > 0 && (
    <span className="discount-pill">{product.discount}٪ تخفیف</span>
  )}
</div><div className="product-detail-actions">{quantity > 0 && <QuantityButton value={quantity} onChange={onQuantityChange} />}{product.isAvailable === false ? <span className="out-of-stock">ناموجود</span> : <button className="dark-cta" onClick={() => onQuantityChange(1)}><MaterialIcon name="shopping_cart" size={17} /> افزودن به سبد</button>}</div></div></section></div>;
}
