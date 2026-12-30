import React, { useEffect, useState } from "react";
import { useNavigate, useLocation, useSearchParams } from "react-router-dom";
import { useCmsData } from "../storefront/CmsContext.jsx";
import MaterialIcon from "./MaterialIcon.jsx";

const DRAWER_LINKS = [
  { label: "صفحه اصلی", icon: "home", route: "home" },
  { label: "فروشگاه", icon: "storefront", route: "shop" },
  { label: "وبلاگ", icon: "article", route: "blog" },
  { label: "راه‌های ارتباطی", icon: "contact_support", route: "info-1" },
  { label: "امور تأمین‌کنندگان", icon: "handshake", route: "info-4" },
  { label: "رهگیری سفارش", icon: "local_shipping", route: "info-5" },
];

function MobileCatNode({ node, categories, visited, depth, onPick }) {
  if (depth > 6) return null;
  if (node.id != null && visited.has(node.id)) return null;
  const nextVisited = new Set(visited);
  if (node.id != null) nextVisited.add(node.id);

  const children = node.id != null
    ? categories.filter((c) => c.parentId === node.id && c.id !== node.id)
    : [];

  if (children.length === 0) {
    return (
      <button type="button" className="mobile-drawer__cat-link" onClick={() => onPick(node.name)}>
        {node.name}
      </button>
    );
  }

  return (
    <details className="mobile-drawer__cat-group">
      <summary>
        <span>{node.name}</span>
        <MaterialIcon name="keyboard_arrow_down" size={15} />
      </summary>
      <div className="mobile-drawer__cat-children">
        <button type="button" className="mobile-drawer__cat-link mobile-drawer__cat-all" onClick={() => onPick(node.name)}>
          همه {node.name}
        </button>
        {children.map((child) => (
          <MobileCatNode
            key={child.id ?? child.name}
            node={child}
            categories={categories}
            visited={nextVisited}
            depth={depth + 1}
            onPick={onPick}
          />
        ))}
      </div>
    </details>
  );
}

export default function SiteHeader({ cartCount, openPage, onAccount, onCart, signedIn, dark, setDark }) {
  const { categories: siteCategories } = useCmsData();
  const navigate = useNavigate();
  const location = useLocation();
  const [params, setParams] = useSearchParams();
  const onShop = location.pathname === "/shop";
  const selectedCategory = onShop ? (params.get("category") || "همه دسته‌ها") : "همه دسته‌ها";
  const [queryInput, setQueryInput] = useState(onShop ? (params.get("q") || "") : "");
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    if (onShop) setQueryInput(params.get("q") || "");
    else setQueryInput("");
  }, [onShop, params]);

  const handleCategoryChange = (value) => {
    if (onShop) {
      const next = new URLSearchParams(params);
      if (value === "همه دسته‌ها") next.delete("category");
      else next.set("category", value);
      next.delete("subcategory");
      setParams(next, { replace: false });
    } else {
      if (value === "همه دسته‌ها") navigate("/shop");
      else navigate(`/shop?category=${encodeURIComponent(value)}`);
    }
  };

  const handleSearch = () => {
    const q = queryInput.trim();
    if (onShop) {
      const next = new URLSearchParams(params);
      if (q) next.set("q", q);
      else next.delete("q");
      setParams(next, { replace: false });
    } else {
      if (q) navigate(`/shop?q=${encodeURIComponent(q)}`);
      else navigate("/shop");
    }
  };

  const links = ["راهنمای خرید", "ارتباط با ما", "سوالات متداول", "درباره ما"];
  const rootCategories = siteCategories.filter((c) => !c.parentId);

  const drawerNavigate = (route) => {
    setMenuOpen(false);
    openPage(route);
  };
  const drawerCategory = (name) => {
    setMenuOpen(false);
    navigate(`/shop?category=${encodeURIComponent(name)}`);
  };

  return (
    <header className="site-header container">
      <div className="header-top">
        <div className="contact-meta"><span>☎ &nbsp;۰۲۱-۴۴۴۴ ۳۳۳۳</span><i /><span>✉ &nbsp;hello@hypereto.ir</span></div>
        <div className="quick-links">{links.map((label, index) => <button key={label} onClick={() => openPage(`info-${index}`)}>{label}</button>)}</div>
      </div>
      <div className="header-main">
        <button className="mobile-menu icon-button" aria-label="باز کردن منو" onClick={() => setMenuOpen(true)}>
          <MaterialIcon name="menu" />
        </button>
        <button className="brand" onClick={() => openPage("home")} aria-label="هایپرتو، صفحه اصلی">
          <img className="brand-logo brand-logo--light" src="/logo-Day.webp" alt="هایپرتو" />
          <img className="brand-logo brand-logo--dark" src="/logo-NG.webp" alt="هایپرتو" />
        </button>
        <div className="search-wrap">
          <label className="category-select">
            <select value={selectedCategory} onChange={(event) => handleCategoryChange(event.target.value)} aria-label="انتخاب دسته‌بندی">
              <option>همه دسته‌ها</option>
              {siteCategories.map((item) => <option key={item.id || item.name}>{item.name}</option>)}
            </select>
            <MaterialIcon name="keyboard_arrow_down" size={15} />
          </label>
          <input value={queryInput} onChange={(event) => setQueryInput(event.target.value)} onKeyDown={(event) => event.key === "Enter" && handleSearch()} placeholder="چی دوست داری بخری؟" aria-label="جستجوی محصولات" />
          <button onClick={handleSearch} className="search-button" aria-label="جستجو"><MaterialIcon name="search" size={19} /><span>جستجو</span></button>
        </div>
        <div className="auth-actions">
          {setDark && (
            <button
              type="button"
              className="header-tool-button"
              onClick={() => setDark(!dark)}
              aria-label="تغییر حالت نمایش"
            >
              <MaterialIcon name={dark ? "light_mode" : "dark_mode"} size={17} />
            </button>
          )}
          <button className="login-button" onClick={onAccount}>
            <MaterialIcon name="person" size={17} />
            <span className="login-button__text">
              {signedIn ? "پروفایل" : "ورود"}
              {!signedIn && <><span>|</span> ثبت‌نام</>}
            </span>
          </button>
        </div>
      </div>

      {menuOpen && (
        <div className="mobile-drawer-backdrop" onClick={() => setMenuOpen(false)}>
          <aside className="mobile-drawer" onClick={(e) => e.stopPropagation()}>
            <div className="mobile-drawer__head">
              <h3>منوی هایپرتو</h3>
              <button type="button" className="mobile-drawer__close" onClick={() => setMenuOpen(false)} aria-label="بستن منو">
                <MaterialIcon name="close" size={18} />
              </button>
            </div>

            <div className="mobile-drawer__section-title">دسترسی سریع</div>
            {DRAWER_LINKS.map((item) => (
              <button key={item.label} type="button" className="mobile-drawer__link" onClick={() => drawerNavigate(item.route)}>
                <MaterialIcon name={item.icon} size={18} />
                {item.label}
              </button>
            ))}

            {rootCategories.length > 0 && (
              <>
                <div className="mobile-drawer__section-title">دسته‌بندی‌ها</div>
                <div className="mobile-drawer__cats">
                  {rootCategories.map((root) => (
                    <MobileCatNode
                      key={root.id ?? root.name}
                      node={root}
                      categories={siteCategories}
                      visited={new Set()}
                      depth={0}
                      onPick={drawerCategory}
                    />
                  ))}
                </div>
              </>
            )}

            <div className="mobile-drawer__tools">
              {setDark && (
                <button type="button" className="mobile-drawer__tool" onClick={() => setDark(!dark)}>
                  <MaterialIcon name={dark ? "light_mode" : "dark_mode"} size={18} />
                  {dark ? "حالت روشن" : "حالت شب"}
                </button>
              )}
              <button type="button" className="mobile-drawer__tool" onClick={() => { setMenuOpen(false); onCart(); }}>
                <MaterialIcon name="shopping_bag" size={18} />
                سبد خرید ({cartCount})
              </button>
              <button type="button" className="mobile-drawer__tool" onClick={() => { setMenuOpen(false); onAccount(); }}>
                <MaterialIcon name="person" size={18} />
                {signedIn ? "پروفایل من" : "ورود / ثبت‌نام"}
              </button>
            </div>
          </aside>
        </div>
      )}
    </header>
  );
}