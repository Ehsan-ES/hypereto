import React from "react";
import { useCmsData } from "../storefront/CmsContext.jsx";
import MaterialIcon from "./MaterialIcon.jsx";

const fallbackItems = [
  { label: "محصولات", icon: "category", route: "shop" },
  { label: "صفحه اصلی", icon: "home", route: "home", color: "#e63946" },
  { label: "فروشگاه", icon: "storefront", route: "shop", color: "#2e7d32" },
  { label: "راه‌های ارتباطی", icon: "contact_support", route: "info-1" },
  { label: "وبلاگ", icon: "article", route: "blog" },
  { label: "امور تأمین‌کنندگان", icon: "handshake", route: "info-4" },
];

export default function SiteNavbar({ openPage, dark, setDark, cartCount, onCart }) {
  const { categories, config } = useCmsData();
  const navItems = Array.isArray(config.navItems) && config.navItems.length ? config.navItems : fallbackItems;

  return (
    <nav className="nav-shell"><div className="container nav-inner">
      <div className="nav-links">
        {navItems.map((item) => item.label === "محصولات" ? (
          <div className="nav-dropdown" key={item.label}><button className="nav-item" style={{ "--nav-accent": item.color || "var(--brand-red)" }} onClick={() => openPage(item.route || "shop")}><MaterialIcon name={item.icon || "category"} size={17} />{item.label}<MaterialIcon name="keyboard_arrow_down" size={14} /></button><div className="dropdown-menu">{categories.map((category) => <button key={category.id || category.name} onClick={() => openPage("shop") }><MaterialIcon name={category.iconName || "category"} size={17} />{category.name}</button>)}</div></div>
        ) : (
          <button className={`nav-item ${item.label === "صفحه اصلی" ? "nav-home" : ""} ${item.label === "فروشگاه" ? "nav-store" : ""}`} style={{ "--nav-accent": item.color || "var(--brand-red)" }} key={item.label} onClick={() => openPage(item.route || "home")}><MaterialIcon name={item.icon || "circle"} size={17} />{item.label}</button>
        ))}
      </div>
      <div className="nav-tools">
        <button onClick={() => openPage("info-5") }><span className="order-follow-up-btn"> <MaterialIcon name="local_shipping" size={18} /> رهگیری سفارش </span></button>
        <button className="round-tool" onClick={() => setDark(!dark)} aria-label="تغییر حالت نمایش"><MaterialIcon name={dark ? "light_mode" : "dark_mode"} size={18} /></button>
        <button className="round-tool" aria-label="علاقه‌مندی‌ها"><MaterialIcon name="favorite" size={18} /></button>
        <button className="round-tool" aria-label="مقایسه"><MaterialIcon name="compare_arrows" size={18} /></button>
        <button className="cart-tool" aria-label="سبد خرید" onClick={onCart}><span className="basket-btn"><MaterialIcon name="shopping_bag" size={18} />   سبد خرید </span><b>{cartCount}</b></button>
      </div>
    </div></nav>
  );
}
