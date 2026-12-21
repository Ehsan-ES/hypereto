import React, { useCallback, useEffect, useState } from "react";
import { API_BASE_URL } from "../cmsApi.js";
import MaterialIcon from "../components/MaterialIcon.jsx";
import {
  AccountingPage,
  ArticlesPage,
  CategoriesPage,
  CustomersPage,
  HomePage,
  InventoryPage,
  MediaPage,
  OrdersPage,
  ProductsPage,
  UsersPage,
} from "./CmsPages.jsx";
import "./cms.css";

const MENU = [
  ["dashboard", "نمای کلی", "dashboard", ["super_admin", "content_manager", "order_manager", "inventory_manager", "accountant"]],
  ["products", "محصولات", "inventory_2", ["super_admin", "content_manager"]],
  ["inventory", "انبارداری", "warehouse", ["super_admin", "inventory_manager"]],
  ["accounting", "حسابداری و گزارش", "monitoring", ["super_admin", "accountant"]],
  ["categories", "دسته‌بندی‌ها", "category", ["super_admin", "content_manager"]],
  ["articles", "مقاله‌ها", "article", ["super_admin", "content_manager"]],
  ["home", "صفحهٔ اصلی", "web", ["super_admin", "content_manager"]],
  ["orders", "سفارش‌ها", "receipt_long", ["super_admin", "order_manager"]],
  ["customers", "مشتریان", "person", ["super_admin", "order_manager"]],
  ["users", "کاربران", "verified_user", ["super_admin"]],
  ["media", "رسانه‌ها", "perm_media", ["super_admin", "content_manager"]],
];
const Icon = ({ name, size = 20 }) => <MaterialIcon name={name} size={size} className="cms-icon" />;
const toRows = (value) => (Array.isArray(value) ? value : value.results || []);

async function allRows(token, path) {
  const result = [];
  let page = 1;
  let hasNext = true;
  while (hasNext && page <= 100) {
    const response = await api(token, `${path}${path.includes("?") ? "&" : "?"}page=${page}`);
    if (Array.isArray(response)) return response;
    result.push(...(response.results || []));
    hasNext = Boolean(response.next);
    page += 1;
  }
  return result;
}

async function api(token, path, options = {}) {
  const headers = { ...(options.headers || {}) };
  if (token) headers.Authorization = `Bearer ${token}`;
  if (options.body && !(options.body instanceof FormData)) headers["Content-Type"] = "application/json";
  const response = await fetch(`${API_BASE_URL}/${path.replace(/^\//, "")}`, { ...options, headers });
  let body = {};
  try {
    body = await response.json();
  } catch {
    body = {};
  }
  if (!response.ok) {
    const err = new Error(body.detail || Object.values(body).flat().join(" ") || "درخواست ناموفق بود.");
    err.status = response.status;
    throw err;
  }
  return body;
}

export default function CmsApp() {
  const [token, setToken] = useState(() => sessionStorage.getItem("hypereto_cms_access") || "");
  const [username, setUsername] = useState(() => sessionStorage.getItem("hypereto_cms_name") || "مدیر سایت");
  const [page, setPageState] = useState(() => sessionStorage.getItem("hypereto_cms_page") || "dashboard");
  const setPage = (next) => {
    sessionStorage.setItem("hypereto_cms_page", next);
    setPageState(next);
  };
  const [data, setData] = useState({
    summary: {},
    products: [],
    categories: [],
    articles: [],
    block: null,
    orders: [],
    media: [],
    stockLevels: [],
    movements: [],
    accounts: [],
    journals: [],
    financialReport: {},
    shipments: [],
    deliverySlots: [],
    cmsUsers: [],
    customers: [],
  });
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [me, setMe] = useState(null);

  // ─── ۱. logout (useCallback پایدار) ───
  const logout = useCallback(() => {
    sessionStorage.removeItem("hypereto_cms_access");
    sessionStorage.removeItem("hypereto_cms_name");
    sessionStorage.removeItem("hypereto_cms_login_at");
    sessionStorage.removeItem("hypereto_cms_page");
    setToken("");
    setMe(null);
  }, []);

  // ─── ۲. load (useCallback پایدار) — باید قبل از هر useEffect که به آن نیاز دارد تعریف شود ───
  const load = useCallback(async () => {
    if (!token) return;
    setBusy(true);
    setError("");
    const fetchSafe = async (fn, fallback) => {
      try {
        return await fn();
      } catch (reason) {
        if (reason?.status === 403) return fallback;
        throw reason;
      }
    };
    try {
      const [
        summary, products, categories, articles, blocks, orders, media,
        stockLevels, movements, accounts, journals, financialReport,
        shipments, deliverySlots, cmsUsers, customers,
      ] = await Promise.all([
        fetchSafe(() => api(token, "cms/summary/"), {}),
        fetchSafe(() => allRows(token, "products/"), []),
        fetchSafe(() => allRows(token, "categories/"), []),
        fetchSafe(() => allRows(token, "articles/"), []),
        fetchSafe(() => api(token, "content-blocks/?content_page=home&placement=home"), []),
        fetchSafe(() => allRows(token, "orders/"), []),
        fetchSafe(() => api(token, "cms/media/"), []),
        fetchSafe(() => allRows(token, "stock-levels/"), []),
        fetchSafe(() => allRows(token, "stock-movements/"), []),
        fetchSafe(() => allRows(token, "accounts/"), []),
        fetchSafe(() => allRows(token, "journal-entries/"), []),
        fetchSafe(() => api(token, "cms/reports/financial/"), {}),
        fetchSafe(() => allRows(token, "shipments/"), []),
        fetchSafe(() => allRows(token, "delivery-slots/"), []),
        fetchSafe(() => allRows(token, "cms/users/"), []),
        fetchSafe(() => allRows(token, "cms/customers/"), []),
      ]);
      setData({
        summary,
        products,
        categories,
        articles,
        block: toRows(blocks).find((item) => item.key === "homepage-config"),
        orders,
        media,
        stockLevels,
        movements,
        accounts,
        journals,
        financialReport,
        shipments,
        deliverySlots,
        cmsUsers,
        customers,
      });
    } catch (reason) {
      setError(reason.message);
      if (/token|اعتبار|credentials/i.test(reason.message || "")) logout();
    } finally {
      setBusy(false);
    }
  }, [token, logout]);

  // ─── ۳. session timeout ───
  useEffect(() => {
    if (!token) return undefined;
    let loginAt = Number(sessionStorage.getItem("hypereto_cms_login_at") || 0);
    if (!loginAt) {
      loginAt = Date.now();
      sessionStorage.setItem("hypereto_cms_login_at", String(loginAt));
    }
    const elapsed = Date.now() - loginAt;
    const twoHours = 2 * 60 * 60 * 1000;
    const remaining = twoHours - elapsed;
    if (remaining <= 0) {
      logout();
      return undefined;
    }
    const timeout = window.setTimeout(logout, remaining);
    return () => window.clearTimeout(timeout);
  }, [token, logout]);

  // ─── ۴. auth/me ───
  useEffect(() => {
    if (!token) {
      setMe(null);
      return;
    }
    api(token, "auth/me/")
      .then(setMe)
      .catch((reason) => {
        if (/token|اعتبار|credentials/i.test(reason.message || "")) logout();
        setMe(null);
      });
  }, [token, logout]);

  // ─── ۵. load data when me is ready ───
  useEffect(() => {
    if (token && me) load();
  }, [token, me, load]);

  // ─── ۶. role guard ───
  useEffect(() => {
    if (!me) return;
    const isSuper = me.is_superuser || (me.roles || []).includes("super_admin");
    const allowed = (roles) => isSuper || (me.roles || []).some((r) => roles.includes(r));
    const visibleMenu = MENU.filter(([, , , roles]) => allowed(roles));
    if (!visibleMenu.some(([id]) => id === page)) {
      setPage("dashboard");
    }
  }, [me, page]);

  const login = async (credentials) => {
    const result = await api("", "auth/cms/login/", { method: "POST", body: JSON.stringify(credentials) });
    sessionStorage.setItem("hypereto_cms_access", result.access);
    sessionStorage.setItem("hypereto_cms_name", result.username);
    sessionStorage.setItem("hypereto_cms_login_at", String(Date.now()));
    setUsername(result.username);
    setToken(result.access);
  };

  const save = async (path, record, id) => {
    await api(token, `${path}/${id ? `${id}/` : ""}`, {
      method: id ? "PATCH" : "POST",
      body: JSON.stringify(record),
    });
    setNotice("تغییرات ذخیره شد.");
    await load();
  };

  const remove = async (path, id) => {
    if (!window.confirm("از حذف این مورد مطمئنی؟")) return;
    await api(token, `${path}/${id}/`, { method: "DELETE" });
    setNotice("مورد حذف شد.");
    await load();
  };

  if (!token) return <Login onLogin={login} />;
  if (!me) return <div className="cms-loading">در حال بارگذاری…</div>;

  const isSuper = me.is_superuser || (me.roles || []).includes("super_admin");
  const allowed = (roles) => isSuper || (me.roles || []).some((r) => roles.includes(r));
  const visibleMenu = MENU.filter(([, , , roles]) => allowed(roles));
  const canSee = (id) => visibleMenu.some(([mid]) => mid === id);
  const currentPage = MENU.find(([id]) => id === page);

  return (
    <div className="cms-app" dir="rtl">
      <aside className="cms-sidebar">
        <a href="/" className="cms-logo">
          <span><Icon name="storefront" size={24} /></span>
          <b>هایپرتو<small>مدیریت فروشگاه</small></b>
        </a>
        <small className="cms-nav-title">مدیریت محتوا</small>
        <nav>
          {visibleMenu.map(([id, title, icon]) => (
            <button
              className={page === id ? "active" : ""}
              key={id}
              onClick={() => {
                setPage(id);
                setNotice("");
              }}
            >
              <Icon name={icon} />
              <span>{title}</span>
            </button>
          ))}
        </nav>
        <div className="cms-sidebar-user">
          <span><Icon name="person" /></span>
          <div>
            <b>{username}</b>
            <small>{(me.roles_display || []).join("، ") || "مدیر سایت"}</small>
          </div>
          <button title="خروج امن" onClick={logout}>
            <Icon name="logout" />
          </button>
        </div>
      </aside>
      <main className="cms-main">
        <header className="cms-topbar">
          <div>
            <small>هایپرتو / پنل مدیریت</small>
            <h1>{currentPage?.[1] || ""}</h1>
          </div>
          <div className="cms-top-actions">
            <a href="/" target="_blank" rel="noreferrer">
              <Icon name="open_in_new" size={18} /> مشاهدهٔ فروشگاه
            </a>
            <button onClick={load} title="به‌روزرسانی">
              <Icon name="refresh" />
            </button>
            <span>{username.slice(0, 1)}</span>
          </div>
        </header>
        {error && <Notice kind="error" text={error} onClose={() => setError("")} />}
        {notice && <Notice kind="success" text={notice} onClose={() => setNotice("")} />}
        {busy && <div className="cms-loading">در حال همگام‌سازی…</div>}
        {!busy && page === "dashboard" && (
          <Dashboard summary={data.summary} products={data.products} go={setPage} />
        )}
        {!busy && page === "products" && canSee("products") && (
          <ProductsPage items={data.products} categories={data.categories} token={token} onSave={save} onDelete={remove} onRefresh={load} />
        )}
        {!busy && page === "categories" && canSee("categories") && (
          <CategoriesPage items={data.categories} categories={data.categories} token={token} onSave={save} onDelete={remove} />
        )}
        {!busy && page === "articles" && canSee("articles") && (
          <ArticlesPage items={data.articles} token={token} onSave={save} onDelete={remove} />
        )}
        {!busy && page === "home" && canSee("home") && (
          <HomePage
            block={data.block}
            products={data.products}
            categories={data.categories}
            token={token}
            onSave={(content, id) => save("content-blocks", { content }, id)}
          />
        )}
        {!busy && page === "orders" && canSee("orders") && (
          <OrdersPage items={data.orders} token={token} onRefresh={load} />
        )}
        {!busy && page === "inventory" && canSee("inventory") && (
          <InventoryPage products={data.products} stockLevels={data.stockLevels} movements={data.movements} onRefresh={load} />
        )}
        {!busy && page === "accounting" && canSee("accounting") && (
          <AccountingPage accounts={data.accounts} journals={data.journals} report={data.financialReport} token={token} onRefresh={load} />
        )}
        {!busy && page === "media" && canSee("media") && (
          <MediaPage items={data.media} token={token} onRefresh={load} />
        )}
        {!busy && page === "users" && canSee("users") && (
          <UsersPage items={data.cmsUsers} token={token} onSave={save} onRefresh={load} />
        )}
        {!busy && page === "customers" && canSee("customers") && (
          <CustomersPage items={data.customers} token={token} onRefresh={load} />
        )}
        <footer className="cms-footer">تغییرها در دیتابیس ذخیره می‌شوند؛ برای دیدن آن‌ها فروشگاه را تازه‌سازی کن.</footer>
      </main>
    </div>
  );
}

function Login({ onLogin }) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const submit = async (event) => {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      await onLogin({ username, password });
    } catch (reason) {
      setError(reason.message);
    } finally {
      setBusy(false);
    }
  };
  return (
    <main className="cms-login" dir="rtl">
      <form onSubmit={submit}>
        <a href="/" className="cms-logo">
          <span><Icon name="storefront" size={25} /></span>
          <b>هایپرتو<small>پنل مدیریت محتوا</small></b>
        </a>
        <small className="cms-eyebrow">ورود مدیران</small>
        <h1>مدیریت سایت</h1>
        <p>با حساب مدیر سایت وارد شو.</p>
        <label>
          نام کاربری
          <input required autoComplete="username" value={username} onChange={(event) => setUsername(event.target.value)} />
        </label>
        <label>
          گذرواژه
          <input required type="password" autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} />
        </label>
        {error && <Notice kind="error" text={error} />}
        <button className="cms-primary" disabled={busy}>
          {busy ? "در حال ورود…" : "ورود به CMS"}
          <Icon name="arrow_back" />
        </button>
        <small className="cms-login-hint">فقط حساب‌های staff اجازهٔ ورود دارند.</small>
      </form>
    </main>
  );
}

function Notice({ kind, text, onClose }) {
  return (
    <div className={`cms-notice ${kind}`}>
      <Icon name={kind === "error" ? "error" : "check_circle"} size={19} />
      {text}
      {onClose && (
        <button onClick={onClose}>
          <Icon name="close" size={18} />
        </button>
      )}
    </div>
  );
}

function Dashboard({ summary, products, go }) {
  const cards = [
    ["محصولات", summary.products, "inventory_2", "products"],
    ["دسته‌ها", summary.categories, "category", "categories"],
    ["مقاله‌ها", summary.articles, "article", "articles"],
    ["سفارش‌ها", summary.orders, "receipt_long", "orders"],
  ];
  return (
    <div className="cms-content">
      <section className="cms-welcome">
        <small>مدیریت ساده و یک‌جا</small>
        <h2>سلام، امروز چه چیزی را به‌روز می‌کنی؟</h2>
        <p>محتوای فروشگاه را با فرم‌های آشنا مدیریت کن؛ نیازی به ویرایش JSON یا کد نیست.</p>
        <button className="cms-primary" onClick={() => go("home")}>
          <Icon name="tune" /> تنظیم صفحهٔ اصلی
        </button>
      </section>
      <div className="cms-stats">
        {cards.map(([label, value, icon, target]) => (
          <button key={label} onClick={() => go(target)}>
            <Icon name={icon} size={24} />
            <small>{label}</small>
            <b>{Number(value || 0).toLocaleString("fa-IR")}</b>
          </button>
        ))}
      </div>
      <section className="cms-box">
        <header>
          <div>
            <h2>آخرین محصولات</h2>
            <p>مدیریت کاتالوگ فروشگاه</p>
          </div>
          <button className="cms-outline" onClick={() => go("products")}>
            همهٔ محصولات <Icon name="arrow_back" />
          </button>
        </header>
        {products.length ? (
          products.slice(0, 5).map((item) => (
            <div className="cms-recent" key={item.id}>
              <span>{item.image_url ? <img src={item.image_url} alt="" /> : <Icon name={item.icon_name || "inventory_2"} />}</span>
              <b>{item.name}</b>
              <small>{item.category_name}</small>
              <strong>{Number(item.price).toLocaleString("fa-IR")} تومان</strong>
            </div>
          ))
        ) : (
          <div className="cms-empty">
            <Icon name="inventory_2" size={36} />
            <b>هنوز محصولی ثبت نشده</b>
            <button className="cms-outline" onClick={() => go("products")}>
              افزودن محصول
            </button>
          </div>
        )}
      </section>
      <section className="cms-shortcut-grid">
        {[
          ["products", "add_box", "افزودن محصول"],
          ["articles", "edit_note", "نوشتن مقاله"],
          ["home", "web", "ویرایش صفحهٔ اصلی"],
          ["media", "perm_media", "کتابخانهٔ رسانه"],
        ].map(([target, icon, title]) => (
          <button key={target} onClick={() => go(target)}>
            <Icon name={icon} size={24} />
            {title}
            <Icon name="chevron_left" />
          </button>
        ))}
      </section>
    </div>
  );
}