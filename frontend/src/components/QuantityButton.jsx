import React from "react";
import MaterialIcon from "./MaterialIcon.jsx";

export default function QuantityButton({ value, onChange }) {
  if (!value) {
    return <button className="add-button" onClick={() => onChange(1)} aria-label="افزودن به سبد خرید"><MaterialIcon name="add" size={17} /> افزودن</button>;
  }
  return (
    <div className="quantity">
      <button aria-label="افزایش تعداد" onClick={() => onChange(1)}><MaterialIcon name="add" size={15} /></button>
      <span>{value.toLocaleString("fa-IR")}</span>
      <button aria-label="کاهش تعداد" onClick={() => onChange(-1)}><span className="minus">−</span></button>
    </div>
  );
}
