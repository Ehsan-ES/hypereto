import React, { useState } from "react";
import MaterialIcon from "../components/MaterialIcon.jsx";

const CONTACT_ITEMS = [
  { icon: "call", label: "تلفن پشتیبانی و امور مشتریان:", value: "09120000000 (روز هفته، 9 صبح الی 22 شب)" },
  { icon: "sms", label: "سامانه پیامکی:", value: "10000000" },
  { icon: "mail", label: "ایمیل سازمانی:", value: "info@hypereto.com" },
  { icon: "mail", label: "ایمیل تیم فنی (خطاهای سیستم):", value: "support@hypereto.com" },
  { icon: "mail", label: "امور تامین‌کنندگان و همکاری با کارخانجات:", value: "tamin@hypereto.com" },
  { icon: "location_on", label: "آدرس دفتر مرکزی:", value: "استان تهران، شهر تهران، بزرگراه لشگری" },
  { icon: "markunread_mailbox", label: "کد پستی:", value: "11111-11111" },
];

export default function ContactPage({ openPage }) {
  const [form, setForm] = useState({ name: "", phone: "", subject: "", message: "" });
  const [notice, setNotice] = useState({ type: "", text: "" });
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setNotice({ type: "", text: "" });
    if (!form.name.trim() || !form.phone.trim() || !form.message.trim()) {
      setNotice({ type: "err", text: "لطفاً نام، شماره تماس و متن پیام را کامل کنید." });
      return;
    }
    setBusy(true);
    // TODO: اتصال به endpoint بک‌اند (POST /api/v1/contact/)
    setTimeout(() => {
      setBusy(false);
      setNotice({ type: "ok", text: "پیام شما با موفقیت ثبت شد. به‌زودی با شما تماس می‌گیریم." });
      setForm({ name: "", phone: "", subject: "", message: "" });
    }, 400);
  };

  return (
    <main className="container contact-page">
      <div className="breadcrumb">
        <button type="button" className="breadcrumb-home" onClick={() => openPage("home")}>خانه</button>
        <MaterialIcon name="chevron_left" size={14} />
        <b>ارتباط با ما</b>
      </div>

      <div className="contact-card">
        <div className="contact-top">
          <h2 className="contact-title">ارتباط با ما (Contact Us)</h2>
          <h1 className="contact-heading">تماس با هایپرتو؛ همراهی و پاسخگویی بی‌وقفه</h1>
          <p className="contact-desc">
            ما در هایپرتو در تمام ساعات شبانه‌روز مشتاقانه آماده شنیدن صدا، نظرات، پیشنهادات و پاسخگویی به پرسش‌های شما هستیم.
          </p>
          <h3 className="contact-section-title">راه‌های ارتباطی مستقیم:</h3>
          <ul className="contact-list">
            {CONTACT_ITEMS.map((item, i) => (
              <li key={i}>
                <MaterialIcon name={item.icon} size={16} />
                <span><b>{item.label}</b> {item.value}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="contact-body">
          <div className="contact-map">
            <iframe
              title="نقشه دفتر مرکزی هایپرتو"
              src="https://www.openstreetmap.org/export/embed.html?bbox=51.25%2C35.65%2C51.45%2C35.78&layer=mapnik&marker=35.715%2C51.375"
              loading="lazy"
            ></iframe>
          </div>

          <form className="contact-form" onSubmit={submit}>
            <label>
              نام و نام خانوادگی (الزامی)
              <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="نام کامل" required />
            </label>
            <label>
              تلفن همراه (الزامی)
              <input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="09120000000" dir="ltr" inputMode="tel" required />
            </label>
            <label>
              موضوع
              <input value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} placeholder="موضوع پیام" />
            </label>
            <label>
              متن پیام
              <textarea value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} rows={5} placeholder="پیام خود را بنویسید..." required />
            </label>
            {notice.text && <p className={`contact-notice ${notice.type}`}>{notice.text}</p>}
            <button type="submit" className="dark-cta" disabled={busy}>
              {busy ? "در حال ارسال…" : "ارسال پیام"}
            </button>
          </form>
        </div>
      </div>
    </main>
  );
}