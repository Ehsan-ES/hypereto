import React from "react";
import { useCmsData } from "../storefront/CmsContext.jsx";
import MaterialIcon from "./MaterialIcon.jsx";

export default function SiteHeader({ cartCount, query, setQuery, category, setCategory, openPage, onAccount, onCart, signedIn }) {
  const { categories: siteCategories } = useCmsData();
  const links = ["راهنمای خرید", "ارتباط با ما", "سوالات متداول", "درباره ما"];

  return (
    <header className="site-header container">
      <div className="header-top">
        <div className="contact-meta"><span>☎ &nbsp;۰۲۱-۴۴۴۴ ۳۳۳۳</span><i /><span>✉ &nbsp;hello@hypereto.ir</span></div>
        <div className="quick-links">{links.map((label, index) => <button key={label} onClick={() => openPage(`info-${index}`)}>{label}</button>)}</div>
      </div>
      <div className="header-main">
        <button className="mobile-menu icon-button" aria-label="باز کردن منو"><MaterialIcon name="menu" /></button>
        <button className="brand" onClick={() => openPage("home")} aria-label="هایپرتو، صفحه اصلی"><span className="brand-mark"><span /></span><span className="brand-name">هایپرتو<small>خرید تازه، زندگی بهتر</small></span></button>
        <div className="search-wrap">
          <label className="category-select"><select value={category} onChange={(event) => setCategory(event.target.value)} aria-label="انتخاب دسته‌بندی"><option>همه دسته‌ها</option>{siteCategories.map((item) => <option key={item.id || item.name}>{item.name}</option>)}</select><MaterialIcon name="keyboard_arrow_down" size={15} /></label>
          <input value={query} onChange={(event) => setQuery(event.target.value)} onKeyDown={(event) => event.key === "Enter" && openPage("shop")} placeholder="چی دوست داری بخری؟" aria-label="جستجوی محصولات" />
          <button onClick={() => openPage("shop")} className="search-button" aria-label="جستجو"><MaterialIcon name="search" size={19} /><span>جستجو</span></button>
        </div>
        <div className="auth-actions"><button className="login-button" onClick={onAccount}><MaterialIcon name="person" size={17} /> {signedIn ? "پروفایل" : "ورود"} {!signedIn && <><span>|</span> ثبت‌نام</>}</button></div>
      </div>
    </header>
  );
}
