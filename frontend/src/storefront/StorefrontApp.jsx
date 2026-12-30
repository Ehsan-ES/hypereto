import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Routes, Route, useNavigate, useParams } from "react-router-dom";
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
import { resolveStories } from "../data.js";
import ContactPage from "../pages/ContactPage.jsx";
import SupplierPage from "../pages/SupplierPage.jsx";

function readLocal(key, fallback) {
  try { return JSON.parse(localStorage.getItem(key) || JSON.stringify(fallback)); } catch { return fallback; }
}

function ProductRoute({ products, cart, changeCart, onOpenProduct, onShop }) {
  const { id } = useParams();
  const [product, setProduct] = useState(null);
  useEffect(() => {
    if (!id) { setProduct(null); return undefined; }
    const listed = products.find((item) => String(item.id) === String(id)) || null;
    setProduct(listed);
    let active = true;
    fetchCmsProduct(id).then((next) => { if (active) setProduct(next); }).catch(() => {});
    return () => { active = false; };
  }, [id, products]);
  return <ProductPage product={product} products={products} quantity={cart[product?.id] || 0} changeCart={changeCart} onOpenProduct={onOpenProduct} onShop={onShop} />;
}

function BlogRoute({ blogs }) {
  const { id } = useParams();
  const navigate = useNavigate();
  const selected = id
    ? (blogs.find((item) => String(item.id) === String(id) || item.title === decodeURIComponent(id)) || null)
    : null;
  const handleSelect = (blog) => {
    if (blog?.id != null) navigate("/blog/" + blog.id);
    else if (blog?.title) navigate("/blog/" + encodeURIComponent(blog.title));
  };
  return <BlogPage selectedBlog={selected} onSelect={handleSelect} onBack={() => navigate("/blog")} />;
}

function InfoRoute({ openPage }) {
  const { page } = useParams();
  const key = /^\d+$/.test(page) ? `info-${page}` : page;
  if (key === "info-1") return <ContactPage openPage={openPage} />;
  if (key === "info-4") return <SupplierPage openPage={openPage} />;
  return <InfoPage page={key} openPage={openPage} />;
}

export default function StorefrontApp() {
  const cms = useCmsData();
  const navigate = useNavigate();
  const [cart, setCart] = useState(() => readLocal("hypereto_cart", {}));
  const [dark, setDarkState] = useState(() => {
  try { return JSON.parse(localStorage.getItem("hypereto_dark") || "false"); }
  catch { return false; }
  });
  const setDark = useCallback((value) => {
  setDarkState((prev) => {
    const next = typeof value === "function" ? value(prev) : value;
    try { localStorage.setItem("hypereto_dark", JSON.stringify(next)); } catch {}
    return next;
  });
  }, []);
  const [sidebar, setSidebar] = useState(true);
  const [activeStoryIndex, setActiveStoryIndex] = useState(null);
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [cartOpen, setCartOpen] = useState(false);
  const [loginOpen, setLoginOpen] = useState(false);
  const [user, setUser] = useState(() => readLocal("hypereto_user", null));

  useEffect(() => {
    const handleExpired = () => {
      setUser(null);
      localStorage.removeItem("hypereto_user");
      setLoginOpen(true);
    };
    window.addEventListener("hypereto:session-expired", handleExpired);
    return () => window.removeEventListener("hypereto:session-expired", handleExpired);
  }, []);

  const openPage = useCallback((next, data = null) => {
    if (next === "home") navigate("/");
    else if (next === "shop") navigate("/shop");
    else if (next === "blog") {
      if (data && data.id != null) navigate("/blog/" + data.id);
      else navigate("/blog");
    }
    else if (next === "checkout") navigate("/checkout");
    else if (next === "profile") navigate("/profile");
    else if (typeof next === "string" && next.startsWith("info-")) navigate("/info/" + next.slice(5));
    else navigate("/info/" + next);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, [navigate]);

  const openProduct = useCallback((product) => {
    if (!product?.id) return;
    navigate("/products/" + product.id);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, [navigate]);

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

  const updateProfile = useCallback((patch) => {
  setUser((old) => {
    if (!old) return old;
    const next = { ...old, ...patch };
    if (old.user && typeof old.user === "object") {
      next.user = { ...old.user, ...patch };
    }
    localStorage.setItem("hypereto_user", JSON.stringify(next));
    return next;
  });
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
      phone: details.phone,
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

  const theme = cms.config.theme || {};
  return <div className={dark ? "app dark" : "app"} style={{ "--brand-red": theme.primary || "#DC2626", "--accent-yellow": theme.yellow || "#fcbf49", "--accent-orange": theme.orange || "#fca311", "--accent-pink": theme.pink || "#ef476f", "--accent-lilac": theme.lilac || "#e0aaff", "--accent-gold": theme.gold || "#ffd60a" }}>
    <a className="top-banner" href="#offers"><span className="banner-spark">✳</span> ارسال رایگان برای خریدهای بالای ۷۰۰ هزار تومان <span>همین حالا خرید کن</span><MaterialIcon name="arrow_back" size={15} /></a>
    <SiteHeader cartCount={cartCount} openPage={openPage} onAccount={() => user ? openPage("profile") : setLoginOpen(true)} onCart={() => setCartOpen(true)} signedIn={Boolean(user)} dark={dark} setDark={setDark} />
    <SiteNavbar openPage={openPage} dark={dark} setDark={setDark} cartCount={cartCount} onCart={() => setCartOpen(true)} />
    <Routes>
      <Route path="/" element={<HomePage changeCart={changeCart} cart={cart} setSelectedProduct={openProduct} setQuickViewProduct={setSelectedProduct} />} />      <Route path="/shop" element={<ShopPage changeCart={changeCart} cart={cart} onViewProduct={openProduct} onQuickView={setSelectedProduct} />} />
      <Route path="/blog" element={<BlogRoute blogs={cms.blogs} />} />
      <Route path="/blog/:id" element={<BlogRoute blogs={cms.blogs} />} />
      <Route path="/products/:id" element={<ProductRoute products={cms.products} cart={cart} changeCart={changeCart} onOpenProduct={openProduct} onShop={() => openPage("shop")} />} />
      <Route path="/checkout" element={<CheckoutPage user={user} items={cartItems} cart={cart} subtotal={subtotal} shipping={shipping} onRequireLogin={() => setLoginOpen(true)} onPlaceOrder={placeOrder} onCart={() => setCartOpen(true)} onFinish={() => openPage("home")} />} />
      <Route path="/profile" element={<ProfilePage user={user} onLogout={logout} onShop={() => openPage("shop")} />} onUpdateProfile={updateProfile} />
      <Route path="/info/:page" element={<InfoRoute openPage={openPage} />} />
      <Route path="*" element={<HomePage changeCart={changeCart} cart={cart} setSelectedProduct={openProduct} setQuickViewProduct={setSelectedProduct} />} />    </Routes>
    <SiteFooter openPage={openPage} />
    {selectedProduct && <ProductDetailModal product={selectedProduct} quantity={cart[selectedProduct.id] || 0} onClose={() => setSelectedProduct(null)} onQuantityChange={(delta) => changeCart(selectedProduct.id, delta)} />}
    {cartOpen && <CartDrawer items={cartItems} cart={cart} subtotal={subtotal} shipping={shipping} onClose={() => setCartOpen(false)} onQuantityChange={changeCart} onCheckout={() => { setCartOpen(false); openPage("checkout"); }} onShop={() => { setCartOpen(false); openPage("shop"); }} />}
    {activeStoryIndex !== null && <StoryModal stories={resolveStories(cms.config)} storyIndex={activeStoryIndex} setStoryIndex={setActiveStoryIndex} close={() => setActiveStoryIndex(null)} openShop={() => openPage("shop")} />}
    {loginOpen && <LoginModal close={() => setLoginOpen(false)} onAuthenticated={authenticate} />}
  </div>;
}