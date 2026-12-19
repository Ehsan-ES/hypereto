import React from "react";
import { formatPrice, imageUrl } from "../data.js";
import MaterialIcon from "./MaterialIcon.jsx";
import QuantityButton from "./QuantityButton.jsx";

export default function ProductCard({ product, changeCart, cart, onViewProduct, onQuickView, showQuickView = true }) {
  const openProduct = () => onViewProduct?.(product);
  return (
    <article className="product-card product-card-clickable" role="button" tabIndex={0} onClick={openProduct} onKeyDown={(event) => { if (event.target !== event.currentTarget) return; if (event.key === "Enter" || event.key === " ") { event.preventDefault(); openProduct(); } }}>
      <div className="product-picture"><img src={imageUrl(product.image, 420)} alt={product.title} />{product.discount > 0 && <span className="product-discount">%{product.discount}</span>}<span className="product-icon-symbol"><MaterialIcon name={product.iconName || "inventory_2"} size={18} /></span><button className="favorite" aria-label="افزودن به علاقه‌مندی‌ها" onClick={(event) => event.stopPropagation()}><MaterialIcon name="favorite" size={16} /></button><span className="product-badge">{product.badge}</span></div>
      <div className="product-info"><span className="product-category">{product.category}</span><h3>{product.title}</h3><span className="product-unit">{product.unit}</span><div className="product-prices">
  {product.oldPrice > product.price && (
    <span className="old-price">{formatPrice(product.oldPrice)}</span>
  )}
  <strong>{formatPrice(product.price)}</strong>
</div><div className="product-card-actions"><div onClick={(event) => event.stopPropagation()}>{product.isAvailable === false ? <span className="out-of-stock">ناموجود</span> : <QuantityButton value={cart[product.id] || 0} onChange={(delta) => changeCart(product.id, delta)} />}</div>{showQuickView && <button className="product-quick-view" onClick={(event) => { event.stopPropagation(); onQuickView?.(product); }}>نمایش سریع</button>}</div></div>
    </article>
  );
}
