import React from "react";
import MaterialIcon from "./MaterialIcon.jsx";

export default function SiteFooter({ openPage }) {
  return (
    <footer className="footer"><div className="container"><div className="footer-main">
      <div className="footer-about">
        <button className="brand" onClick={() => openPage("home")}><span className="brand-mark"><span /></span><span className="brand-name">هایپرتو<small>خرید تازه، زندگی بهتر</small></span></button>
        <p>ما اینجاییم تا خرید روزانه رو ساده‌تر، تازه‌تر و دلنشین‌تر کنیم. محصولات خوب، با عشق تا در خونه‌ی شما.</p>
        <div className="socials"><button aria-label="اینستاگرام"><MaterialIcon name="photo_camera" size={16} /></button><button aria-label="تلگرام"><MaterialIcon name="send" size={16} /></button><button aria-label="لینکدین"><MaterialIcon name="business_center" size={16} /></button></div>
      </div>
      <div className="footer-col"><b>راهنمای خرید</b><button>نحوه ثبت سفارش</button><button>شیوه‌های پرداخت</button><button>رویه ارسال سفارش</button><button>پیگیری سفارش</button></div>
      <div className="footer-col"><b>با هایپرتو</b><button>درباره ما</button><button>تماس با ما</button><button>همکاری با ما</button><button onClick={() => openPage("blog")}>وبلاگ</button></div>
      <div className="newsletter"><b>عضو خانواده‌ی هایپرتو شو!</b><p>از تخفیف‌ها و تازه‌ترین خبرها باخبر شو.</p><div><input placeholder="ایمیل‌ت رو وارد کن" aria-label="ایمیل برای عضویت در خبرنامه" /><button aria-label="عضویت"><MaterialIcon name="arrow_back" size={17} /></button></div><small><MaterialIcon name="check" size={13} /> بدون پیام اضافه، فقط خبرهای خوب!</small></div>
    </div><div className="footer-bottom"><span>© ۱۴۰۴ هایپرتو. همه‌ی حقوق محفوظ است.</span><span>با ♥ برای روزهای تازه‌تر ساخته شده</span></div></div></footer>
  );
}
