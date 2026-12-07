import React from "react";
import { icons } from "./MaterialIcon.jsx";

const { ArrowLeft } = icons;

export default function SectionHeading({ title, subtitle, action, onAction }) {
  return (
    <div className="section-heading">
      <div><h2>{title}</h2>{subtitle && <p>{subtitle}</p>}</div>
      {action && <button className="text-link" onClick={onAction}>{action}<ArrowLeft size={15} /></button>}
    </div>
  );
}
