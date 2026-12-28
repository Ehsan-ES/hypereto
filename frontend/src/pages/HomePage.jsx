// import React, { useEffect, useState } from "react";
// import { useCmsData } from "../storefront/CmsContext.jsx";
// // import { formatPrice, imageUrl } from "../data.js";
// import MaterialIcon from "../components/MaterialIcon.jsx";
// import QuantityButton from "../components/QuantityButton.jsx";
// import ProductCard from "../components/ProductCard.jsx";
// import SectionHeading from "../components/SectionHeading.jsx";
// import { formatPrice, imageUrl, resolveStories } from "../data.js";

// const fallbackHeroSlides = [
//   { title: "طعم تازگی\nدر هر انتخاب", desc: "سبد خریدت رو با محصولات تازه و خوشمزه پُر کن.", tag: "تازه از مزرعه", button: "دیدن محصولات", image: "photo-1542838132-92c53300491e", bg: "hero-peach" },
//   { title: "یه شروع خوشمزه\nبرای هر روز", desc: "انتخاب‌های سالم و دوست‌داشتنی برای سفره‌ی شما.", tag: "پیشنهاد هفته", button: "کشف پیشنهادها", image: "photo-1490645935967-10de6ba17061", bg: "hero-green" },
//   { title: "بهترین‌ها رو\nباهم انتخاب کنیم", desc: "کیفیت عالی و قیمت‌هایی که لبخند میارن.", tag: "تخفیف تا ۳۰٪", button: "خرید با تخفیف", image: "photo-1474979266404-7eaacbcd87c5", bg: "hero-yellow" },
// ];

// const fallbackBenefits = [
//   { icon: "verified", title: "تضمین قیمت", desc: "بهترین قیمت بازار", color: "#e63946" },
//   { icon: "headset_mic", title: "پشتیبانی عالی", desc: "۲۴ ساعته، ۷ روز هفته", color: "#fcbf49" },
//   { icon: "currency_exchange", title: "بازگشت وجه", desc: "در صورت عدم رضایت", color: "#ef476f" },
//   { icon: "verified_user", title: "اصالت کالاها", desc: "از برترین برندها", color: "#e0aaff" },
//   { icon: "local_shipping", title: "تحویل سریع", desc: "در کمترین زمان ممکن", color: "#ffd60a" },
// ];

// function Countdown({ storageKey, seconds }) {
//   const duration = Math.max(1, Number(seconds) || 3600);
//   const [remaining, setRemaining] = useState(duration);
//   useEffect(() => {
//     const key = `hypereto_timer_${storageKey}_${duration}`;
//     let deadline = Number(localStorage.getItem(key));
//     if (!deadline || deadline <= Date.now()) {
//       deadline = Date.now() + duration * 1000;
//       localStorage.setItem(key, String(deadline));
//     }
//     const tick = () => {
//       let left = Math.max(0, Math.ceil((deadline - Date.now()) / 1000));
//       if (!left) { deadline = Date.now() + duration * 1000; localStorage.setItem(key, String(deadline)); left = duration; }
//       setRemaining(left);
//     };
//     tick();
//     const interval = window.setInterval(tick, 1000);
//     return () => window.clearInterval(interval);
//   }, [duration, storageKey]);
//   const hours = Math.floor(remaining / 3600);
//   const minutes = Math.floor((remaining % 3600) / 60);
//   const secs = remaining % 60;
//   return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
// }

// export default function HomePage({ changeCart, cart, openPage, setSelectedProduct, setQuickViewProduct, setActiveStoryIndex }) {
//   const { products, categories, blogs, config } = useCmsData();
//   const [slide, setSlide] = useState(0);
//   const [flashIndex, setFlashIndex] = useState(0);
//   const stories = resolveStories(config);
//   const slides = config.heroSlides?.length ? config.heroSlides : fallbackHeroSlides;
//   const benefits = config.benefits?.length ? config.benefits : fallbackBenefits;
//   const activeSlide = slides[slide % Math.max(slides.length, 1)] || slides[0];
//   const discountedProducts = products.filter((item) => item.discount > 0);
//   const flashCandidates = discountedProducts.length ? discountedProducts : products;
//   const flash = flashCandidates[flashIndex % Math.max(flashCandidates.length, 1)] || products[0];

//   useEffect(() => {
//     if (flashCandidates.length < 2) return undefined;
//     const configuredSeconds = Number(config.timers?.flashSeconds);
//     const flashInterval = configuredSeconds > 0 && configuredSeconds <= 60 ? configuredSeconds : 6;
//     const interval = window.setInterval(() => {
//       setFlashIndex((current) => (current + 1) % flashCandidates.length);
//     }, flashInterval * 1000);
//     return () => window.clearInterval(interval);
//   }, [config.timers?.flashSeconds, flashCandidates.length]);

//   useEffect(() => {
//     if (slides.length < 2) return undefined;
//     const interval = window.setInterval(() => setSlide((current) => (current + 1) % slides.length), Math.max(3, Number(config.timers?.heroSeconds) || 6) * 1000);
//     return () => window.clearInterval(interval);
//   }, [config.timers?.heroSeconds, slides.length]);

//   return <main className="container"><div className="breadcrumb"><span>خانه</span><MaterialIcon name="chevron_left" size={14} /><b>خرید تازه، زندگی بهتر</b></div>
//     <div className="home-layout"><section className="main-column">
//       {stories.length > 0 && <section className="stories-section"><div className="stories-heading"><span><MaterialIcon name="photo_camera" size={16} /> استوری‌های تازه</span><small>برای دیدن، لمس کن</small></div><div className="stories-row">{stories.map((story, index) => <button className="story-item" key={story.label} onClick={() => setActiveStoryIndex(index)}><span className="story-ring"><img src={imageUrl(story.slides[0].image, 160)} alt="" /></span><span>{story.label}</span></button>)}</div></section>}

//       {activeSlide && flash && <div className="hero-grid"><article className="flash-card" onClick={() => setSelectedProduct(flash)}><div className="flash-head"><span className="live-dot" />پیشنهاد لحظه‌ای <span className="flash-spark">✳</span></div><img src={imageUrl(flash.image, 380)} alt={flash.title} /><span className="discount-tag">%{flash.discount} تخفیف</span><h3>{flash.title}</h3><div className="price-row"><span className="old-price">{formatPrice(flash.oldPrice)}</span><strong>{formatPrice(flash.price)}</strong></div><div className="flash-bottom"><div className="mini-timer"><MaterialIcon name="schedule" size={14} /><Countdown storageKey="flash" seconds={config.timers?.flashSeconds > 0 && config.timers?.flashSeconds <= 60 ? config.timers.flashSeconds : 6} /></div><div onClick={(event) => event.stopPropagation()}><QuantityButton value={cart[flash.id] || 0} onChange={(delta) => changeCart(flash.id, delta)} /></div></div></article><article className={`hero-slide ${activeSlide.bg || "hero-peach"}`}><img className="hero-image" src={imageUrl(activeSlide.image, 960)} alt="" /><div className="hero-shade" /><div className="hero-copy"><span className="eyebrow"><MaterialIcon name="eco" size={14} /> {activeSlide.tag}</span><h1>{activeSlide.title.split("\n").map((line) => <span key={line}>{line}</span>)}</h1><p>{activeSlide.desc}</p><button className="dark-cta" onClick={() => openPage("shop")}>{activeSlide.button}<MaterialIcon name="arrow_back" size={16} /></button></div><div className="hero-arrows"><button onClick={() => setSlide((slide + slides.length - 1) % slides.length)} aria-label="اسلاید قبلی"><MaterialIcon name="chevron_right" size={17} /></button><button onClick={() => setSlide((slide + 1) % slides.length)} aria-label="اسلاید بعدی"><MaterialIcon name="chevron_left" size={17} /></button></div><div className="hero-dots">{slides.map((item, index) => <button key={item.tag || index} className={slide === index ? "active" : ""} onClick={() => setSlide(index)} />)}</div></article></div>}

//       {benefits.length > 0 && <div className="benefits">{benefits.map((item) => <div className="benefit" key={item.title} style={{ "--benefit-color": item.color || "#e63946" }}><span className="benefit-icon"><MaterialIcon name={item.icon || "verified"} size={21} /></span><span><b>{item.title}</b><small>{item.desc}</small></span></div>)}</div>}

//       <section className="section-block category-feature"><SectionHeading title="یه چیزی برای هر سلیقه" subtitle="از تازه‌ترین‌ها تا خوشمزه‌ترین‌ها" action="همه دسته‌بندی‌ها" /><div className="category-tiles">{categories.slice(0, 5).map((category, index) => { const categoryPhotos = ["photo-1542838132-92c53300491e", "photo-1550583724-b2692b85b150", "photo-1587049352851-8d4e89133924", "photo-1608248543803-ba4f8c70ae0b", "photo-1606312619070-d48b4c652a52"]; return <button key={category.id || category.name} className={`category-tile tile-${index}`} onClick={() => openPage("shop") }><img src={category.image_url || category.image || imageUrl(categoryPhotos[index], 400)} alt="" /><span className="category-icon"><MaterialIcon name={category.iconName || "category"} size={26} /></span><span className="tile-name">{category.name}</span><span className="tile-link">مشاهده محصولات <MaterialIcon name="arrow_back" size={14} /></span></button>; })}</div></section>

//       <DealRail changeCart={changeCart} cart={cart} config={config} onViewProduct={setSelectedProduct} />
//       <FeaturedDeal changeCart={changeCart} cart={cart} config={config} onViewProduct={setSelectedProduct} />

//       <ProductSection title="تازه‌های هایپرتو" subtitle="تازه‌ترین انتخاب‌ها، همین حالا در دسترس شما" items={products.slice(0, 6)} changeCart={changeCart} cart={cart} onViewProduct={setSelectedProduct} onQuickView={setQuickViewProduct} tone />
//       <ProductSection title="محبوب‌ترین‌های این هفته" subtitle="محصولاتی که همه دوست‌شان دارند" items={[...products].reverse().slice(0, 5)} changeCart={changeCart} cart={cart} onViewProduct={setSelectedProduct} onQuickView={setQuickViewProduct} />
//       <section className="section-block blog-section"><SectionHeading title="از مجله‌ی هایپرتو" subtitle="ایده‌هایی برای زندگی تازه‌تر و خوشمزه‌تر" action="رفتن به وبلاگ" onAction={() => openPage("blog")} /><div className="blog-grid">{blogs.slice(0, 3).map((blog) => <article className="blog-card" key={blog.id || blog.title} onClick={() => openPage("blog", blog)}><div className="blog-image"><img src={imageUrl(blog.image, 600)} alt="" /><span>{blog.category}</span></div><div className="blog-copy"><span className="blog-date">{blog.date} <i /> {blog.time}</span><h3>{blog.title}</h3><button onClick={() => openPage("blog", blog)}>ادامه‌ی مطلب <MaterialIcon name="arrow_back" size={14} /></button></div></article>)}</div></section>
//       <a className="bottom-banner" href="#offers"><img src={imageUrl("photo-1542838132-92c53300491e", 1200)} alt="" /><span className="bottom-banner-shade" /><span className="bottom-banner-copy"><small>تازه، خوشمزه، به‌صرفه</small><b>خرید خوب، حال خوبه!</b><i>همین حالا یه سر به فروشگاه بزن <MaterialIcon name="arrow_back" size={15} /></i></span><span className="banner-sticker">تازگی<br />تا دم در</span></a>
//     </section><aside className="sidebar"><Sidebar openPage={openPage} changeCart={changeCart} onViewProduct={setSelectedProduct} sidebarSections={config.sidebarSections} /></aside></div>
//   </main>;
// }

// function CountdownLarge({ storageKey, seconds }) {
//   const duration = Math.max(1, Number(seconds) || 3600);
//   const [remaining, setRemaining] = useState(duration);
//   useEffect(() => {
//     const key = `hypereto_large_timer_${storageKey}_${duration}`;
//     let deadline = Number(localStorage.getItem(key));
//     if (!deadline || deadline <= Date.now()) {
//       deadline = Date.now() + duration * 1000;
//       localStorage.setItem(key, String(deadline));
//     }
//     const tick = () => {
//       let left = Math.max(0, Math.ceil((deadline - Date.now()) / 1000));
//       if (!left) { deadline = Date.now() + duration * 1000; localStorage.setItem(key, String(deadline)); left = duration; }
//       setRemaining(left);
//     };
//     tick();
//     const interval = window.setInterval(tick, 1000);
//     return () => window.clearInterval(interval);
//   }, [duration, storageKey]);
//   const days = Math.floor(remaining / 86400);
//   const hours = Math.floor((remaining % 86400) / 3600);
//   const minutes = Math.floor((remaining % 3600) / 60);
//   const secondsLeft = remaining % 60;
//   const digits = (value) => String(value).padStart(2, "0");
//   return <><span><b>{digits(days)}</b><small>روز</small></span><i>:</i><span><b>{digits(hours)}</b><small>ساعت</small></span><i>:</i><span><b>{digits(minutes)}</b><small>دقیقه</small></span><i>:</i><span><b>{digits(secondsLeft)}</b><small>ثانیه</small></span></>;
// }

// function DealRail({ changeCart, cart, config, onViewProduct }) {
//   const { products } = useCmsData();
//   const ids = (config.dealProductIds || []).map(Number);
//   const selected = ids.map((id) => products.find((product) => Number(product.id) === id)).filter(Boolean);
//   const dealItems = selected.length ? selected : products.slice(0, 5);
//   const timer = CountdownText("deal-rail", config.timers?.railSeconds || 115122);
//   if (!dealItems.length) return null;
//   return <section className="deal-rail" id="offers"><div className="deal-title"><span className="deal-star">✳</span><h2>پیشنهاد<br />شگفت‌انگیز</h2><p>یه فرصت طلایی<br />برای خرید بهتر!</p><div className="deal-clock"><MaterialIcon name="schedule" size={14} /> {timer}</div><span className="deal-decor">٪</span></div><div className="deal-products-window"><div className="deal-products deal-products-moving" onClick={(event) => { if (event.target.closest(".deal-card-foot")) return; const card = event.target.closest(".deal-card"); if (!card) return; const cards = [...event.currentTarget.querySelectorAll(".deal-card")]; onViewProduct?.(dealItems[cards.indexOf(card) % dealItems.length]); }}>{[...dealItems, ...dealItems].map((product, index) => <article className="deal-card" key={`${product.id}-${index}`}><div className="deal-product-image"><img src={imageUrl(product.image, 300)} alt={product.title} /><span>%{product.discount}</span></div><h3>{product.title}</h3><span className="old-price">{formatPrice(product.oldPrice)}</span><strong>{formatPrice(product.price)}</strong><div className="deal-card-foot"><span><MaterialIcon name="schedule" size={12} /> {timer}</span><QuantityButton value={cart[product.id] || 0} onChange={(delta) => changeCart(product.id, delta)} /></div></article>)}</div></div></section>;
// }

// function CountdownText(storageKey, seconds) {
//   const duration = Math.max(1, Number(seconds) || 3600);
//   const [remaining, setRemaining] = useState(duration);
//   useEffect(() => {
//     const key = `hypereto_text_timer_${storageKey}_${duration}`;
//     let deadline = Number(localStorage.getItem(key));
//     if (!deadline || deadline <= Date.now()) { deadline = Date.now() + duration * 1000; localStorage.setItem(key, String(deadline)); }
//     const tick = () => { let left = Math.max(0, Math.ceil((deadline - Date.now()) / 1000)); if (!left) { deadline = Date.now() + duration * 1000; localStorage.setItem(key, String(deadline)); left = duration; } setRemaining(left); };
//     tick();
//     const interval = window.setInterval(tick, 1000);
//     return () => window.clearInterval(interval);
//   }, [duration, storageKey]);
//   const hours = Math.floor(remaining / 3600);
//   const minutes = Math.floor((remaining % 3600) / 60);
//   const secs = remaining % 60;
//   return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
// }

// function FeaturedDeal({ changeCart, cart, config, onViewProduct }) {
//   const { products } = useCmsData();
//   const [selected, setSelected] = useState(0);
//   const picks = products.slice(0, 4);
//   const item = picks[selected % Math.max(picks.length, 1)];
//   useEffect(() => {
//     if (picks.length < 2) return undefined;
//     const interval = window.setInterval(() => setSelected((current) => (current + 1) % picks.length), Math.max(2, Number(config.timers?.dealSeconds) || 5) * 1000);
//     return () => window.clearInterval(interval);
//   }, [config.timers?.dealSeconds, picks.length]);
//   if (!item) return null;
//   return <section className="featured-deal"><div className="featured-top"><div><span className="section-kicker">پیشنهاد ویژه این هفته</span><h2>گاهی یه انتخاب کوچک، حال خوب بزرگیه!</h2></div><button className="text-link">مشاهده همه پیشنهادها <MaterialIcon name="arrow_back" size={15} /></button></div><div className="featured-content"><div className="featured-product" onClick={() => onViewProduct?.(item)}><div className="featured-image"><img src={imageUrl(item.image, 600)} alt={item.title} /><span>٪{item.discount} تخفیف</span></div><div className="featured-details"><span className="product-category">{item.category}</span><h3>{item.title}</h3><p>انتخابی خوش‌قیمت و باکیفیت برای خرید امروز شما.</p><div className="price-row"><span className="old-price">{formatPrice(item.oldPrice)}</span><strong>{formatPrice(item.price)}</strong></div><div className="big-countdown"><CountdownLarge storageKey="featured" seconds={config.timers?.featuredSeconds} /></div><div onClick={(event) => event.stopPropagation()}><QuantityButton value={cart[item.id] || 0} onChange={(delta) => changeCart(item.id, delta)} /></div></div></div><div className="featured-picks"><span className="pick-title">پیشنهادهای جذاب‌تر <span>برای تو</span></span>{picks.map((product, index) => <button className={selected === index ? "pick active" : "pick"} key={product.id} onClick={() => onViewProduct?.(product)}><img src={imageUrl(product.image, 120)} alt="" /><span><b>{product.title}</b><small>{formatPrice(product.price)}</small></span><MaterialIcon name="chevron_left" size={16} /></button>)}</div></div></section>;
// }

// function ProductSection({ title, subtitle, items, changeCart, cart, onViewProduct, onQuickView, tone }) {
//   const marquee = title === "تازه‌های هایپرتو" || title === "محبوب‌ترین‌های این هفته";
//   const marqueeClass = title === "تازه‌های هایپرتو" ? "fresh-marquee-window" : "popular-marquee-window";
//   const trackClass = title === "تازه‌های هایپرتو" ? "fresh-marquee-track" : "popular-marquee-track";
//   const cardClass = title === "تازه‌های هایپرتو" ? "fresh-marquee-card" : "popular-marquee-card";
//   return <section className={`section-block product-section ${tone ? "soft-section" : ""} ${title === "محبوب‌ترین‌های این هفته" ? "popular-product-section" : ""}`}><SectionHeading title={title} subtitle={subtitle} action="مشاهده همه" />{marquee ? <div className={marqueeClass}><div className={trackClass}>{[...items, ...items].map((item, index) => <div className={cardClass} key={`${item.id}-${index}`}><ProductCard product={item} changeCart={changeCart} cart={cart} onViewProduct={onViewProduct} onQuickView={onQuickView} /></div>)}</div></div> : <div className="product-grid">{items.map((item) => <ProductCard key={item.id} product={item} changeCart={changeCart} cart={cart} onViewProduct={onViewProduct} onQuickView={onQuickView} />)}</div>}</section>;
// }

// function Sidebar({ openPage, changeCart, onViewProduct, sidebarSections }) {
//   const { blogs, products, categories } = useCmsData();
//   if (Array.isArray(sidebarSections) && sidebarSections.length) return <>{sidebarSections.map((section, index) => {
//     if (section.type === "products") {
//       const selected = (section.productIds || []).map(Number);
//       const items = products.filter((item) => selected.includes(Number(item.id)));
//       return <section className="side-box side-custom-products" key={`sidebar-${index}`}><div className="side-heading"><span><MaterialIcon name="inventory_2" size={16} />{section.title}</span><button onClick={() => openPage("shop")}>همه <MaterialIcon name="arrow_back" size={13} /></button></div>{items.length ? items.map((product) => <div className="side-product" key={product.id} onClick={() => onViewProduct?.(product)}><img src={imageUrl(product.image, 160)} alt="" /><span><small>{product.category}</small><b>{product.title}</b><strong>{formatPrice(product.price)}</strong></span>{product.isAvailable === false ? <small className="out-of-stock">ناموجود</small> : <button className="side-add" onClick={(event) => { event.stopPropagation(); changeCart(product.id, 1); }} aria-label={`افزودن ${product.title}`}><MaterialIcon name="add" size={15} /></button>}</div>) : <p className="sidebar-custom-empty">محصولی برای نمایش انتخاب نشده است.</p>}</section>;
//     }
//     if (section.type === "categories") {
//       const selected = (section.categoryIds || []).map(Number);
//       const items = categories.filter((item) => selected.includes(Number(item.id)));
//       return <section className="side-box side-custom-categories" key={`sidebar-${index}`}><div className="side-heading"><span><MaterialIcon name="category" size={16} />{section.title}</span></div>{items.length ? items.map((category) => <button key={category.id} onClick={() => openPage("shop")}><MaterialIcon name={category.iconName || "category"} size={16} />{category.name}</button>) : <p className="sidebar-custom-empty">دسته‌بندی‌ای برای نمایش انتخاب نشده است.</p>}</section>;
//     }
//     if (section.type === "links") return <section className="side-box side-custom-links" key={`sidebar-${index}`}><div className="side-heading"><span><MaterialIcon name="open_in_new" size={16} />{section.title}</span></div>{(section.links || []).map((link, linkIndex) => <button key={`${link.route}-${linkIndex}`} onClick={() => openPage(link.route || "shop")}>{link.label}<MaterialIcon name="arrow_back" size={14} /></button>)}</section>;
//     if (section.type === "banner") return <button className="side-box side-custom-banner" key={`sidebar-${index}`} onClick={() => openPage(section.route || "shop")} style={section.image ? { "--sidebar-banner-image": `url("${imageUrl(section.image, 480)}")` } : undefined}><span>{section.title}</span><small>{section.body}</small><b>{section.button || "مشاهده"} <MaterialIcon name="arrow_back" size={14} /></b></button>;
//     return <section className="side-box side-custom-text" key={`sidebar-${index}`}><div className="side-heading"><span><MaterialIcon name="article" size={16} />{section.title}</span></div><p>{section.body}</p></section>;
//   })}</>;
//   return <><section className="side-box blog-side"><div className="side-heading"><span><MaterialIcon name="menu_book" size={16} /> از مجله بخون</span><button onClick={() => openPage("blog")}>همه <MaterialIcon name="arrow_back" size={13} /></button></div>{blogs.slice(0, 2).map((blog) => <button className="side-blog" key={blog.id || blog.title} onClick={() => openPage("blog", blog)}><img src={imageUrl(blog.image, 160)} alt="" /><span><small>{blog.category}</small><b>{blog.title}</b><i>{blog.date}</i></span></button>)}</section><section className="side-box side-latest"><div className="side-heading"><span><MaterialIcon name="schedule" size={16} /> تازه‌رسیده‌ها</span><button onClick={() => openPage("shop")}>همه <MaterialIcon name="arrow_back" size={13} /></button></div>{products.slice(2, 5).map((product) => <div className="side-product" key={product.id} onClick={() => onViewProduct?.(product)}><img src={imageUrl(product.image, 160)} alt="" /><span><small>{product.category}</small><b>{product.title}</b><strong>{formatPrice(product.price)}</strong></span>{product.isAvailable === false ? <small className="out-of-stock">ناموجود</small> : <button className="side-add" onClick={(event) => { event.stopPropagation(); changeCart(product.id, 1); }} aria-label={`افزودن ${product.title}`}><MaterialIcon name="add" size={15} /></button>}</div>)}</section></>;
// }
import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useCmsData } from "../storefront/CmsContext.jsx";
import MaterialIcon from "../components/MaterialIcon.jsx";
import ProductCard from "../components/ProductCard.jsx";
import { imageUrl, fallbackHeroSlides } from "../data.js";

function normalizeSlides(raw) {
  const source = Array.isArray(raw) && raw.length ? raw : fallbackHeroSlides;
  const cleaned = source
    .map((s) => ({
      image: (s.image || "").trim(),
      alt: s.alt || s.title || "",
      brand: s.brand || "",
    }))
    .filter((s) => s.image.length > 0);
  return cleaned.length ? cleaned : fallbackHeroSlides.map((s) => ({
    image: s.image, alt: s.alt || s.title || "", brand: s.brand || "",
  }));
}

function pickProducts(products, ids) {
  const wanted = (Array.isArray(ids) ? ids : []).map(Number).filter(Boolean);
  if (!wanted.length) return [];
  const byId = new Map(products.map((p) => [Number(p.id), p]));
  return wanted.map((id) => byId.get(id)).filter(Boolean);
}

function CountdownTimer({ seconds, storageKey }) {
  const duration = Math.max(1, Number(seconds) || 3600);
  const [remaining, setRemaining] = useState(() => {
    const key = `hypereto_timer_${storageKey}_${duration}`;
    const d = Number(localStorage.getItem(key));
    return d && d > Date.now() ? Math.max(1, Math.ceil((d - Date.now()) / 1000)) : duration;
  });

  useEffect(() => {
    const key = `hypereto_timer_${storageKey}_${duration}`;
    let deadline = Number(localStorage.getItem(key));
    if (!deadline || deadline <= Date.now()) {
      deadline = Date.now() + duration * 1000;
      localStorage.setItem(key, String(deadline));
    }
    const tick = () => {
      let left = Math.max(0, Math.ceil((deadline - Date.now()) / 1000));
      if (!left) {
        deadline = Date.now() + duration * 1000;
        localStorage.setItem(key, String(deadline));
        left = duration;
      }
      setRemaining(left);
    };
    tick();
    const interval = window.setInterval(tick, 1000);
    return () => window.clearInterval(interval);
  }, [duration, storageKey]);

  const h = Math.floor(remaining / 3600);
  const m = Math.floor((remaining % 3600) / 60);
  const s = remaining % 60;
  return (
    <>
      {String(h).padStart(2, "0")}:{String(m).padStart(2, "0")}:
      {String(s).padStart(2, "0")}
    </>
  );
}

/* ────── Hero Carousel — self-contained, inline styles only ────── */
function HeroCarousel({ slides, seconds, onSlideClick }) {
  const count = slides.length;
  const isMulti = count >= 2;
  const [index, setIndex] = useState(0);
  const [containerWidth, setContainerWidth] = useState(0);
  const [noTransition, setNoTransition] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [dragOffset, setDragOffset] = useState(0);
  const containerRef = useRef(null);
  const dragStartRef = useRef({ x: 0, index: 0 });
  const wasDraggedRef = useRef(false);
  const loggedRef = useRef(false);

  // Measure container width
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return undefined;
    const measure = () => {
      const w = el.getBoundingClientRect().width;
      if (w > 0) setContainerWidth(w);
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    const raf = requestAnimationFrame(measure);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
    };
  }, []);

  // One-time debug log
  useEffect(() => {
    if (!loggedRef.current && containerWidth > 0 && count > 0) {
      loggedRef.current = true;
      // eslint-disable-next-line no-console
      console.log("[HeroCarousel] mounted:", {
        containerWidth,
        slideW: containerWidth * 0.5,
        count,
        isMulti,
      });
    }
  }, [containerWidth, count, isMulti]);

  // Auto-advance
  useEffect(() => {
    if (!isMulti || dragging || containerWidth === 0) return undefined;
    const ms = Math.max(3, Number(seconds) || 5) * 1000;
    const id = window.setInterval(() => setIndex((i) => i + 1), ms);
    return () => window.clearInterval(id);
  }, [isMulti, seconds, dragging, containerWidth]);

  // Seamless wrap (2 clones each side → snap from clone back to real)
  useEffect(() => {
    if (!isMulti) return undefined;
    if (index >= count) {
      const t = window.setTimeout(() => {
        setNoTransition(true);
        setIndex((i) => i - count);
        requestAnimationFrame(() =>
          requestAnimationFrame(() => setNoTransition(false))
        );
      }, 520);
      return () => window.clearTimeout(t);
    }
    if (index < 0) {
      const t = window.setTimeout(() => {
        setNoTransition(true);
        setIndex((i) => i + count);
        requestAnimationFrame(() =>
          requestAnimationFrame(() => setNoTransition(false))
        );
      }, 520);
      return () => window.clearTimeout(t);
    }
    return undefined;
  }, [index, count, isMulti]);

  // Drag (pointer events on window)
  useEffect(() => {
    if (!dragging) return undefined;
    const onMove = (e) => {
      const dx = e.clientX - dragStartRef.current.x;
      if (Math.abs(dx) > 5) wasDraggedRef.current = true;
      setDragOffset(dx);
    };
    const onUp = (e) => {
      const dx = e.clientX - dragStartRef.current.x;
      const threshold = Math.max(50, containerWidth * 0.08);
      if (dx > threshold) setIndex((i) => i - 1);
      else if (dx < -threshold) setIndex((i) => i + 1);
      setDragging(false);
      setDragOffset(0);
    };
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);
    return () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
    };
  }, [dragging, containerWidth]);

  if (!count) return null;

  const onPointerDown = (e) => {
    if (!isMulti) return;
    if (e.target.closest("button")) return;
    wasDraggedRef.current = false;
    dragStartRef.current = { x: e.clientX, index };
    setDragging(true);
  };

  const isMobile = containerWidth < 640;
  const gap = 16;
  const slideW = containerWidth * (isMobile ? 0.85 : 0.5);
  const dpr = typeof window !== "undefined" ? Math.min(window.devicePixelRatio || 1, 2.5) : 1;
  const imageRequestWidth = Math.max(1600, Math.ceil(slideW * dpr));
  const step = slideW + gap;

  const items = isMulti
    ? [...slides.slice(-2), ...slides, ...slides.slice(0, 2)]
    : slides;
  const realOffset = isMulti ? 2 : 0;
  const visualIndex = index + realOffset;
  const shift = visualIndex * step + slideW / 2 - containerWidth / 2;
  const totalShift = shift - dragOffset;
  const logicalIndex = ((index % count) + count) % count;

  return (
    <section
      className="hero-carousel"
      ref={containerRef}
      onPointerDown={onPointerDown}
      style={{
        margin: "24px 0",
        overflow: "hidden",
        position: "relative",
        cursor: isMulti ? "grab" : "default",
      }}
    >
      {containerWidth > 0 && (
        <div
          style={{
            display: "flex",
            gap: `${gap}px`,
            direction: "ltr",
            transform: `translateX(${-totalShift}px)`,
            transition:
              noTransition || dragging
                ? "none"
                : "transform 0.5s cubic-bezier(0.22, 1, 0.36, 1)",
            userSelect: "none",
            touchAction: "pan-y",
            willChange: "transform",
          }}
        >
          {items.map((slide, i) => {
            const isActive = i === visualIndex;
            return (
              <div
                key={i}
                onClick={() => {
                  if (wasDraggedRef.current) return;
                  if (isActive) onSlideClick(slides[logicalIndex].brand);
                }}
                style={{
                  flex: "0 0 auto",
                  width: `${slideW}px`,
                  minWidth: `${slideW}px`,
                  maxWidth: `${slideW}px`,
                  aspectRatio: isMobile ? "4 / 3" : "16 / 7",
                  borderRadius: "16px",
                  overflow: "hidden",
                  position: "relative",
                  background: "#f5f5f5",
                  opacity: isActive ? 1 : 0.72,
                  transform: isActive ? "scale(1)" : "scale(0.94)",
                  transition: "opacity 0.45s ease, transform 0.45s ease",
                  boxSizing: "border-box",
                }}
              >
                <img
                  src={imageUrl(slide.image, imageRequestWidth)}
                  alt={slide.alt}
                  draggable={false}
                  style={{
                    width: "100%",
                    height: "100%",
                    objectFit: "cover",
                    display: "block",
                    pointerEvents: "none",
                    userSelect: "none",
                    WebkitUserDrag: "none",
                  }}
                />
                {isActive && isMulti && (
                  <div
                    style={{
                      position: "absolute",
                      bottom: isMobile ? "8px" : "14px",
                      left: "50%",
                      transform: "translateX(-50%)",
                      display: "flex",
                      alignItems: "center",
                      gap: isMobile ? "4px" : "5px",
                      padding: isMobile ? "4px 8px" : "6px 10px",
                      background: "rgba(0, 0, 0, 0.32)",
                      borderRadius: "999px",
                      backdropFilter: "blur(4px)",
                      zIndex: 5,
                    }}
                    onClick={(e) => e.stopPropagation()}
                  >
                    {slides.map((_, j) => (
                      <button
                        key={j}
                        type="button"
                        aria-label={`رفتن به اسلاید ${j + 1}`}
                        onClick={(e) => {
                          e.stopPropagation();
                          setIndex(j);
                        }}
                        style={{
                          width: j === logicalIndex
                            ? (isMobile ? "10px" : "16px")
                            : (isMobile ? "4px" : "6px"),
                          height: isMobile ? "4px" : "6px",
                          borderRadius: "3px",
                          background:
                            j === logicalIndex
                              ? "#fff"
                              : "rgba(255, 255, 255, 0.55)",
                          border: 0,
                          padding: 0,
                          cursor: "pointer",
                          transition: "width 0.25s, background 0.25s",
                        }}
                      />
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}

function DealRailV2({
  items, variant, title, seconds, id, changeCart, cart, onViewProduct, onQuickView, onSeeAll,
}) {
  const viewportRef = useRef(null);
  const trackRef = useRef(null);
  const [paused, setPaused] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [copies, setCopies] = useState(8); // initial safe: 8 copies → 24+ cards for 3-item list
  const xRef = useRef(0);
  const unitRef = useRef(0);
  const dragRef = useRef({ startX: 0, x0: 0 });
  const lastTimeRef = useRef(0);
  const count = items.length;

  // Measure the exact width of one full set (unit) and ensure enough copies
  // so that at any x in (-unit, 0], the remaining track to the right >= viewport width.
  useEffect(() => {
    if (count < 2) return undefined;
    const vp = viewportRef.current;
    const tr = trackRef.current;
    if (!vp || !tr) return undefined;

    const measure = () => {
      const kids = tr.children;
      if (kids.length < count * 2) return;
      // Physical left difference is always positive when track is direction:ltr.
      const unit = kids[count].getBoundingClientRect().left - kids[0].getBoundingClientRect().left;
      if (!(unit > 0)) return;
      unitRef.current = unit;
      const vw = vp.getBoundingClientRect().width;
      if (!(vw > 0)) return;
      // Need (copies - 1) * unit >= vw  →  copies >= ceil(vw/unit) + 1.
      // Add +2 safety margin, clamp [4, 12].
      const needed = Math.min(12, Math.max(4, Math.ceil(vw / unit) + 2));
      setCopies((c) => (c === needed ? c : needed));
    };

    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(vp);
    const mo = new MutationObserver(measure);
    mo.observe(tr, { childList: true });
    return () => { ro.disconnect(); mo.disconnect(); };
  }, [count]);

  // rAF loop. Normalizes x into (-unit, 0] with while → resilient to any drag/drift.
  useEffect(() => {
    if (count < 2) return undefined;
    let rafId;
    const tick = (now) => {
      if (!lastTimeRef.current) lastTimeRef.current = now;
      const dt = Math.min(50, now - lastTimeRef.current);
      lastTimeRef.current = now;
      const unit = unitRef.current;
      if (!paused && !dragging) xRef.current -= (dt / 1000) * 40;
      if (unit > 0) {
        while (xRef.current <= -unit) xRef.current += unit;
        while (xRef.current > 0) xRef.current -= unit;
        if (trackRef.current) trackRef.current.style.transform = `translateX(${xRef.current}px)`;
      }
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(rafId);
      lastTimeRef.current = 0;
    };
  }, [paused, dragging, count]);

  const onPointerDown = (e) => {
    if (e.target.closest("button, a")) return;
    dragRef.current = { startX: e.clientX, x0: xRef.current };
    setDragging(true);
  };
  const onPointerMove = (e) => {
    if (!dragging) return;
    xRef.current = dragRef.current.x0 + (e.clientX - dragRef.current.startX);
  };
  const onPointerUp = () => setDragging(false);

  if (!count) return null;

  const staticMode = count < 2;
  const rendered = [];
  if (staticMode) {
    rendered.push({ product: items[0], key: `static-${items[0].id}` });
  } else {
    for (let c = 0; c < copies; c++) {
      for (let i = 0; i < count; i++) {
        rendered.push({ product: items[i], key: `${items[i].id}-${c}-${i}` });
      }
    }
  }

  return (
    <section className={`deal-rail-v2 deal-rail-v2--${variant}`} aria-label={title} id={id}>
      <div className="deal-rail-v2__header">
        <div className="deal-rail-v2__heading">
          <div className="deal-rail-v2__title">
            <span className="deal-star" aria-hidden="true">✳</span>
            {title}
          </div>
          <div className="deal-rail-v2__timer" aria-label="زمان باقی‌مانده">
            <MaterialIcon name="schedule" size={14} />
            <CountdownTimer storageKey={variant} seconds={seconds} />
          </div>
        </div>
        <button type="button" className="deal-rail-v2__see-all" onClick={onSeeAll}>
          مشاهده همه
          <MaterialIcon name="arrow_back" size={14} />
        </button>
      </div>
      <div
        className="deal-rail-v2__viewport"
        ref={viewportRef}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        onMouseEnter={() => setPaused(true)}
        onMouseLeave={() => setPaused(false)}
      >
        <div className="deal-rail-v2__track" ref={trackRef}>
          {rendered.map(({ product, key }) => (
            <div className="deal-rail-v2__item" key={key}>
              <ProductCard
                product={product}
                changeCart={changeCart}
                cart={cart}
                onViewProduct={onViewProduct}
                onQuickView={onQuickView}
              />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ────── Category tiles row (flex wrap) ────── */
function CategoryTilesRow({ categories, onSelect }) {
  if (!categories.length) return null;
  return (
    <section className="category-tiles-row" aria-label="خرید از دسته‌بندی">
      <div className="category-tiles-row__header">
        <div className="category-tiles-row__title">خرید از دسته‌بندی</div>
      </div>
      <div className="category-tiles-row__track">
        {categories.map((category) => (
          <button
            type="button"
            key={category.id || category.name}
            className="category-tiles-row__item"
            onClick={() => onSelect(category.name)}
          >
            <span className="category-tiles-row__image">
              {category.image ? (
                <img src={imageUrl(category.image, 300)} alt={category.name} />
              ) : (
                <MaterialIcon name={category.iconName || "category"} size={36} />
              )}
            </span>
            <span className="category-tiles-row__name">{category.name}</span>
          </button>
        ))}
      </div>
    </section>
  );
}

/* ────── HomePage v2 ────── */
export default function HomePage({
  changeCart, cart, setSelectedProduct, setQuickViewProduct,
}) {
  const { products, categories, config } = useCmsData();
  const navigate = useNavigate();

  const heroSlides = normalizeSlides(config.heroSlides);
  const heroSlides2 = (Array.isArray(config.heroSlides2) && config.heroSlides2.length > 0)
    ? normalizeSlides(config.heroSlides2)
    : heroSlides;
  const heroSeconds = config.timers?.heroSeconds;

  const dealSelected = pickProducts(products, config.dealProductIds);
  const dealItems = dealSelected.length
    ? dealSelected
    : products.filter((p) => p.discount > 0).slice(0, 6);

  const saleSelected = pickProducts(products, config.saleProductIds);
  const saleItems = saleSelected.length
    ? saleSelected
    : products.filter((p) => p.discount > 0).slice(0, 6);

const rootCategories = [...categories].sort((a, b) =>
  (a.sortOrder - b.sortOrder) || String(a.name || "").localeCompare(String(b.name || ""), "fa")
);

  const goBrand = (brand) => {
    if (!brand) { navigate("/shop"); return; }
    navigate(`/shop?brand=${encodeURIComponent(brand)}`);
  };
  const goCategory = (name) => {
    navigate(`/shop?category=${encodeURIComponent(name)}`);
  };

  return (
    <main className="container page-home">
      <HeroCarousel slides={heroSlides} seconds={heroSeconds} onSlideClick={goBrand} />

      <DealRailV2
        items={dealItems}
        variant="deal"
        title="پیشنهاد شگفت‌انگیز"
        id="offers"
        seconds={config.timers?.railSeconds || 115122}
        changeCart={changeCart}
        cart={cart}
        onViewProduct={setSelectedProduct}
        onQuickView={setQuickViewProduct}
        onSeeAll={() => navigate("/shop?deal=1")}
      />

      <CategoryTilesRow categories={rootCategories} onSelect={goCategory} />

      <HeroCarousel slides={heroSlides2} seconds={heroSeconds} onSlideClick={goBrand} />

      <DealRailV2
        items={saleItems}
        variant="sale"
        title="حراج"
        seconds={config.timers?.saleSeconds || 115122}
        changeCart={changeCart}
        cart={cart}
        onViewProduct={setSelectedProduct}
        onQuickView={setQuickViewProduct}
        onSeeAll={() => navigate("/shop?sale=1")}
      />
    </main>
  );
}