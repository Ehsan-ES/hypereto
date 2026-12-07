import React, { useState } from "react";
import MaterialIcon from "./MaterialIcon.jsx";

export default function LoginModal({ close, onAuthenticated }) {
  const [mode, setMode] = useState("phone");
  const [step, setStep] = useState(0);
  const [identifier, setIdentifier] = useState("");
  const [code, setCode] = useState("");
  const [mockCode, setMockCode] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [success, setSuccess] = useState(false);
  const apiBase = import.meta.env.VITE_API_BASE_URL || "http://localhost:8000/api/v1";

  const sendCode = async () => {
    setBusy(true); setError("");
    try {
      const response = await fetch(`${apiBase}/auth/otp/request/`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ channel: mode, identifier }) });
      const result = await response.json();
      if (!response.ok) { setError(result.detail || "ارسال کد انجام نشد."); return; }
      setMockCode(result.mock_code || ""); setStep(1);
    } catch (reason) { setError(`ارتباط با API برقرار نشد: ${reason.message}`); }
    finally { setBusy(false); }
  };
  const verifyCode = async () => {
    setBusy(true); setError("");
    try {
      const response = await fetch(`${apiBase}/auth/otp/verify/`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ channel: mode, identifier, code }) });
      const result = await response.json();
      if (!response.ok) { setError(result.detail || "تأیید کد انجام نشد."); return; }
      onAuthenticated({ access: result.access, refresh: result.refresh, identifier, channel: mode }); setSuccess(true);
    } catch (reason) { setError(`ارتباط با API برقرار نشد: ${reason.message}`); }
    finally { setBusy(false); }
  };

  return <div className="modal-backdrop" onClick={close}><div className="login-modal" onClick={(event) => event.stopPropagation()}><button className="modal-close" onClick={close}><MaterialIcon name="close" size={20} /></button><span className="login-mark">{success ? <MaterialIcon name="check" size={22} /> : <MaterialIcon name="person" size={22} />}</span><h2>{success ? "با موفقیت وارد شدی!" : step ? "کد تأیید رو وارد کن" : "به خانواده‌ی هایپرتو خوش اومدی!"}</h2><p>{success ? "حساب کاربری‌ات آماده‌ست." : step ? `کد آزمایشی: ${mockCode || "کد در سرویس ارسال شد"}` : "برای ادامه، با ایمیل یا شماره موبایلت وارد شو."}</p>{!step && !success && <div className="login-tabs"><button className={mode === "phone" ? "active" : ""} onClick={() => setMode("phone")}>شماره موبایل</button><button className={mode === "email" ? "active" : ""} onClick={() => setMode("email")}>ایمیل</button></div>}{!success && <input value={step ? code : identifier} onChange={(event) => step ? setCode(event.target.value) : setIdentifier(event.target.value)} type={mode === "email" && !step ? "email" : "text"} placeholder={step ? "کد ۶ رقمی" : mode === "phone" ? "۰۹۱۲۱۲۳۴۵۶۷" : "you@example.com"} dir="ltr" />}{error && <p className="login-error" role="alert">{error}</p>}{success ? <button className="dark-cta login-submit" onClick={close}>ادامه <MaterialIcon name="arrow_back" size={16} /></button> : <button className="dark-cta login-submit" disabled={busy} onClick={step ? verifyCode : sendCode}>{busy ? "در حال بررسی…" : step ? "تأیید و ورود" : "دریافت کد یکبارمصرف"} <MaterialIcon name="arrow_back" size={16} /></button>}<small>در حالت توسعه، کد هر درخواست تصادفی است و همین‌جا نمایش داده می‌شود.</small></div></div>;
}
