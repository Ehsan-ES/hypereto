// import React, { useState } from "react";
// import MaterialIcon from "./MaterialIcon.jsx";

// export default function LoginModal({ close, onAuthenticated }) {
//   const [mode, setMode] = useState("login");
//   const [email, setEmail] = useState("");
//   const [password, setPassword] = useState("");
//   const [firstName, setFirstName] = useState("");
//   const [lastName, setLastName] = useState("");
//   const [phone, setPhone] = useState("");
//   const [error, setError] = useState("");
//   const [busy, setBusy] = useState(false);
//   const apiBase = import.meta.env.VITE_API_BASE_URL || "http://localhost:8000/api/v1";

//   const submit = async (event) => {
//     event.preventDefault();
//     setBusy(true);
//     setError("");
//     try {
//       if (mode === "register") {
//         const regRes = await fetch(`${apiBase}/auth/register/`, {
//           method: "POST",
//           headers: { "Content-Type": "application/json" },
//           body: JSON.stringify({
//             email,
//             password,
//             first_name: firstName,
//             last_name: lastName,
//             phone_number: phone,
//           }),
//         });
//         const regData = await regRes.json();
//         if (!regRes.ok) {
//           setError(regData.detail || Object.values(regData).flat().join(" ") || "ثبت‌نام ناموفق بود.");
//           return;
//         }
//       }
//       const res = await fetch(`${apiBase}/auth/login/`, {
//         method: "POST",
//         headers: { "Content-Type": "application/json" },
//         body: JSON.stringify({ email, password }),
//       });
//       const data = await res.json();
//       if (!res.ok) {
//         setError(data.detail || "ورود ناموفق بود.");
//         return;
//       }
//       onAuthenticated({
//         access: data.access,
//         refresh: data.refresh,
//         user: data.user,
//         identifier: data.user.email,
//         channel: "password",
//       });
//       close();
//     } catch (reason) {
//       setError(`ارتباط با سرور برقرار نشد: ${reason.message}`);
//     } finally {
//       setBusy(false);
//     }
//   };

//   return (
//     <div className="modal-backdrop" onClick={close}>
//       <form className="login-modal" onClick={(e) => e.stopPropagation()} onSubmit={submit}>
//         <button type="button" className="modal-close" onClick={close}><MaterialIcon name="close" size={20} /></button>
//         <span className="login-mark"><MaterialIcon name="person" size={22} /></span>
//         <h2>{mode === "login" ? "ورود به هایپرتو" : "ثبت‌نام در هایپرتو"}</h2>
//         <p>{mode === "login" ? "با ایمیل و رمز عبور وارد شو." : "چند لحظه بیشتر نمی‌مونه."}</p>
//         <div className="login-tabs">
//           <button type="button" className={mode === "login" ? "active" : ""} onClick={() => setMode("login")}>ورود</button>
//           <button type="button" className={mode === "register" ? "active" : ""} onClick={() => setMode("register")}>ثبت‌نام</button>
//         </div>
//         {mode === "register" && (
//           <>
//             <input value={firstName} onChange={(e) => setFirstName(e.target.value)} placeholder="نام (اختیاری)" />
//             <input value={lastName} onChange={(e) => setLastName(e.target.value)} placeholder="نام خانوادگی (اختیاری)" style={{ marginTop: 8 }} />
//             <input
//               value={phone}
//               onChange={(e) => setPhone(e.target.value)}
//               placeholder="شماره موبایل (مثال: ۰۹۱۲۱۲۳۴۵۶۷)"
//               dir="ltr"
//               inputMode="tel"
//               style={{ marginTop: 8 }}
//             />
//           </>
//         )}
//         <input
//           value={email}
//           onChange={(e) => setEmail(e.target.value)}
//           type="email"
//           placeholder="you@example.com"
//           dir="ltr"
//           required
//           style={{ marginTop: mode === "register" ? 8 : 0 }}
//         />
//         <input
//           value={password}
//           onChange={(e) => setPassword(e.target.value)}
//           type="password"
//           placeholder="رمز عبور (حداقل ۶ کاراکتر)"
//           dir="ltr"
//           required
//           minLength={6}
//           style={{ marginTop: 8 }}
//         />
//         {error && <p className="login-error" role="alert">{error}</p>}
//         <button className="dark-cta login-submit" disabled={busy}>
//           {busy ? "در حال بررسی…" : mode === "login" ? "ورود" : "ثبت‌نام و ورود"}
//           <MaterialIcon name="arrow_back" size={16} />
//         </button>
//         <small>با ثبت‌نام، قوانین فروشگاه را می‌پذیری.</small>
//       </form>
//     </div>
//   );
// }

import React, { useState } from "react";
import MaterialIcon from "./MaterialIcon.jsx";

export default function LoginModal({ close, onAuthenticated }) {
  const [mode, setMode] = useState("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [phone, setPhone] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const apiBase = import.meta.env.VITE_API_BASE_URL || "http://localhost:8000/api/v1";

  const submit = async (event) => {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      if (mode === "register") {
        if (!/^09\d{9}$/.test(phone.trim())) {
          setError("شماره موبایل باید ۱۱ رقم و با ۰۹ شروع شود.");
          return;
        }
        const regRes = await fetch(`${apiBase}/auth/register/`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            email,
            password,
            first_name: firstName,
            last_name: lastName,
            phone_number: phone.trim(),
          }),
        });
        const regData = await regRes.json();
        if (!regRes.ok) {
          setError(regData.detail || Object.values(regData).flat().join(" ") || "ثبت‌نام ناموفق بود.");
          return;
        }
      }
      const res = await fetch(`${apiBase}/auth/login/`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.detail || "ورود ناموفق بود.");
        return;
      }
      onAuthenticated({
        access: data.access,
        refresh: data.refresh,
        identifier: data.user.email,
        channel: "password",
        // فیلدهای data.user را در top-level پخش می‌کنیم تا user.phone_number مستقیم در دسترس باشد
        ...data.user,
      });
      close();
    } catch (reason) {
      setError(`ارتباط با سرور برقرار نشد: ${reason.message}`);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="modal-backdrop" onClick={close}>
      <form className="login-modal" onClick={(e) => e.stopPropagation()} onSubmit={submit}>
        <button type="button" className="modal-close" onClick={close}><MaterialIcon name="close" size={20} /></button>
        <span className="login-mark"><MaterialIcon name="person" size={22} /></span>
        <h2>{mode === "login" ? "ورود به هایپرتو" : "ثبت‌نام در هایپرتو"}</h2>
        <p>{mode === "login" ? "با ایمیل و رمز عبور وارد شو." : "چند لحظه بیشتر نمی‌مونه."}</p>
        <div className="login-tabs">
          <button type="button" className={mode === "login" ? "active" : ""} onClick={() => setMode("login")}>ورود</button>
          <button type="button" className={mode === "register" ? "active" : ""} onClick={() => setMode("register")}>ثبت‌نام</button>
        </div>
        {mode === "register" && (
          <>
            <input value={firstName} onChange={(e) => setFirstName(e.target.value)} placeholder="نام (اختیاری)" />
            <input value={lastName} onChange={(e) => setLastName(e.target.value)} placeholder="نام خانوادگی (اختیاری)" style={{ marginTop: 8 }} />
            <input
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="شماره موبایل (مثال: ۰۹۱۲۱۲۳۴۵۶۷)"
              dir="ltr"
              inputMode="tel"
              required
              minLength={11}
              maxLength={11}
              pattern="09[0-9]{9}"
              title="شماره موبایل باید ۱۱ رقم و با ۰۹ شروع شود"
              style={{ marginTop: 8 }}
            />
          </>
        )}
        <input
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          type="email"
          placeholder="you@example.com"
          dir="ltr"
          required
          style={{ marginTop: mode === "register" ? 8 : 0 }}
        />
        <input
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          type="password"
          placeholder="رمز عبور (حداقل ۶ کاراکتر)"
          dir="ltr"
          required
          minLength={6}
          style={{ marginTop: 8 }}
        />
        {error && <p className="login-error" role="alert">{error}</p>}
        <button className="dark-cta login-submit" disabled={busy}>
          {busy ? "در حال بررسی…" : mode === "login" ? "ورود" : "ثبت‌نام و ورود"}
          <MaterialIcon name="arrow_back" size={16} />
        </button>
        <small>با ثبت‌نام، قوانین فروشگاه را می‌پذیری.</small>
      </form>
    </div>
  );
}