// import React, { useEffect, useState } from "react";
// import MaterialIcon from "../components/MaterialIcon.jsx";
// import { formatPrice } from "../data.js";
// import { authFetch } from "../authFetch.js";

// const statusLabels = {
//   pending: "در انتظار پرداخت",
//   paid: "پرداخت‌شده",
//   processing: "در حال آماده‌سازی",
//   shipped: "ارسال‌شده",
//   delivered: "تحویل‌شده",
//   cancelled: "لغوشده",
//   refunded: "مرجوع‌شده",
// };

// export default function ProfilePage({ user, onLogout, onShop }) {
//   const [orders, setOrders] = useState([]);
//   const [loading, setLoading] = useState(false);
//   const [error, setError] = useState("");

//   useEffect(() => {
//     if (!user?.access) {
//       setOrders([]);
//       return undefined;
//     }
//     let active = true;
//     setLoading(true);
//     setError("");

//     authFetch("orders/")
//       .then(async (response) => {
//         const body = await response.json().catch(() => ({}));
//         if (!response.ok) {
//           throw new Error(body.detail || "دریافت سفارش‌ها ناموفق بود.");
//         }
//         return body;
//       })
//       .then((body) => {
//         if (!active) return;
//         setOrders(Array.isArray(body) ? body : body.results || []);
//       })
//       .catch((reason) => {
//         if (active) setError(reason.message);
//       })
//       .finally(() => {
//         if (active) setLoading(false);
//       });

//     return () => {
//       active = false;
//     };
//   }, [user?.access]);

//   if (!user) {
//     return (
//       <main className="container profile-page">
//         <section className="profile-empty">
//           <MaterialIcon name="person" size={36} />
//           <h1>برای دیدن پروفایل وارد شو</h1>
//         </section>
//       </main>
//     );
//   }

//   return (
//     <main className="container profile-page">
//       <div className="breadcrumb">
//         <span>خانه</span>
//         <MaterialIcon name="chevron_left" size={14} />
//         <b>حساب کاربری</b>
//       </div>
//       <header className="profile-heading">
//         <div className="profile-avatar">
//           <MaterialIcon name="person" size={28} />
//         </div>
//         <div>
//           <span className="section-kicker">حساب کاربری هایپرتو</span>
//           <h1>سلام، خوش آمدی!</h1>
//           <p>{user.identifier}</p>
//         </div>
//         <button className="logout-button" onClick={onLogout}>
//           <MaterialIcon name="close" size={16} /> خروج از حساب
//         </button>
//       </header>
//       <div className="profile-grid">
//         <section className="profile-card">
//           <h2>
//             <MaterialIcon name="inventory_2" size={19} /> سفارش‌های من
//           </h2>
//           {loading && (
//             <div className="profile-no-orders">
//               <MaterialIcon name="progress_activity" size={26} />
//               <p>در حال دریافت سفارش‌ها…</p>
//             </div>
//           )}
//           {!loading && error && (
//             <div className="profile-no-orders">
//               <MaterialIcon name="error" size={26} />
//               <p>{error}</p>
//             </div>
//           )}
//           {!loading && !error && orders.length > 0 && (
//             <div className="profile-orders">
//               {orders.map((order) => (
//                 <article key={order.id}>
//                   <div>
//                     <b>#{order.id}</b>
//                     <small>
//                       {order.created_at
//                         ? new Date(order.created_at).toLocaleString("fa-IR")
//                         : "—"}
//                     </small>
//                   </div>
//                   <span>{order.items?.length ?? 0} قلم کالا</span>
//                   <strong>{formatPrice(order.total)}</strong>
//                   <small className="order-state">
//                     {statusLabels[order.status] || order.status}
//                   </small>
//                 </article>
//               ))}
//             </div>
//           )}
//           {!loading && !error && orders.length === 0 && (
//             <div className="profile-no-orders">
//               <MaterialIcon name="shopping_bag" size={30} />
//               <p>هنوز سفارشی ثبت نکرده‌ای.</p>
//               <button className="text-link" onClick={onShop}>
//                 شروع خرید <MaterialIcon name="arrow_back" size={14} />
//               </button>
//             </div>
//           )}
//         </section>
//         <section className="profile-card profile-account">
//           <h2>
//             <MaterialIcon name="person" size={19} /> اطلاعات حساب
//           </h2>
//           <div>
//             <span>شناسه ورود</span>
//             <b>{user.identifier}</b>
//           </div>
//           <div>
//             <span>روش ورود</span>
//             <b>{user.channel === "email" ? "ایمیل" : "شماره موبایل"}</b>
//           </div>
//         </section>
//       </div>
//     </main>
//   );
// }

import React, { useEffect, useState } from "react";
import MaterialIcon from "../components/MaterialIcon.jsx";
import { formatPrice } from "../data.js";
import { authFetch } from "../authFetch.js";
import {
  updateMe, fetchAddresses, createAddress, updateAddress, deleteAddress,
  setDefaultAddress, getUserProfile, isValidPhone,
} from "../identityApi.js";

const statusLabels = {
  pending: "در انتظار پرداخت",
  paid: "پرداخت‌شده",
  processing: "در حال آماده‌سازی",
  shipped: "ارسال‌شده",
  delivered: "تحویل‌شده",
  cancelled: "لغوشده",
  refunded: "مرجوع‌شده",
};

const emptyAddressForm = {
  label: "", receiver_name: "", phone_number: "", province: "", city: "",
  address: "", postal_code: "", house_no: "", unit: "", is_default: false,
};

export default function ProfilePage({ user, onLogout, onShop, onUpdateProfile }) {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [tab, setTab] = useState("orders");

  const profile = getUserProfile(user);

  // فرم پروفایل
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [profileBusy, setProfileBusy] = useState(false);
  const [profileNotice, setProfileNotice] = useState({ type: "", text: "" });

  // آدرس‌ها
  const [addresses, setAddresses] = useState([]);
  const [addressNotice, setAddressNotice] = useState({ type: "", text: "" });
  const [editingAddress, setEditingAddress] = useState(null);  // null | "new" | {id,...}
  const [addressForm, setAddressForm] = useState(emptyAddressForm);
  const [addressBusy, setAddressBusy] = useState(false);

  // سفارش‌ها
  useEffect(() => {
    if (!user?.access) { setOrders([]); return undefined; }
    let active = true;
    setLoading(true);
    setError("");
    authFetch("orders/")
      .then(async (response) => {
        const body = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(body.detail || "دریافت سفارش‌ها ناموفق بود.");
        return body;
      })
      .then((body) => {
        if (!active) return;
        setOrders(Array.isArray(body) ? body : body.results || []);
      })
      .catch((reason) => { if (active) setError(reason.message); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [user?.access]);

  // sync فرم پروفایل
  useEffect(() => {
    setFirstName(profile.first_name || "");
    setLastName(profile.last_name || "");
    setPhoneNumber(profile.phone_number || "");
  }, [user?.access, profile.first_name, profile.last_name, profile.phone_number]);

  // fetch آدرس‌ها
  useEffect(() => {
    if (!user?.access) { setAddresses([]); return; }
    let active = true;
    fetchAddresses().then((list) => { if (active) setAddresses(list); }).catch(() => {});
    return () => { active = false; };
  }, [user?.access]);

  const saveProfile = async (event) => {
    event.preventDefault();
    setProfileNotice({ type: "", text: "" });
    setProfileBusy(true);
    try {
      const payload = {
        first_name: firstName.trim(),
        last_name: lastName.trim(),
      };
      if (phoneNumber.trim()) {
        if (!isValidPhone(phoneNumber)) throw new Error("شماره موبایل باید ۱۱ رقم و با ۰۹ شروع شود.");
        payload.phone_number = phoneNumber.trim();
      }
      const updated = await updateMe(payload);
      onUpdateProfile?.({
        first_name: updated.first_name,
        last_name: updated.last_name,
        phone_number: updated.phone_number,
      });
      setProfileNotice({ type: "ok", text: "اطلاعات با موفقیت ذخیره شد." });
    } catch (reason) {
      setProfileNotice({ type: "err", text: reason.message || "ذخیره ناموفق بود." });
    } finally {
      setProfileBusy(false);
    }
  };

  const openNewAddress = () => {
    setEditingAddress("new");
    setAddressForm(emptyAddressForm);
    setAddressNotice({ type: "", text: "" });
  };

  const openEditAddress = (addr) => {
    setEditingAddress(addr.id);
    setAddressForm({
      label: addr.label || "",
      receiver_name: addr.receiver_name || "",
      phone_number: addr.phone_number || "",
      province: addr.province || "",
      city: addr.city || "",
      address: addr.address || "",
      postal_code: addr.postal_code || "",
      house_no: addr.house_no || "",
      unit: addr.unit || "",
      is_default: Boolean(addr.is_default),
    });
    setAddressNotice({ type: "", text: "" });
  };

  const closeAddressForm = () => {
    setEditingAddress(null);
    setAddressForm(emptyAddressForm);
  };

  const saveAddress = async (event) => {
    event.preventDefault();
    setAddressNotice({ type: "", text: "" });
    if (!isValidPhone(addressForm.phone_number)) {
      setAddressNotice({ type: "err", text: "شماره موبایل باید ۱۱ رقم و با ۰۹ شروع شود." });
      return;
    }
    setAddressBusy(true);
    try {
      const payload = { ...addressForm };
      if (!payload.label) payload.label = "";
      if (!payload.postal_code) payload.postal_code = "";
      let saved;
      if (editingAddress === "new") {
        saved = await createAddress(payload);
      } else {
        saved = await updateAddress(editingAddress, payload);
      }
      const list = await fetchAddresses();
      setAddresses(list);
      setAddressNotice({ type: "ok", text: "آدرس ذخیره شد." });
      closeAddressForm();
    } catch (reason) {
      setAddressNotice({ type: "err", text: reason.message || "ذخیره ناموفق بود." });
    } finally {
      setAddressBusy(false);
    }
  };

  const removeAddress = async (addr) => {
    if (!window.confirm(`آدرس «${addr.label || addr.city || addr.id}» حذف شود؟`)) return;
    try {
      await deleteAddress(addr.id);
      const list = await fetchAddresses();
      setAddresses(list);
      setAddressNotice({ type: "ok", text: "آدرس حذف شد." });
    } catch (reason) {
      setAddressNotice({ type: "err", text: reason.message || "حذف ناموفق بود." });
    }
  };

  const makeDefault = async (addr) => {
    try {
      await setDefaultAddress(addr.id);
      const list = await fetchAddresses();
      setAddresses(list);
    } catch (reason) {
      setAddressNotice({ type: "err", text: reason.message || "تغییر پیش‌فرض ناموفق بود." });
    }
  };

  if (!user) {
    return (
      <main className="container profile-page">
        <section className="profile-empty">
          <MaterialIcon name="person" size={36} />
          <h1>برای دیدن پروفایل وارد شو</h1>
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
        <div className="profile-avatar"><MaterialIcon name="person" size={28} /></div>
        <div>
          <span className="section-kicker">حساب کاربری هایپرتو</span>
          <h1>سلام، خوش آمدی!</h1>
          <p>{user.identifier}</p>
        </div>
        <button className="logout-button" onClick={onLogout}>
          <MaterialIcon name="close" size={16} /> خروج از حساب
        </button>
      </header>

      <div className="profile-tabs">
        <button className={tab === "orders" ? "active" : ""} onClick={() => setTab("orders")}>
          <MaterialIcon name="inventory_2" size={15} /> سفارش‌های من
        </button>
        <button className={tab === "profile" ? "active" : ""} onClick={() => setTab("profile")}>
          <MaterialIcon name="person" size={15} /> اطلاعات حساب
        </button>
        <button className={tab === "addresses" ? "active" : ""} onClick={() => setTab("addresses")}>
          <MaterialIcon name="local_shipping" size={15} /> آدرس‌های من
        </button>
      </div>

      {tab === "orders" && (
        <section className="profile-card">
          <h2><MaterialIcon name="inventory_2" size={19} /> سفارش‌های من</h2>
          {loading && (<div className="profile-no-orders"><MaterialIcon name="progress_activity" size={26} /><p>در حال دریافت سفارش‌ها…</p></div>)}
          {!loading && error && (<div className="profile-no-orders"><MaterialIcon name="error" size={26} /><p>{error}</p></div>)}
          {!loading && !error && orders.length > 0 && (
            <div className="profile-orders">
              {orders.map((order) => (
                <article key={order.id}>
                  <div>
                    <b>#{order.id}</b>
                    <small>{order.created_at ? new Date(order.created_at).toLocaleString("fa-IR") : "—"}</small>
                  </div>
                  <span>{order.items?.length ?? 0} قلم کالا</span>
                  <strong>{formatPrice(order.total)}</strong>
                  <small className="order-state">{statusLabels[order.status] || order.status}</small>
                </article>
              ))}
            </div>
          )}
          {!loading && !error && orders.length === 0 && (
            <div className="profile-no-orders">
              <MaterialIcon name="shopping_bag" size={30} />
              <p>هنوز سفارشی ثبت نکرده‌ای.</p>
              <button className="text-link" onClick={onShop}>شروع خرید <MaterialIcon name="arrow_back" size={14} /></button>
            </div>
          )}
        </section>
      )}

      {tab === "profile" && (
        <section className="profile-card">
          <h2><MaterialIcon name="person" size={19} /> ویرایش اطلاعات حساب</h2>
          <form className="profile-form" onSubmit={saveProfile}>
            <label>نام<input value={firstName} onChange={(e) => setFirstName(e.target.value)} placeholder="نام" /></label>
            <label>نام خانوادگی<input value={lastName} onChange={(e) => setLastName(e.target.value)} placeholder="نام خانوادگی" /></label>
            <label>شماره موبایل<input value={phoneNumber} onChange={(e) => setPhoneNumber(e.target.value)} placeholder="مثلاً 09121234567" dir="ltr" inputMode="tel" minLength={11} maxLength={11} /></label>
            <div className="profile-form-static">
              <span>شناسه ورود (ایمیل)</span>
              <b dir="ltr">{profile.email || user.identifier}</b>
            </div>
            {profileNotice.text && (<p className={`notice ${profileNotice.type}`}>{profileNotice.text}</p>)}
            <button className="dark-cta" type="submit" disabled={profileBusy}>
              {profileBusy ? "در حال ذخیره…" : "ذخیره تغییرات"}
            </button>
          </form>
        </section>
      )}

      {tab === "addresses" && (
        <section className="profile-card">
          <div className="profile-card-head">
            <h2><MaterialIcon name="local_shipping" size={19} /> آدرس‌های من</h2>
            {!editingAddress && (
              <button className="dark-cta" onClick={openNewAddress} type="button">
                <MaterialIcon name="add" size={16} /> افزودن آدرس
              </button>
            )}
          </div>

          {addressNotice.text && (<p className={`notice ${addressNotice.type}`}>{addressNotice.text}</p>)}

          {editingAddress && (
            <form className="profile-form" onSubmit={saveAddress}>
              <label>برچسب (اختیاری)<input value={addressForm.label} onChange={(e) => setAddressForm({ ...addressForm, label: e.target.value })} placeholder="مثلاً خانه، محل کار" /></label>
              <label>نام گیرنده<input required value={addressForm.receiver_name} onChange={(e) => setAddressForm({ ...addressForm, receiver_name: e.target.value })} placeholder="نام و نام خانوادگی گیرنده" /></label>
              <label>شماره موبایل<input required value={addressForm.phone_number} onChange={(e) => setAddressForm({ ...addressForm, phone_number: e.target.value })} dir="ltr" inputMode="tel" minLength={11} maxLength={11} /></label>
              <label>استان<input required value={addressForm.province} onChange={(e) => setAddressForm({ ...addressForm, province: e.target.value })} placeholder="استان" /></label>
              <label>شهر<input required value={addressForm.city} onChange={(e) => setAddressForm({ ...addressForm, city: e.target.value })} placeholder="شهر" /></label>
              <label>نشانی کامل<textarea required value={addressForm.address} onChange={(e) => setAddressForm({ ...addressForm, address: e.target.value })} placeholder="خیابان، کوچه، پلاک" rows={3} /></label>
              <div className="profile-form-row">
                <label>پلاک<input value={addressForm.house_no} onChange={(e) => setAddressForm({ ...addressForm, house_no: e.target.value })} placeholder="پلاک" /></label>
                <label>واحد<input value={addressForm.unit} onChange={(e) => setAddressForm({ ...addressForm, unit: e.target.value })} placeholder="واحد" /></label>
                <label>کد پستی<input value={addressForm.postal_code} onChange={(e) => setAddressForm({ ...addressForm, postal_code: e.target.value })} dir="ltr" inputMode="numeric" maxLength={10} placeholder="۱۰ رقم" /></label>
              </div>
              <label className="profile-form-check">
                <input type="checkbox" checked={addressForm.is_default} onChange={(e) => setAddressForm({ ...addressForm, is_default: e.target.checked })} />
                <span>این آدرس پیش‌فرض باشد</span>
              </label>
              <div className="profile-form-actions">
                <button className="dark-cta" type="submit" disabled={addressBusy}>{addressBusy ? "در حال ذخیره…" : "ذخیره آدرس"}</button>
                <button className="outline-button" type="button" onClick={closeAddressForm} disabled={addressBusy}>انصراف</button>
              </div>
            </form>
          )}

          {!editingAddress && addresses.length === 0 && (
            <div className="profile-no-orders">
              <MaterialIcon name="local_shipping" size={30} />
              <p>هنوز آدرسی ثبت نکرده‌ای.</p>
            </div>
          )}

          {!editingAddress && addresses.length > 0 && (
            <div className="address-list">
              {addresses.map((addr) => (
                <article key={addr.id} className={`address-item ${addr.is_default ? "default" : ""}`}>
                  <div className="address-item-head">
                    <b>{addr.label || "آدرس"}{addr.is_default ? " (پیش‌فرض)" : ""}</b>
                    <small>{addr.receiver_name}</small>
                  </div>
                  <div className="address-item-body">
                    {addr.province}، {addr.city}، {addr.address}
                    {addr.house_no ? `، پلاک ${addr.house_no}` : ""}
                    {addr.unit ? `، واحد ${addr.unit}` : ""}
                    <br />
                    تلفن: <span dir="ltr">{addr.phone_number}</span>
                  </div>
                  <div className="address-item-actions">
                    <button type="button" className="primary" onClick={() => openEditAddress(addr)}>ویرایش</button>
                    {!addr.is_default && (<button type="button" onClick={() => makeDefault(addr)}>پیش‌فرض کن</button>)}
                    <button type="button" className="danger" onClick={() => removeAddress(addr)}>حذف</button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      )}
    </main>
  );
}