import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useCmsData } from "./CmsContext.jsx";
import { API_BASE_URL, fetchCmsProduct } from "../cmsApi.js";
import SiteHeader from "../components/SiteHeader.jsx";
import SiteNavbar from "../components/SiteNavbar.jsx";
import SiteFooter from "../components/SiteFooter.jsx";
import ProductDetailModal from "../components/ProductDetailModal.jsx";
import CartDrawer from "../components/CartDrawer.jsx";
import LoginModal from "../components/LoginModal.jsx";
import StoryModal from "../components/StoryModal.jsx";
import MaterialIcon from "../components/MaterialIcon.jsx";
import HomePage from "../pages/HomePage.jsx";
import ShopPage from "../pages/ShopPage.jsx";
import BlogPage from "../pages/BlogPage.jsx";
import CheckoutPage from "../pages/CheckoutPage.jsx";
import ProfilePage from "../pages/ProfilePage.jsx";
import InfoPage from "../pages/InfoPage.jsx";
import ProductPage from "../pages/ProductPage.jsx";
import { authFetch } from "../authFetch.js";

function productIdFromPath() {
  return window.location.pathname.match(/^\/products\/(\d+)\/?$/)?.[1] || null;
}

function readLocal(key, fallback) {
  try { return JSON.parse(localStorage.getItem(key) || JSON.stringify(fallback)); } catch { return fallback; }
}

export default function StorefrontApp() {
  const cms = useCmsData();
  const [page, setPage] = useState(() => productIdFromPath() ? "product" : "home");
  const [routeProductId, setRouteProductId] = useState(() => productIdFromPath());
  const [routeProduct, setRouteProduct] = useState(null);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("همه دسته‌ها");
  const [sort, setSort] = useState("پیشنهاد هایپرتو");
  const [cart, setCart] = useState(() => readLocal("hypereto_cart", {}));
  const [dark, setDark] = useState(false);
  const [sidebar, setSidebar] = useState(true);
  const [activeStoryIndex, setActiveStoryIndex] = useState(null);
  const [selectedBlog, setSelectedBlog] = useState(null);
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [cartOpen, setCartOpen] = useState(false);
  const [loginOpen, setLoginOpen] = useState(false);
  const [user, setUser] = useState(() => readLocal("hypereto_user", null));

  useEffect(() => {
    const syncRoute = () => {
      const id = productIdFromPath();
      setRouteProductId(id);
      setPage(id ? "product" : "home");
    };
    window.addEventListener("popstate", syncRoute);
    return () => window.removeEventListener("popstate", syncRoute);
  }, []);

  useEffect(() => {
    if (!routeProductId) { setRouteProduct(null); return undefined; }
    const listedProduct = cms.products.find((item) => String(item.id) === String(routeProductId));
    if (listedProduct) setRouteProduct(listedProduct);
    let active = true;
    fetchCmsProduct(routeProductId).then((product) => { if (active) setRouteProduct(product); }).catch(() => {
      if (active && !listedProduct) setRouteProduct(null);
    });
    return () => { active = false; };
  }, [cms.products, routeProductId]);

  useEffect(() => {
  const handleExpired = () => {
    setUser(null);
    localStorage.removeItem("hypereto_user");
    setLoginOpen(true);
  };
  window.addEventListener("hypereto:session-expired", handleExpired);
  return () =>
    window.removeEventListener("hypereto:session-expired", handleExpired);
}, []);


  const openPage = useCallback((next, data = null) => {
    if (productIdFromPath()) window.history.pushState({ page: next }, "", "/");
    setRouteProductId(null);
    setPage(next);
    setSelectedBlog(next === "blog" ? data : null);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, []);

  const openProduct = useCallback((product) => {
    if (!product?.id) return;
    window.history.pushState({ productId: product.id }, "", `/products/${product.id}`);
    setRouteProductId(String(product.id));
    setRouteProduct(product);
    setPage("product");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, []);

  const changeCart = useCallback((id, delta) => {
    setCart((old) => {
      const next = { ...old, [id]: Math.max(0, (old[id] || 0) + delta) };
      if (!next[id]) delete next[id];
      localStorage.setItem("hypereto_cart", JSON.stringify(next));
      return next;
    });
  }, []);

  const authenticate = useCallback((session) => {
    setUser(session);
    localStorage.setItem("hypereto_user", JSON.stringify(session));
  }, []);

  const logout = useCallback(() => {
    setUser(null);
    localStorage.removeItem("hypereto_user");
    openPage("home");
  }, [openPage]);

  const cartItems = useMemo(() => cms.products.filter((item) => cart[item.id]), [cms.products, cart]);
  const subtotal = useMemo(() => cartItems.reduce((total, item) => total + item.price * cart[item.id], 0), [cartItems, cart]);
  const shipping = subtotal === 0 || subtotal >= 700000 ? 0 : 45000;
  const cartCount = Object.values(cart).reduce((total, count) => total + count, 0);

  const placeOrder = useCallback(async (details) => {
  const response = await authFetch("orders/", {
    method: "POST",
    body: JSON.stringify({
      address_snapshot: {
        address: details.address,
        phone: details.phone,
        payment_method: details.paymentMethod,
      },
      items: cartItems.map((item) => ({
        product: item.id,
        quantity: cart[item.id],
      })),
    }),
  });

  const text = await response.text();
  let result;
  try {
    result = JSON.parse(text);
  } catch {
    console.error("Order creation failed. Server response:", text);
    throw new Error("خطای سرور در ثبت سفارش. کنسول مرورگر را ببین.");
  }

  if (!response.ok) {
    throw new Error(
      result.detail ||
        Object.values(result).flat().join(" ") ||
        "ثبت سفارش انجام نشد."
    );
  }

  const order = {
    ...result,
    createdAt: new Date(result.created_at).toLocaleString("fa-IR"),
    items: cartItems.map((item) => ({ ...item, quantity: cart[item.id] })),
    user: user.identifier,
    ...details,
  };

  setCart({});
  localStorage.setItem("hypereto_cart", "{}");
  return order;
}, [cart, cartItems, user]);

  let view;
  if (page === "product") view = <ProductPage product={routeProduct} products={cms.products} quantity={cart[routeProduct?.id] || 0} changeCart={changeCart} onOpenProduct={openProduct} onShop={() => openPage("shop")} />;
  else if (page === "shop") view = <ShopPage changeCart={changeCart} cart={cart} onViewProduct={openProduct} onQuickView={setSelectedProduct} category={category} setCategory={setCategory} sort={sort} setSort={setSort} query={query} setQuery={setQuery} />;
  else if (page === "blog") view = <BlogPage selectedBlog={selectedBlog} onSelect={setSelectedBlog} onBack={() => setSelectedBlog(null)} />;
  else if (page === "checkout") view = <CheckoutPage user={user} items={cartItems} cart={cart} subtotal={subtotal} shipping={shipping} onRequireLogin={() => setLoginOpen(true)} onPlaceOrder={placeOrder} onCart={() => setCartOpen(true)} onFinish={() => openPage("home")} />;
  else if (page === "profile") view = <ProfilePage user={user} onLogout={logout} onShop={() => openPage("shop")} />;
  else if (page !== "home") view = <InfoPage page={page} openPage={openPage} />;
  else view = <HomePage changeCart={changeCart} cart={cart} openPage={openPage} setSelectedProduct={openProduct} setQuickViewProduct={setSelectedProduct} setActiveStoryIndex={setActiveStoryIndex} />;

  const theme = cms.config.theme || {};
  return <div className={dark ? "app dark" : "app"} style={{ "--brand-red": theme.primary || "#e63946", "--accent-yellow": theme.yellow || "#fcbf49", "--accent-orange": theme.orange || "#fca311", "--accent-pink": theme.pink || "#ef476f", "--accent-lilac": theme.lilac || "#e0aaff", "--accent-gold": theme.gold || "#ffd60a" }}>
    <a className="top-banner" href="#offers"><span className="banner-spark">✳</span> ارسال رایگان برای خریدهای بالای ۷۰۰ هزار تومان <span>همین حالا خرید کن</span><MaterialIcon name="arrow_back" size={15} /></a>
    <SiteHeader cartCount={cartCount} query={query} setQuery={setQuery} category={category} setCategory={setCategory} openPage={openPage} onAccount={() => user ? openPage("profile") : setLoginOpen(true)} onCart={() => setCartOpen(true)} signedIn={Boolean(user)} />
    <SiteNavbar openPage={openPage} dark={dark} setDark={setDark} cartCount={cartCount} onCart={() => setCartOpen(true)} />
    {view}
    <SiteFooter openPage={openPage} />
    {selectedProduct && <ProductDetailModal product={selectedProduct} quantity={cart[selectedProduct.id] || 0} onClose={() => setSelectedProduct(null)} onQuantityChange={(delta) => changeCart(selectedProduct.id, delta)} />}
    {cartOpen && <CartDrawer items={cartItems} cart={cart} subtotal={subtotal} shipping={shipping} onClose={() => setCartOpen(false)} onQuantityChange={changeCart} onCheckout={() => { setCartOpen(false); openPage("checkout"); }} onShop={() => { setCartOpen(false); openPage("shop"); }} />}
    {activeStoryIndex !== null && <StoryModal stories={cms.config.stories || []} storyIndex={activeStoryIndex} setStoryIndex={setActiveStoryIndex} close={() => setActiveStoryIndex(null)} openShop={() => openPage("shop")} />}
    {loginOpen && <LoginModal close={() => setLoginOpen(false)} onAuthenticated={authenticate} />}
  </div>;
}
