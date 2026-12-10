import React, { useEffect, useState } from "react";
import MaterialIcon from "../components/MaterialIcon.jsx";
import { formatPrice } from "../data.js";
import { API_BASE_URL } from "../cmsApi.js";

const statusLabels = {
  pending: "در انتظار پرداخت",
  paid: "پرداخت‌شده",
  processing: "در حال آماده‌سازی",
  shipped: "ارسال‌شده",
  delivered: "تحویل‌شده",
  cancelled: "لغوشده",
  refunded: "مرجوع‌شده",
};

export default function ProfilePage({ user, onLogout, onShop }) {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!user?.access) {
      setOrders([]);
      return undefined;
    }
    let active = true;
    setLoading(true);
    setError("");
    fetch(`${API_BASE_URL}/orders/`, {
      headers: { Authorization: `Bearer ${user.access}` },
    })
      .then(async (response) => {
        const body = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(body.detail || "دریافت سفارش‌ها ناموفق بود.");
        return body;
      })
      .then((body) => {
        if (!active) return;
        setOrders(Array.isArray(body) ? body : body.results || []);
      })
      .catch((reason) => {
        if (active) setError(reason.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [user?.access]);

  if (!user) {
    return (
      <main className="container profile-page">
        <section className="profile-empty">
          <MaterialIcon name="person" size={36} />
          <h1>برای دیدن پروفایل وارد شو</h1>
          <p>ورود امن با کد یکبارمصرف انجام می‌شود.</p>
        </section>
      </main>
    );
  }

  return (
    <main className="container profile-page">
      <div className="breadcrumb">
        <span>خانه</span>
        <MaterialIcon name="chevron_left" size={14} />
        <b>حساب کاربری</b>
      </div>
      <header className="profile-heading">
        <div className="profile-avatar">
          <MaterialIcon name="person" size={28} />
        </div>
        <div>
          <span className="section-kicker">حساب کاربری هایپرتو</span>
          <h1>سلام، خوش برگشتی!</h1>
          <p>{user.identifier}</p>
        </div>
        <button className="logout-button" onClick={onLogout}>
          <MaterialIcon name="close" size={16} /> خروج از حساب
        </button>
      </header>
      <div className="profile-grid">
        <section className="profile-card">
          <h2>
            <MaterialIcon name="inventory_2" size={19} /> سفارش‌های من
          </h2>
          {loading && (
            <div className="profile-no-orders">
              <MaterialIcon name="progress_activity" size={26} />
              <p>در حال دریافت سفارش‌ها…</p>
            </div>
          )}
          {!loading && error && (
            <div className="profile-no-orders">
              <MaterialIcon name="error" size={26} />
              <p>{error}</p>
              <button className="text-link" onClick={() => window.location.reload()}>
                تلاش دوباره
              </button>
            </div>
          )}
          {!loading && !error && orders.length > 0 && (
            <div className="profile-orders">
              {orders.map((order) => (
                <article key={order.id}>
                  <div>
                    <b>#{order.id}</b>
                    <small>
                      {order.created_at
                        ? new Date(order.created_at).toLocaleString("fa-IR")
                        : "—"}
                    </small>
                  </div>
                  <span>{order.items?.length ?? 0} قلم کالا</span>
                  <strong>{formatPrice(order.total)}</strong>
                  <small className="order-state">
                    {statusLabels[order.status] || order.status}
                  </small>
                </article>
              ))}
            </div>
          )}
          {!loading && !error && orders.length === 0 && (
            <div className="profile-no-orders">
              <MaterialIcon name="shopping_bag" size={30} />
              <p>هنوز سفارشی ثبت نکرده‌ای.</p>
              <button className="text-link" onClick={onShop}>
                شروع خرید <MaterialIcon name="arrow_back" size={14} />
              </button>
            </div>
          )}
        </section>
        <section className="profile-card profile-account">
          <h2>
            <MaterialIcon name="person" size={19} /> اطلاعات حساب
          </h2>
          <div>
            <span>شناسه ورود</span>
            <b>{user.identifier}</b>
          </div>
          <div>
            <span>روش ورود</span>
            <b>{user.channel === "email" ? "ایمیل" : "شماره موبایل"}</b>
          </div>
          <small>ورود با کد یکبارمصرف انجام می‌شود.</small>
        </section>
      </div>
    </main>
  );
}