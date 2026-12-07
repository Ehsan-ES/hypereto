import React from "react";
import MaterialIcon from "../components/MaterialIcon.jsx";

export default function InfoPage({ page, openPage }) {
  const information = {
    "info-0": ["راهنمای خرید", "خرید از هایپرتو ساده‌ست؛ محصول مورد نظرت رو انتخاب کن، به سبد خرید اضافه کن و سفارش رو نهایی کن."],
    "info-1": ["با ما در ارتباط باش", "تیم پشتیبانی هایپرتو هر روز، در تمام ساعت‌ها، همراه شماست."],
    "info-2": ["سوالات متداول", "پاسخ سوال‌های متداول درباره سفارش، پرداخت، ارسال و بازگشت وجه."],
    "info-3": ["درباره هایپرتو", "ما برای خرید روزانه‌ی تازه‌تر، ساده‌تر و دلنشین‌تر کنار شما هستیم."],
    "info-4": ["همکاری با تأمین‌کنندگان", "به خانواده‌ی تأمین‌کنندگان هایپرتو بپیوندید و محصولات باکیفیت‌تان را به مشتریان بیشتری معرفی کنید."],
  };
  const [title, text] = information[page] || ["رهگیری سفارش", "شماره سفارش را وارد کن تا از آخرین وضعیت آن باخبر شوی."];
  return <main className="container info-page"><div className="breadcrumb"><span>خانه</span><MaterialIcon name="chevron_left" size={14} /><b>{title}</b></div><div className="info-card"><span className="info-icon"><MaterialIcon name="inventory_2" size={27} /></span><span className="section-kicker">همیشه کنار تو</span><h1>{title}</h1><p>{text}</p>{page === "info-5" && <div className="track-input"><input placeholder="مثلاً HY-2048" /><button className="dark-cta">پیگیری سفارش</button></div>}<button onClick={() => openPage("home")} className="text-link">بازگشت به صفحه اصلی <MaterialIcon name="arrow_back" size={15} /></button></div></main>;
}
