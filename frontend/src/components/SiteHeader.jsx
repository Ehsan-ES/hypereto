// import React from "react";
// import { useCmsData } from "../storefront/CmsContext.jsx";
// import MaterialIcon from "./MaterialIcon.jsx";

// export default function SiteHeader({ cartCount, query, setQuery, category, setCategory, openPage, onAccount, onCart, signedIn }) {
//   const { categories: siteCategories } = useCmsData();
//   const links = ["راهنمای خرید", "ارتباط با ما", "سوالات متداول", "درباره ما"];

//   return (
//     <header className="site-header container">
//       <div className="header-top">
//         <div className="contact-meta"><span>☎ &nbsp;۰۲۱-۴۴۴۴ ۳۳۳۳</span><i /><span>✉ &nbsp;hello@hypereto.ir</span></div>
//         <div className="quick-links">{links.map((label, index) => <button key={label} onClick={() => openPage(`info-${index}`)}>{label}</button>)}</div>
//       </div>
//       <div className="header-main">
//         <button className="mobile-menu icon-button" aria-label="باز کردن منو"><MaterialIcon name="menu" /></button>
//         <button className="brand" onClick={() => openPage("home")} aria-label="هایپرتو، صفحه اصلی"><span className="brand-mark"><span /></span><span className="brand-name">هایپرتو<small>خرید تازه، زندگی بهتر</small></span></button>
//         <div className="search-wrap">
//           <label className="category-select"><select value={category} onChange={(event) => setCategory(event.target.value)} aria-label="انتخاب دسته‌بندی"><option>همه دسته‌ها</option>{siteCategories.map((item) => <option key={item.id || item.name}>{item.name}</option>)}</select><MaterialIcon name="keyboard_arrow_down" size={15} /></label>
//           <input value={query} onChange={(event) => setQuery(event.target.value)} onKeyDown={(event) => event.key === "Enter" && openPage("shop")} placeholder="چی دوست داری بخری؟" aria-label="جستجوی محصولات" />
//           <button onClick={() => openPage("shop")} className="search-button" aria-label="جستجو"><MaterialIcon name="search" size={19} /><span>جستجو</span></button>
//         </div>
//         <div className="auth-actions"><button className="login-button" onClick={onAccount}><MaterialIcon name="person" size={17} /> {signedIn ? "پروفایل" : "ورود"} {!signedIn && <><span>|</span> ثبت‌نام</>}</button></div>
//       </div>
//     </header>
//   );
// }

import React, { useEffect, useState } from "react";
import { useNavigate, useLocation, useSearchParams } from "react-router-dom";
import { useCmsData } from "../storefront/CmsContext.jsx";
import MaterialIcon from "./MaterialIcon.jsx";

export default function SiteHeader({ cartCount, openPage, onAccount, onCart, signedIn }) {
  const { categories: siteCategories } = useCmsData();
  const navigate = useNavigate();
  const location = useLocation();
  const [params, setParams] = useSearchParams();
  const onShop = location.pathname === "/shop";
  const selectedCategory = onShop ? (params.get("category") || "همه دسته‌ها") : "همه دسته‌ها";
  const [queryInput, setQueryInput] = useState(onShop ? (params.get("q") || "") : "");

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

  return (
    <header className="site-header container">
      <div className="header-top">
        <div className="contact-meta"><span>☎ &nbsp;۰۲۱-۴۴۴۴ ۳۳۳۳</span><i /><span>✉ &nbsp;hello@hypereto.ir</span></div>
        <div className="quick-links">{links.map((label, index) => <button key={label} onClick={() => openPage(`info-${index}`)}>{label}</button>)}</div>
      </div>
      <div className="header-main">
        <button className="mobile-menu icon-button" aria-label="باز کردن منو"><MaterialIcon name="menu" /></button>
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
        <div className="auth-actions"><button className="login-button" onClick={onAccount}><MaterialIcon name="person" size={17} /> {signedIn ? "پروفایل" : "ورود"} {!signedIn && <><span>|</span> ثبت‌نام</>}</button></div>
      </div>
    </header>
  );
}