// import React, { useState } from "react";
// import { formatPrice } from "../data.js";
// import MaterialIcon from "../components/MaterialIcon.jsx";

// export default function CheckoutPage({ user, items, cart, subtotal, shipping, onRequireLogin, onPlaceOrder, onCart, onFinish }) {
//   const [address, setAddress] = useState("");
//   const [phone, setPhone] = useState(user?.identifier || "");
//   const [paymentMethod, setPaymentMethod] = useState("cod");
//   const [notice, setNotice] = useState("");
//   const [order, setOrder] = useState(null);
//   const [busy, setBusy] = useState(false);
//   const total = subtotal + shipping;

//   const submitOrder = async (event) => {
//     event.preventDefault();
//     if (!user) { setNotice("برای ثبت سفارش ابتدا وارد حساب کاربری‌ات شو."); onRequireLogin(); return; }
//     if (!address.trim() || !phone.trim()) { setNotice("شماره تماس و نشانی تحویل را کامل کن."); return; }
//     setNotice(""); setBusy(true);
//     try { setOrder(await onPlaceOrder({ address: address.trim(), phone: phone.trim(), paymentMethod })); }
//     catch (reason) { setNotice(reason.message || "ثبت سفارش انجام نشد."); }
//     finally { setBusy(false); }
//   };

//   if (order) return <main className="container checkout-page"><section className="order-success"><span><MaterialIcon name="check" size={32} /></span><h1>سفارش ثبت شد</h1><p>کد پیگیری: <b>{order.id}</b></p><p>این نسخه نمایشی است؛ هیچ پرداخت بانکی انجام نشده است.</p><button className="dark-cta" onClick={onFinish}>بازگشت به فروشگاه <MaterialIcon name="arrow_back" size={16} /></button></section></main>;
//   if (!items.length) return <main className="container checkout-page"><div className="checkout-empty"><MaterialIcon name="shopping_bag" size={38} /><h1>سبد خرید خالی است</h1><p>برای ادامه، اول محصولی به سبدت اضافه کن.</p><button className="dark-cta" onClick={onCart}>نمایش سبد خرید</button></div></main>;

//   return <main className="container checkout-page"><div className="breadcrumb"><span>خانه</span><MaterialIcon name="chevron_left" size={14} /><b>تکمیل سفارش</b></div><header className="checkout-heading"><span className="section-kicker">فقط چند قدم تا خرید</span><h1>تکمیل سفارش</h1><p>نشانی و روش پرداخت را انتخاب کن.</p></header>
//     <form className="checkout-layout" onSubmit={submitOrder}><section className="checkout-form-card"><h2><MaterialIcon name="local_shipping" size={20} /> اطلاعات تحویل</h2><label>شماره تماس<input required value={phone} onChange={(event) => setPhone(event.target.value)} placeholder="مثلاً 09121234567" dir="ltr" /></label><label>نشانی کامل<textarea required value={address} onChange={(event) => setAddress(event.target.value)} placeholder="استان، شهر، خیابان، پلاک و واحد" rows={4} /></label><h2><MaterialIcon name="shopping_bag" size={20} /> روش پرداخت</h2><label className={`payment-option ${paymentMethod === "cod" ? "selected" : ""}`}><input type="radio" name="payment" value="cod" checked={paymentMethod === "cod"} onChange={() => setPaymentMethod("cod")} /><span><b>پرداخت هنگام تحویل</b><small>هزینه را هنگام دریافت سفارش پرداخت می‌کنی.</small></span><MaterialIcon name="inventory_2" size={19} /></label><label className={`payment-option ${paymentMethod === "demo" ? "selected" : ""}`}><input type="radio" name="payment" value="demo" checked={paymentMethod === "demo"} onChange={() => setPaymentMethod("demo")} /><span><b>پرداخت آنلاین آزمایشی</b><small>درگاه واقعی هنوز به پروژه متصل نشده است.</small></span><MaterialIcon name="verified_user" size={19} /></label>{notice && <p className="checkout-notice" role="alert">{notice}</p>}<button className="dark-cta checkout-submit" type="submit" disabled={busy}>{busy ? "در حال ثبت سفارش…" : "ثبت سفارش"} <MaterialIcon name="arrow_back" size={16} /></button><small className="demo-payment-note">پرداخت آنلاین واقعی هنوز به درگاه متصل نیست؛ سفارش در سیستم ثبت و موجودی رزرو می‌شود.</small></section>
//       <aside className="checkout-summary"><h2>خلاصه سفارش</h2>{items.map((item) => <div className="checkout-line" key={item.id}><span>{item.title} <small>× {cart[item.id]}</small></span><b>{formatPrice(item.price * cart[item.id])}</b></div>)}<div className="checkout-line"><span>هزینه ارسال</span><b>{shipping ? formatPrice(shipping) : "رایگان"}</b></div><div className="checkout-grand-total"><span>مبلغ نهایی</span><strong>{formatPrice(total)}</strong></div><small>هزینه ارسال برای سفارش بالای ۷۰۰ هزار تومان رایگان است.</small></aside>
//     </form>
//   </main>;
// }


import React, { useEffect, useState } from "react";
import { formatPrice } from "../data.js";
import MaterialIcon from "../components/MaterialIcon.jsx";
import { fetchAddresses, getUserProfile, isValidPhone, formatAddress } from "../identityApi.js";

export default function CheckoutPage({ user, items, cart, subtotal, shipping, onRequireLogin, onPlaceOrder, onCart, onFinish }) {
  const profile = getUserProfile(user);
  const [address, setAddress] = useState("");
  const [phone, setPhone] = useState(profile.phone_number || "");
  const [paymentMethod, setPaymentMethod] = useState("cod");
  const [notice, setNotice] = useState("");
  const [order, setOrder] = useState(null);
  const [busy, setBusy] = useState(false);
  const [addresses, setAddresses] = useState([]);
  const [selectedAddressId, setSelectedAddressId] = useState("");
  const total = subtotal + shipping;

  useEffect(() => {
    if (!user?.access) return;
    let active = true;
    fetchAddresses()
      .then((list) => {
        if (!active) return;
        setAddresses(list);
        if (list.length) {
          const def = list.find((a) => a.is_default) || list[0];
          setSelectedAddressId(def.id);
          setAddress(formatAddress(def));
          setPhone(def.phone_number || "");
        }
      })
      .catch(() => {});
    return () => { active = false; };
  }, [user?.access]);

  const pickAddress = (addr) => {
    setSelectedAddressId(addr.id);
    setAddress(formatAddress(addr));
    setPhone(addr.phone_number || "");
  };

  const pickNew = () => {
    setSelectedAddressId("new");
    setAddress("");
    setPhone(profile.phone_number || "");
  };

  const submitOrder = async (event) => {
    event.preventDefault();
    if (!user) { setNotice("برای ثبت سفارش ابتدا وارد حساب کاربری‌ات شو."); onRequireLogin(); return; }
    if (!address.trim() || !phone.trim()) { setNotice("شماره تماس و نشانی تحویل را کامل کن."); return; }
    if (!isValidPhone(phone)) { setNotice("شماره موبایل باید ۱۱ رقم و با ۰۹ شروع شود."); return; }
    setNotice(""); setBusy(true);
    try { setOrder(await onPlaceOrder({ address: address.trim(), phone: phone.trim(), paymentMethod })); }
    catch (reason) { setNotice(reason.message || "ثبت سفارش انجام نشد."); }
    finally { setBusy(false); }
  };

  if (order) return <main className="container checkout-page"><section className="order-success"><span><MaterialIcon name="check" size={32} /></span><h1>سفارش ثبت شد</h1><p>کد پیگیری: <b>{order.id}</b></p><p>این نسخه نمایشی است؛ هیچ پرداخت بانکی انجام نشده است.</p><button className="dark-cta" onClick={onFinish}>بازگشت به فروشگاه <MaterialIcon name="arrow_back" size={16} /></button></section></main>;
  if (!items.length) return <main className="container checkout-page"><div className="checkout-empty"><MaterialIcon name="shopping_bag" size={38} /><h1>سبد خرید خالی است</h1><p>برای ادامه، اول محصولی به سبدت اضافه کن.</p><button className="dark-cta" onClick={onCart}>نمایش سبد خرید</button></div></main>;

  return <main className="container checkout-page"><div className="breadcrumb"><span>خانه</span><MaterialIcon name="chevron_left" size={14} /><b>تکمیل سفارش</b></div><header className="checkout-heading"><span className="section-kicker">فقط چند قدم تا خرید</span><h1>تکمیل سفارش</h1><p>نشانی و روش پرداخت را انتخاب کن.</p></header>
    <form className="checkout-layout" onSubmit={submitOrder}><section className="checkout-form-card"><h2><MaterialIcon name="local_shipping" size={20} /> اطلاعات تحویل</h2>
      {addresses.length > 0 && (
        <div className="checkout-addresses">
          {addresses.map((addr) => (
            <label key={addr.id} className={`checkout-address-option ${selectedAddressId === addr.id ? "selected" : ""}`}>
              <input type="radio" name="saved-address" checked={selectedAddressId === addr.id} onChange={() => pickAddress(addr)} />
              <span>
                <b>{addr.label || "آدرس"}{addr.is_default ? " (پیش‌فرض)" : ""}</b>
                <small>{addr.receiver_name} — {formatAddress(addr)}</small>
              </span>
            </label>
          ))}
          <label className={`checkout-address-option ${selectedAddressId === "new" ? "selected" : ""}`}>
            <input type="radio" name="saved-address" checked={selectedAddressId === "new"} onChange={pickNew} />
            <span><b>آدرس جدید (دستی وارد کن)</b></span>
          </label>
        </div>
      )}
      <label>شماره تماس<input required value={phone} onChange={(event) => setPhone(event.target.value)} placeholder="مثلاً 09121234567" dir="ltr" inputMode="tel" minLength={11} maxLength={11} /></label>
      <label>نشانی کامل<textarea required value={address} onChange={(event) => setAddress(event.target.value)} placeholder="استان، شهر، خیابان، پلاک و واحد" rows={4} /></label>
      <h2><MaterialIcon name="shopping_bag" size={20} /> روش پرداخت</h2><label className={`payment-option ${paymentMethod === "cod" ? "selected" : ""}`}><input type="radio" name="payment" value="cod" checked={paymentMethod === "cod"} onChange={() => setPaymentMethod("cod")} /><span><b>پرداخت هنگام تحویل</b><small>هزینه را هنگام دریافت سفارش پرداخت می‌کنی.</small></span><MaterialIcon name="inventory_2" size={19} /></label><label className={`payment-option ${paymentMethod === "demo" ? "selected" : ""}`}><input type="radio" name="payment" value="demo" checked={paymentMethod === "demo"} onChange={() => setPaymentMethod("demo")} /><span><b>پرداخت آنلاین آزمایشی</b><small>درگاه واقعی هنوز به پروژه متصل نشده است.</small></span><MaterialIcon name="verified_user" size={19} /></label>{notice && <p className="checkout-notice" role="alert">{notice}</p>}<button className="dark-cta checkout-submit" type="submit" disabled={busy}>{busy ? "در حال ثبت سفارش…" : "ثبت سفارش"} <MaterialIcon name="arrow_back" size={16} /></button><small className="demo-payment-note">پرداخت آنلاین واقعی هنوز به درگاه متصل نیست؛ سفارش در سیستم ثبت و موجودی رزرو می‌شود.</small></section>
      <aside className="checkout-summary"><h2>خلاصه سفارش</h2>{items.map((item) => <div className="checkout-line" key={item.id}><span>{item.title} <small>× {cart[item.id]}</small></span><b>{formatPrice(item.price * cart[item.id])}</b></div>)}<div className="checkout-line"><span>هزینه ارسال</span><b>{shipping ? formatPrice(shipping) : "رایگان"}</b></div><div className="checkout-grand-total"><span>مبلغ نهایی</span><strong>{formatPrice(total)}</strong></div><small>هزینه ارسال برای سفارش بالای ۷۰۰ هزار تومان رایگان است.</small></aside>
    </form>
  </main>;
}