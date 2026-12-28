import React, { useState } from "react";
import MaterialIcon from "../components/MaterialIcon.jsx";

const CHANNELS = [
  { icon: "call", color: "#22c55e", label: "شماره تماس:", value: "0900 000 00 00" },
  { icon: "photo_camera", color: "#e11d48", label: "اینستاگرام:", value: "@hypereto" },
  { icon: "chat", color: "#25D366", label: "واتساپ:", value: "0900 000 00 00" },
  { icon: "send", color: "#229ED9", label: "تلگرام:", value: "@hypereto" },
  { icon: "chat_bubble", color: "#10b981", label: "بله:", value: "hypereto" },
  { icon: "chat_bubble", color: "#8b5cf6", label: "روبیکا:", value: "hypereto" },
  { icon: "mail", color: "#ef4444", label: "ایمیل:", value: "tamin@hypereto.com" },
];

const EMPTY = { name: "", email: "", mobile: "", cityCode: "", phone: "", company: "", address: "", products: "", notes: "" };

export default function SupplierPage({ openPage }) {
  const [form, setForm] = useState(EMPTY);
  const [notice, setNotice] = useState({ type: "", text: "" });
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setNotice({ type: "", text: "" });
    if (!form.name.trim() || !form.mobile.trim() || !form.company.trim() || !form.address.trim() || !form.products.trim()) {
      setNotice({ type: "err", text: "لطفاً فیلدهای ستاره‌دار را کامل کنید." });
      return;
    }
    setBusy(true);
    // TODO: اتصال به endpoint بک‌اند (POST /api/v1/suppliers/apply/)
    setTimeout(() => {
      setBusy(false);
      setNotice({ type: "ok", text: "اطلاعات شما با موفقیت ثبت شد. تیم تامین‌کنندگان به‌زودی با شما تماس می‌گیرد." });
      setForm(EMPTY);
    }, 400);
  };

  return (
    <main className="container supplier-page">
      <div className="breadcrumb">
        <button type="button" className="breadcrumb-home" onClick={() => openPage("home")}>خانه</button>
        <MaterialIcon name="chevron_left" size={14} />
        <b>امور تامین‌کنندگان</b>
      </div>

      <div className="supplier-banner">
        در صورتیکه کارخانه، بخش یا تامین کننده محصولات هایپرمارکت (طبق دسته‌بندی سایت ما) هستید میتوانید از طریق فرم زیر اطلاعات خود را برای ما ارسال فرمایید تا با شما تماس بگیریم
      </div>

      <div className="supplier-grid">
        <form className="supplier-form" onSubmit={submit}>
          <div className="supplier-row">
            <label>
              نام و نام خانوادگی <span className="req">*</span>
              <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
            </label>
            <label>
              ایمیل
              <input value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} dir="ltr" type="email" />
            </label>
          </div>
          <div className="supplier-row">
            <label>
              شماره موبایل <span className="req">*</span>
              <input value={form.mobile} onChange={(e) => setForm({ ...form, mobile: e.target.value })} dir="ltr" inputMode="tel" placeholder="09xxxxxxxxx" required />
            </label>
            <label>
              شماره ثابت <span className="req">*</span>
              <div className="supplier-phone-row">
                <input value={form.cityCode} onChange={(e) => setForm({ ...form, cityCode: e.target.value })} dir="ltr" placeholder="کد شهر" />
                <input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} dir="ltr" placeholder="شماره ثابت" />
              </div>
            </label>
          </div>
          <label>
            نام شرکت / برند <span className="req">*</span>
            <input value={form.company} onChange={(e) => setForm({ ...form, company: e.target.value })} required />
          </label>
          <label>
            آدرس <span className="req">*</span>
            <textarea value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} rows={2} required />
          </label>
          <label>
            محصولات / خدمات <span className="req">*</span>
            <small className="supplier-hint">(کالاهایی که امکان تولید و عرضه آن را دارید و همچنین میزان تولید و تامین آن را بنویسید)</small>
            <textarea value={form.products} onChange={(e) => setForm({ ...form, products: e.target.value })} rows={3} required />
          </label>
          <label>
            توضیحات تکمیلی
            <small className="supplier-hint">در صورتیکه نیاز به توضیحات خاصی دارید بنویسید:</small>
            <textarea value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} rows={3} />
          </label>
          {notice.text && <p className={`supplier-notice ${notice.type}`}>{notice.text}</p>}
          <button type="submit" className="dark-cta" disabled={busy}>
            {busy ? "در حال ارسال…" : "ارسال اطلاعات"}
          </button>
        </form>

        <aside className="supplier-sidebar">
          <h3>تماس با امور تامین‌کنندگان</h3>
          <ul className="supplier-channels">
            {CHANNELS.map((ch, i) => (
              <li key={i}>
                <span className="supplier-channel-icon" style={{ color: ch.color }}>
                  <MaterialIcon name={ch.icon} size={18} />
                </span>
                <div>
                  <small>{ch.label}</small>
                  <b dir="ltr">{ch.value}</b>
                </div>
              </li>
            ))}
          </ul>
        </aside>
      </div>
    </main>
  );
}