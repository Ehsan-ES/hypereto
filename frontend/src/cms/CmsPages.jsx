import React, { useEffect, useState } from "react";
import { API_BASE_URL } from "../cmsApi.js";
import MaterialIcon from "../components/MaterialIcon.jsx";
import "./operations.css";
import DatePicker from "react-multi-date-picker";
import persian from "react-date-object/calendars/persian";
import persian_fa from "react-date-object/locales/persian_fa";

const Icon = ({ name }) => <MaterialIcon name={name} className="cms-icon" />;
const schemas = {
  products: {
  api: "products",
  title: "محصولات",
  fields: [
    ["name", "نام محصول", "text", true],
    ["sku", "کد محصول (SKU)", "text", true, "مثال: MILK-001 — کد یکتا برای انبارداری"],
    ["brand", "برند", "text", false, "مثال: پاک، میهن"],
    ["category", "دسته‌بندی", "category", true],
    ["price", "قیمت اصلی (قبل از تخفیف)", "number", true, "مثال: 50000"],
    ["discount_mode", "نوع تخفیف", "select_discount"],
    ["discount_percent", "درصد تخفیف", "number", false, "قیمت نهایی خودکار محاسبه می‌شود"],
    ["sale_price", "قیمت فروش (بعد از تخفیف)", "number", false, "قیمت نهایی که مشتری می‌پردازد"],
    ["discount_starts_at", "شروع تخفیف (اختیاری)", "jalali_datetime"],
    ["discount_ends_at", "پایان تخفیف (اختیاری)", "jalali_datetime"],
    ["stock_quantity", "موجودی انبار", "number", false, "تعداد موجودی — اگر خالی، صفر"],
    ["reorder_point", "نقطه سفارش (اختیاری)", "number", false, "هشدار کمبود — وقتی موجودی قابل فروش به این مقدار برسد، در لیست زیر نقطه سفارش نمایش داده می‌شود"],
    ["cost_price", "قیمت خرید (اختیاری)", "number", false, "بهای تمام‌شده — برای محاسبه سود"],
    ["unit", "مقدار / وزن / حجم هر بسته", "text", false, "مثال: ۵۰۰ گرم، ۱ کیلوگرم، ۹۰۰ میلی‌لیتر، هر عدد"],
    ["icon_name", "آیکون Material (اختیاری)", "text", false, "مثال: water_drop، coffee"],
    ["image_url", "تصویر محصول", "image"],
    ["images", "گالری عکس‌های اضافی", "product_images"],
    ["description", "توضیحات", "textarea"],
    ["specifications", "مشخصات (هر ردیف: عنوان: مقدار)", "specifications"],
    ["is_active", "نمایش در سایت", "check"],
    ["is_available", "موجود برای خرید", "check"],
    ["is_featured", "محصول ویژه", "check"],
  ]
},
  categories: { api: "categories", title: "دسته‌بندی‌ها", fields: [["name", "نام دسته", "text", true], ["slug", "نامک", "text"], ["parent", "دستهٔ مادر", "category"], ["icon_name", "آیکون Material", "text"], ["image_url", "تصویر", "image"], ["sort_order", "ترتیب", "number"], ["is_active", "نمایش در سایت", "check"]] },
  articles: { api: "articles", title: "مقاله‌ها و وبلاگ", fields: [["title", "عنوان مقاله", "text", true], ["slug", "نامک", "text"], ["category", "دسته‌بندی", "text"], ["excerpt", "خلاصه", "textarea"], ["cover_image_url", "تصویر روی جلد", "image"], ["body", "متن مقاله", "longtext", true], ["is_published", "انتشار مقاله در سایت", "check"]] },
};

export const ProductsPage = (props) => <Resource kind="products" {...props} />;
export const CategoriesPage = (props) => (
  <Resource kind="categories" {...props} categories={props.categories || props.items} />
);
export const ArticlesPage = (props) => <Resource kind="articles" {...props} />;

function Resource({ kind, items, categories, token, onSave, onDelete, onRefresh }) {
  const safeCategories = Array.isArray(categories) ? categories : [];
  const schema = schemas[kind];
  const [query, setQuery] = useState("");
  const [record, setRecord] = useState(null);
  const [error, setError] = useState("");
  const [selected, setSelected] = useState(() => new Set());
  const [bulkBusy, setBulkBusy] = useState(false);
  const supportsBulk = kind === "products" || kind === "categories";

  const sortedItems = kind === "categories"
    ? [...items].sort((a, b) => {
        const oa = Number(a.sort_order ?? 0);
        const ob = Number(b.sort_order ?? 0);
        if (oa !== ob) return oa - ob;
        return String(a.name || "").localeCompare(String(b.name || ""), "fa");
      })
    : items;

  const filtered = sortedItems.filter((item) =>
    `${item.name || item.title} ${item.sku || ""}`.toLowerCase().includes(query.toLowerCase())
  );

  const toggleSelect = (id) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const allVisibleSelected = filtered.length > 0 && filtered.every((item) => selected.has(item.id));

  const toggleSelectAll = () => {
    if (allVisibleSelected) {
      setSelected(new Set());
    } else {
      setSelected(new Set(filtered.map((item) => item.id)));
    }
  };

  const bulkDeactivate = async () => {
    if (!selected.size) return;
    if (!window.confirm(`غیرفعال‌سازی ${selected.size.toLocaleString("fa-IR")} مورد؟`)) return;
    setBulkBusy(true);
    setError("");
    try {
      await cmsRequest(token, `${schema.api}/bulk-deactivate/`, {
        method: "POST",
        body: JSON.stringify({ ids: [...selected] }),
      });
      setSelected(new Set());
      if (onRefresh) await onRefresh();
      else window.location.reload();
    } catch (reason) {
      setError(reason.message);
    } finally {
      setBulkBusy(false);
    }
  };

  const create = () => {
    const values = Object.fromEntries(
      schema.fields.map(([key, , type]) => [
        key,
        type === "check" ? ["is_active", "is_available"].includes(key) : "",
      ])
    );
    if (kind === "products") {
      values.category = safeCategories[0]?.id || "";
      values.discount_mode = "none";
      values.images = [];
    }
    if (kind === "categories") {
      const maxOrder = items.reduce((m, i) => Math.max(m, Number(i.sort_order || 0)), 0);
      values.sort_order = maxOrder + 1;
    }
    setRecord({ id: null, ...values });
  };

  const submit = async (form, id) => {
    const payload = { ...form };
    if (kind === "products") {
      payload.category = Number(form.category);
      payload.cost_price = Number(form.cost_price || 0);

      const basePrice = Number(form.price || 0);
      if (form.discount_mode === "percent" && Number(form.discount_percent) > 0) {
        payload.compare_at_price = basePrice;
        payload.price = Math.round(basePrice * (100 - Number(form.discount_percent)) / 100);
      } else if (form.discount_mode === "manual" && Number(form.sale_price) > 0 && Number(form.sale_price) < basePrice) {
        payload.compare_at_price = basePrice;
        payload.price = Number(form.sale_price);
      } else {
        payload.compare_at_price = null;
        payload.price = basePrice;
      }

      if (payload.stock_quantity === "" || payload.stock_quantity === null || payload.stock_quantity === undefined) {
        delete payload.stock_quantity;
      } else {
        payload.stock_quantity = Number(payload.stock_quantity);
      }

          // نقطه سفارش — اگر خالی بود، نفرست
      if (payload.reorder_point === "" || payload.reorder_point === null || payload.reorder_point === undefined) {
        delete payload.reorder_point;
      } else {
        payload.reorder_point = Number(payload.reorder_point);
      }

      // گالری عکس‌ها — اعتبارسنجی URL خالی + نرمال‌سازی
      const rawImages = Array.isArray(form.images) ? form.images : [];
      const hasEmptyUrl = rawImages.some(
        (img) => !img || !img.image_url || !String(img.image_url).trim()
      );
      if (hasEmptyUrl) {
        throw new Error("یکی از عکس‌های گالری URL ندارد. آن را پر کن یا حذفش کن.");
      }
      payload.images = rawImages.map((img, idx) => ({
        image_url: String(img.image_url).trim(),
        alt: String(img.alt || "").trim(),
        sort_order: idx,
      }));

      delete payload.discount_mode;
      delete payload.discount_percent;
      delete payload.sale_price;

      try {
        payload.specifications = Object.fromEntries(
          String(form.specifications || "")
            .split("\n")
            .map((line) => line.split(":"))
            .filter((parts) => parts.length > 1 && parts[0].trim())
            .map(([key, ...value]) => [key.trim(), value.join(":").trim()])
        );
      } catch {
        payload.specifications = {};
      }

      if (form.discount_mode === "none" || !form.discount_mode) {
        payload.discount_starts_at = null;
        payload.discount_ends_at = null;
      }
    }
    if (kind === "categories") {
      payload.parent = form.parent ? Number(form.parent) : null;
      payload.sort_order = Number(form.sort_order || 0);
    }
    if (kind === "articles") {
      payload.published_at = form.is_published ? new Date().toISOString() : null;
    }
    try {
      await onSave(schema.api, payload, id);
      setRecord(null);
      setError("");
    } catch (reason) {
      setError(reason.message);
    }
  };

  return (
    <div className="cms-content">
      <header className="cms-page-heading">
        <div>
          <h2>{schema.title}</h2>
          <p>{items.length} مورد ثبت شده؛ وضعیت انتشار و فعال‌بودن را هم کنترل کن.</p>
        </div>

        <div className="cms-page-actions">
          <input
            className="cms-search-input"
            placeholder="جستجو…"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
          {kind === "products" && <ImportProductsButton token={token} onRefresh={onRefresh} />}
          {(kind === "products" || kind === "categories") && (
            <ExportExcelButton
              token={token}
              path={`${schema.api}/export/`}
              filename={`${schema.api}.xlsx`}
            />
          )}
          {supportsBulk && selected.size > 0 && (
            <button
              type="button"
              className="cms-outline danger"
              onClick={bulkDeactivate}
              disabled={bulkBusy}
            >
              <Icon name="visibility_off" /> {bulkBusy ? "در حال اعمال…" : `غیرفعال‌سازی ${selected.size.toLocaleString("fa-IR")} مورد`}
            </button>
          )}
          <button className="cms-primary" onClick={create}>
            <Icon name="add" />افزودن
          </button>
        </div>
        
      </header>
      {error && <p className="cms-inline-error">{error}</p>}
      <div className="cms-table-wrap">
        <table className="cms-table">
         
          <thead>
            <tr>
              {supportsBulk && (
                <th style={{ width: "36px" }}>
                  <input
                    type="checkbox"
                    checked={allVisibleSelected}
                    onChange={toggleSelectAll}
                    title="انتخاب همه"
                  />
                </th>
              )}
              {kind === "products" ? (
                <><th>نام</th><th>شناسه</th><th>دسته</th><th>قیمت</th><th>وضعیت</th></>
              ) : kind === "categories" ? (
                <><th>عنوان</th><th>دسته مادر</th><th>ترتیب</th><th>انتشار</th></>
              ) : (
                <><th>عنوان</th><th>دسته</th><th>انتشار</th></>
              )}
              <th>عملیات</th>
            </tr>
          </thead>

          <tbody>
            {filtered.map((item) => (
              <tr key={item.id} className={selected.has(item.id) ? "cms-row-selected" : ""}>
                {supportsBulk && (
                  <td>
                    <input
                      type="checkbox"
                      checked={selected.has(item.id)}
                      onChange={() => toggleSelect(item.id)}
                    />
                  </td>
                )}
                {kind === "products" ? (
                  <>
                    <td>{item.name}</td>
                    <td>{item.sku}</td>
                    <td>{item.category_name}</td>
                    <td>{Number(item.price).toLocaleString("fa-IR")} تومان</td>
                    <td>{!item.is_active ? "پنهان" : item.is_available === false ? "ناموجود" : "موجود"}</td>
                  </>
                ) : kind === "categories" ? (
                  <>
                    <td>{item.name}</td>
                    <td>
                      {item.parent
                        ? (safeCategories.find((c) => c.id === item.parent)?.name || `#${item.parent}`)
                        : "—"}
                    </td>
                    <td>{Number(item.sort_order ?? 0).toLocaleString("fa-IR")}</td>
                    <td>{item.is_active ? "فعال" : "غیرفعال"}</td>
                  </>
                ) : (
                  <>
                    <td>{item.title}</td>
                    <td>{item.category || "—"}</td>
                    <td>{item.is_published ? "منتشرشده" : "پیش‌نویس"}</td>
                  </>
                )}
                <td>
                  <button onClick={() => setRecord(item)} title="ویرایش">
                    <Icon name="edit" />
                  </button>
                  <button onClick={() => onDelete(schema.api, item.id)} title="حذف">
                    <Icon name="delete" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {record && (
        <EditModal
          record={record}
          schema={schema}
          categories={safeCategories}
          token={token}
          onClose={() => setRecord(null)}
          onSave={submit}
        />
      )}
    </div>
  );
}

function EditModal({ record, schema, categories, token, onClose, onSave }) {
  const [values, setValues] = useState(() => {
    const initial = {};
    schema.fields.forEach(([key, , type]) => { initial[key] = record[key] ?? (type === "check" ? key === "is_active" : ""); });
    if (schema.api === "products") {
      initial.category = record.category || categories[0]?.id || "";
      const hasDiscount = record.id && Number(record.compare_at_price) > Number(record.price);
      initial.price = hasDiscount ? record.compare_at_price : (record.price ?? "");
      initial.discount_mode = hasDiscount ? "percent" : "none";
      initial.discount_percent = hasDiscount
        ? Math.round((Number(record.compare_at_price) - Number(record.price)) * 100 / Number(record.compare_at_price))
        : "";
      initial.sale_price = hasDiscount ? record.price : "";
      initial.specifications = Object.entries(record.specifications || {}).map(([key, value]) => `${key}: ${value}`).join("\n");
      initial.discount_starts_at = record.discount_starts_at || "";
      initial.discount_ends_at = record.discount_ends_at || "";
      initial.stock_quantity = record.stock_quantity ?? "";
      initial.images = Array.isArray(record.images)
        ? record.images.map((img) => ({
            image_url: img.image_url || "",
            alt: img.alt || "",
          }))
        : [];
      
    }
    return initial;
  });
  const [error, setError] = useState("");
  const set = (key, value) => setValues((old) => ({ ...old, [key]: value }));
  const submit = async (event) => { event.preventDefault(); setError(""); try { await onSave(values, record.id); } catch (reason) { setError(reason.message); } };
  return <div className="cms-modal-shade" onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}><form className="cms-modal" onSubmit={submit}><header><h2>{record.id ? "ویرایش" : "افزودن"} {schema.title}</h2><button type="button" onClick={onClose}><Icon name="close" /></button></header><section className="cms-modal-fields">
  {schema.fields
    .filter(([key, , type]) => {
      if (type === "select_discount") return true;
      if (key === "discount_percent") return values.discount_mode === "percent";
      if (key === "sale_price") return values.discount_mode === "manual";
      if (key === "discount_starts_at" || key === "discount_ends_at") {
        return values.discount_mode && values.discount_mode !== "none";
      }
      return true;
    })
    .map(([key, label, type, required, placeholder]) => (
      <EditorField
        key={key}
        fieldKey={key}
        label={label}
        type={type}
        required={required}
        placeholder={placeholder}
        value={values[key]}
        categories={categories}
        token={token}
        record={record}
        onChange={(value) => set(key, value)}
      />
    ))}

  {schema.api === "products" && values.discount_mode === "percent"
    && Number(values.price) > 0 && Number(values.discount_percent) > 0 && (
    <div className="cms-price-preview">
      قیمت نهایی:{" "}
      <strong>
        {Math.round(Number(values.price) * (100 - Number(values.discount_percent)) / 100).toLocaleString("fa-IR")} تومان
      </strong>
    </div>
  )}

  {schema.api === "products" && values.discount_mode === "manual"
    && Number(values.price) > 0 && Number(values.sale_price) > 0
    && Number(values.sale_price) < Number(values.price) && (
    <div className="cms-price-preview">
      درصد تخفیف:{" "}
      <strong>
        {Math.round((1 - Number(values.sale_price) / Number(values.price)) * 100)}٪
      </strong>
    </div>
  )}
</section>{error && <p className="cms-inline-error">{error}</p>}<footer><button type="button" onClick={onClose}>انصراف</button><button className="cms-primary">ذخیرهٔ تغییرات</button></footer></form></div>;
}

function toDateTimeLocal(value) {
  if (!value) return "";
  const date = new Date(value);
  return new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
}

function EditorField({ fieldKey, label, type, required, placeholder, value, categories, token, record, onChange }) {
  if (type === "check") {
    return (
      <label className="cms-check">
        <input type="checkbox" checked={Boolean(value)} onChange={(event) => onChange(event.target.checked)} />
        {label}
      </label>
    );
  }
  if (type === "select_discount") {
    return (
      <label className="cms-field">
        <span>{label}</span>
        <select value={value || "none"} onChange={(event) => onChange(event.target.value)}>
          <option value="none">بدون تخفیف</option>
          <option value="percent">درصد تخفیف</option>
          <option value="manual">قیمت دستی</option>
        </select>
      </label>
    );
  }
  if (type === "textarea" || type === "longtext" || type === "specifications") {
    return (
      <label className="cms-field wide">
        <span>{label}</span>
        <textarea
          rows={type === "longtext" ? 9 : type === "specifications" ? 6 : 4}
          required={required}
          value={value || ""}
          placeholder={type === "specifications" ? "مثال:\nترکیبات: شیر تازه\nماندگاری: ۵ روز" : placeholder || ""}
          onChange={(event) => onChange(event.target.value)}
        />
      </label>
    );
  }
  if (type === "image") {
    return <ImageField label={label} value={value} token={token} onChange={onChange} />;
  }

  if (type === "product_images") {
    return <ProductImagesField label={label} value={value} token={token} onChange={onChange} />;
  }

  if (type === "category") {
    const categoryOptions = (Array.isArray(categories) ? categories : [])
      .filter((c) => !record?.id || c.id !== record.id);
    return (
      <label className="cms-field">
        <span>{label}</span>
        <select value={value || ""} onChange={(event) => onChange(event.target.value)}>
          <option value="">بدون دسته</option>
          {categoryOptions.map((category) => (
            <option value={category.id} key={category.id}>{category.name}</option>
          ))}
        </select>
      </label>
    );
  }
  if (type === "jalali_datetime") {
  const dateValue = value ? new Date(value) : null;
  return (
    <label className="cms-field">
      <span>{label}</span>
      <DatePicker
        value={dateValue}
        onChange={(date) => {
          if (!date) return onChange("");
          try {
            const jsDate = date?.toDate ? date.toDate() : date;
            if (jsDate instanceof Date && !Number.isNaN(jsDate.getTime())) {
              onChange(jsDate.toISOString());
            } else {
              onChange("");
            }
          } catch {
            onChange("");
          }
        }}
        calendar={persian}
        locale={persian_fa}
        format="YYYY/MM/DD"
        calendarPosition="bottom-right"
        containerClassName="cms-datepicker"
        editable={false}
        portal
      />
    </label>
  );
}
  return (
    <label className="cms-field">
      <span>{label}</span>
      <input
        type={type === "number" ? "number" : "text"}
        required={required}
        value={value ?? ""}
        placeholder={placeholder || ""}
        onChange={(event) => onChange(event.target.value)}
      />
    </label>
  );
}

function ImageField({ label, value, token, onChange }) {
  const [error, setError] = useState("");
  const upload = async (event) => {
    const file = event.target.files?.[0]; event.target.value = ""; if (!file) return;
    const form = new FormData(); form.append("file", file);
    try { const response = await fetch(`${API_BASE_URL}/cms/media/`, { method: "POST", headers: { Authorization: `Bearer ${token}` }, body: form }); const result = await response.json(); if (!response.ok) throw new Error(result.detail || "آپلود ناموفق بود."); onChange(result.url); }
    catch (reason) { setError(reason.message); }
  };
  return <label className="cms-field"><span>{label}</span><input value={value || ""} onChange={(event) => onChange(event.target.value)} placeholder="URL تصویر" /><input type="file" accept="image/*" onChange={upload} />{error && <small>{error}</small>}{value && <img className="cms-image-preview" src={value} alt="پیش‌نمایش" />}</label>;
}

function ActionButtons({ edit, remove }) { return <span><button onClick={edit} title="ویرایش"><Icon name="edit" /></button><button onClick={() => window.confirm("حذف شود؟") && remove()} title="حذف"><Icon name="delete" /></button></span>; }

export function OrdersPage({ items, token, onRefresh }) {
  const [statuses, setStatuses] = useState({});
  const [error, setError] = useState("");
  const labels = {
    pending: "در انتظار",
    paid: "پرداخت‌شده",
    processing: "در حال آماده‌سازی",
    shipped: "ارسال‌شده",
    delivered: "تحویل‌شده",
    cancelled: "لغوشده",
    refunded: "مرجوع‌شده",
  };
  const changeStatus = async (item) => {
    setError("");
    try {
      await cmsRequest(token, `orders/${item.id}/status/`, {
        method: "PATCH",
        body: JSON.stringify({ status: statuses[item.id] || item.status }),
      });
      await onRefresh();
    } catch (reason) {
      setError(reason.message);
    }
  };
  return (
    <div className="cms-content">
      <header className="cms-page-heading">
        <div>
          <h2>سفارش‌ها</h2>
          <p>با تغییر وضعیت، موجودی رزروشده آزاد یا هنگام ارسال از انبار کسر می‌شود.</p>
        </div>
        <div className="cms-page-actions">
          <ExportExcelButton token={token} path="orders/export/" filename="orders.xlsx" />
        </div>
      </header>
      {error && <p className="cms-inline-error">{error}</p>}
      {items.length ? (
        <div className="cms-table-wrap">
          <table className="cms-table">
            <thead>
              <tr>
                <th>شماره</th>
                <th>مشتری</th>
                <th>وضعیت فعلی</th>
                <th>مبلغ</th>
                <th>تاریخ</th>
                <th>به‌روزرسانی</th>
                <th>عملیات</th>
              </tr>
            </thead>
            <tbody>
              {items.map((item) => (
                <tr key={item.id}>
                <td>
                  #{item.id}
                  {item.invoice_number && (
                    <small
                      style={{
                        display: "block",
                        color: "#888",
                        fontSize: "11px",
                        direction: "ltr",
                        textAlign: "right",
                      }}
                    >
                      فاکتور #{item.invoice_number}
                    </small>
                  )}
                </td>
                  <td>{item.customer || "—"}</td>
                  <td>{labels[item.status] || item.status}</td>
                  <td>{Number(item.total).toLocaleString("fa-IR")} تومان</td>
                  <td>{new Date(item.created_at).toLocaleDateString("fa-IR")}</td>
                  <td>
                    <div className="cms-order-status">
                      <select
                        value={statuses[item.id] || item.status}
                        onChange={(event) =>
                          setStatuses({ ...statuses, [item.id]: event.target.value })
                        }
                      >
                        {Object.entries(labels).map(([key, label]) => (
                          <option value={key} key={key}>{label}</option>
                        ))}
                      </select>
                      <button className="cms-outline" onClick={() => changeStatus(item)}>ثبت</button>
                    </div>
                  </td>
                  <td>
                    <OrderDocumentsButtons item={item} token={token} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <p className="cms-empty">هنوز سفارشی در دیتابیس ثبت نشده است.</p>
      )}
    </div>
  );
}

function OrderDocumentsButtons({ item, token }) {
  const base = `${API_BASE_URL}/orders/${item.id}`;

  const fetchHtml = async (url) => {
    const response = await fetch(url, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!response.ok) {
      const body = await response.json().catch(() => ({}));
      throw new Error(body.detail || "دریافت فایل ناموفق بود.");
    }
    return response.blob();
  };

  const openBlob = async (url) => {
    try {
      const blob = await fetchHtml(url);
      const objUrl = URL.createObjectURL(blob);
      window.open(objUrl, "_blank", "noopener");
      setTimeout(() => URL.revokeObjectURL(objUrl), 60000);
    } catch (reason) {
      window.alert(reason.message);
    }
  };

  const download = async (url, filename) => {
    try {
      const blob = await fetchHtml(url);
      const objUrl = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = objUrl;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(objUrl);
    } catch (reason) {
      window.alert(reason.message);
    }
  };

  return (
    <div className="cms-order-docs">
      <button
        type="button"
        onClick={() => openBlob(`${base}/thermal-invoice/`)}
        title="نمایش فاکتور"
      >
        <Icon name="visibility" />
      </button>
      <button
        type="button"
        onClick={() => openBlob(`${base}/thermal-invoice/?autoprint=1`)}
        title="چاپ فاکتور حرارتی"
      >
        <Icon name="receipt_long" />
      </button>
      <button
        type="button"
        onClick={() => openBlob(`${base}/shipping-label/?autoprint=1`)}
        title="چاپ برچسب ارسال"
      >
        <Icon name="local_shipping" />
      </button>
      <button
        type="button"
        onClick={() => download(`${base}/thermal-invoice/`, `invoice-${item.id}.html`)}
        title="دانلود فاکتور"
      >
        <Icon name="download" />
      </button>
      <button
        type="button"
        onClick={() => download(`${base}/shipping-label/`, `label-${item.id}.html`)}
        title="دانلود برچسب ارسال"
      >
        <Icon name="download" />
      </button>
    </div>
  );
}

const money = (value) => `${Number(value || 0).toLocaleString("fa-IR")} تومان`;
async function cmsRequest(token, path, options = {}) {
  const headers = { Authorization: `Bearer ${token}`, ...(options.headers || {}) };
  if (options.body) headers["Content-Type"] = "application/json";
  const response = await fetch(`${API_BASE_URL}/${path}`, { ...options, headers });
  let result = {};
  try { result = await response.json(); } catch { result = {}; }
  if (!response.ok) throw new Error(result.detail || Object.values(result).flat().join(" ") || "درخواست ناموفق بود.");
  return result;
}

export function InventoryPage({ products, movements, token, onRefresh }) {
  const [values, setValues] = useState({
    product: "", quantity_delta: "", kind: "adjustment",
    location_code: "main", reference: "", note: "",
  });
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [saving, setSaving] = useState(false);

  // Server-side paginated stock levels
  const [levels, setLevels] = useState([]);
  const [count, setCount] = useState(0);
  const [page, setPageState] = useState(() => Number(sessionStorage.getItem("hypereto_inv_page") || 1));
  const [loadingLevels, setLoadingLevels] = useState(false);
  const [summary, setSummary] = useState({
    total_value: 0, low_stock_count: 0, total_levels: 0, page_size: 24,
  });
  const [editingRp, setEditingRp] = useState({});
  const [rpSaving, setRpSaving] = useState({});
  const [lowStockOpen, setLowStockOpen] = useState(false);

  const setPage = (next) => {
    sessionStorage.setItem("hypereto_inv_page", String(next));
    setPageState(next);
  };

  const totalPages = count > 0 && summary.page_size
    ? Math.max(1, Math.ceil(count / summary.page_size))
    : 1;

  const fetchLevels = async (nextPage) => {
    setLoadingLevels(true);
    try {
      const body = await cmsRequest(token, `stock-levels/?page=${nextPage}`);
      setLevels(body.results || []);
      setCount(body.count || 0);
    } catch (reason) {
      if (/Invalid page/i.test(reason.message || "") && nextPage > 1) {
        setPage(1);
        return;
      }
      setError(reason.message);
      setLevels([]);
      setCount(0);
    } finally {
      setLoadingLevels(false);
    }
  };

  const fetchSummary = async () => {
    try {
      const body = await cmsRequest(token, "stock-levels/summary/");
      setSummary(body);
    } catch {
      // silent — summary optional
    }
  };

  useEffect(() => {
    if (!token) return;
    fetchLevels(page);
  }, [page, token]);

  useEffect(() => {
    if (!token) return;
    fetchSummary();
  }, [token]);

  const productsById = Object.fromEntries(products.map((product) => [product.id, product]));
  const update = (key, value) => setValues((old) => ({ ...old, [key]: value }));

  const submit = async (event) => {
    event.preventDefault();
    setError("");
    setSuccess("");
    setSaving(true);
    try {
      await cmsRequest(token, "stock-levels/adjust/", {
        method: "POST",
        body: JSON.stringify({
          ...values,
          product: Number(values.product),
          quantity_delta: Number(values.quantity_delta),
        }),
      });
      setSuccess("موجودی و گردش انبار با موفقیت ثبت شد.");
      setValues((old) => ({ ...old, quantity_delta: "", reference: "", note: "" }));
      await fetchLevels(page);
      await fetchSummary();
      if (onRefresh) await onRefresh();
    } catch (reason) {
      setError(reason.message);
    } finally {
      setSaving(false);
    }
  };

  const saveReorderPoint = async (level) => {
    const raw = editingRp[level.id];
    if (raw === undefined) return;
    const value = Number(raw);
    if (Number.isNaN(value) || value < 0) {
      setError("نقطه سفارش معتبر نیست.");
      return;
    }
    setRpSaving((s) => ({ ...s, [level.id]: true }));
    try {
      await cmsRequest(token, `stock-levels/${level.id}/`, {
        method: "PATCH",
        body: JSON.stringify({ reorder_point: value }),
      });
      setLevels((arr) => arr.map((l) => (l.id === level.id ? { ...l, reorder_point: value } : l)));
      setEditingRp((s) => {
        const next = { ...s };
        delete next[level.id];
        return next;
      });
      await fetchSummary();
    } catch (reason) {
      setError(reason.message);
    } finally {
      setRpSaving((s) => ({ ...s, [level.id]: false }));
    }
  };

  return (
    <div className="cms-content">
      <header className="cms-page-heading">
        <div>
          <h2>انبارداری و گردش کالا</h2>
          <p>اصلاح موجودی به‌صورت تراکنشی انجام می‌شود و در دفتر گردش ثبت خواهد شد.</p>
        </div>
      </header>
      <div className="cms-stats">
        <div><small>ارزش تقریبی موجودی</small><b>{money(summary.total_value)}</b></div>
        <button
          type="button"
          className="cms-stat-button"
          onClick={() => setLowStockOpen(true)}
          title="مشاهدهٔ اقلام زیر نقطه سفارش"
        >
          <small>اقلام زیر نقطهٔ سفارش</small>
          <b>{Number(summary.low_stock_count || 0).toLocaleString("fa-IR")}</b>
        </button>
        <div><small>تعداد محل/ردیف انبار</small><b>{Number(summary.total_levels || 0).toLocaleString("fa-IR")}</b></div>
      </div>
      <form className="cms-box cms-operations-form" onSubmit={submit}>
        <header>
          <div>
            <h2>ثبت ورود، خروج یا اصلاح</h2>
            <p>مقدار مثبت برای افزایش و مقدار منفی برای کاهش موجودی است.</p>
          </div>
        </header>
        <div className="cms-home-fields">
          <label className="cms-field">
            <span>محصول</span>
            <select required value={values.product} onChange={(event) => update("product", event.target.value)}>
              <option value="">انتخاب محصول</option>
              {products.map((item) => (
                <option key={item.id} value={item.id}>{item.name} — {item.sku}</option>
              ))}
            </select>
          </label>
          <label className="cms-field">
            <span>مقدار تغییر (+ / -)</span>
            <input required type="number" step="1" value={values.quantity_delta} onChange={(event) => update("quantity_delta", event.target.value)} />
          </label>
          <label className="cms-field">
            <span>نوع گردش</span>
            <select value={values.kind} onChange={(event) => update("kind", event.target.value)}>
              <option value="adjustment">اصلاح موجودی</option>
              <option value="receipt">رسید کالا</option>
              <option value="return">مرجوعی</option>
              <option value="sale">فروش</option>
              <option value="transfer">انتقال</option>
            </select>
          </label>
          <label className="cms-field">
            <span>کد انبار / محل</span>
            <input value={values.location_code} onChange={(event) => update("location_code", event.target.value)} />
          </label>
          <label className="cms-field">
            <span>شماره مرجع</span>
            <input value={values.reference} onChange={(event) => update("reference", event.target.value)} />
          </label>
          <label className="cms-field">
            <span>یادداشت</span>
            <input value={values.note} onChange={(event) => update("note", event.target.value)} />
          </label>
        </div>
        {error && <p className="cms-inline-error">{error}</p>}
        {success && <p className="cms-inline-success">{success}</p>}
        <button className="cms-primary" disabled={saving || !products.length}>
          {saving ? "در حال ثبت…" : "ثبت گردش انبار"}
        </button>
      </form>
      <section className="cms-box">
        <header>
          <div>
            <h2>موجودی فعلی</h2>
            <p>
              ارزش تقریبی بر اساس بهای تمام‌شدهٔ ثبت‌شده برای کالا محاسبه می‌شود.
              {count > 0 && ` (${count.toLocaleString("fa-IR")} ردیف)`}
            </p>
          </div>
        </header>
        {loadingLevels && <p className="cms-empty">در حال بارگذاری…</p>}
        {!loadingLevels && levels.length === 0 && <p className="cms-empty">هنوز ردیف انباری ثبت نشده است.</p>}
        {!loadingLevels && levels.length > 0 && (
          <>
            <div className="cms-table-wrap">
              <table className="cms-table">
                <thead>
                  <tr>
                    <th>محصول</th>
                    <th>انبار</th>
                    <th>موجودی</th>
                    <th>رزرو</th>
                    <th>قابل فروش</th>
                    <th>نقطه سفارش</th>
                    <th>ارزش موجودی</th>
                  </tr>
                </thead>
                <tbody>
                  {levels.map((level) => {
                    const available = Number(level.on_hand) - Number(level.reserved);
                    const product = productsById[level.product] || {};
                    const isEditing = editingRp[level.id] !== undefined;
                    const rpValue = isEditing ? editingRp[level.id] : level.reorder_point;
                    const isSaving = rpSaving[level.id];
                    return (
                      <tr key={level.id}>
                        <td>{level.product_name || product.name}</td>
                        <td>{level.location_code}</td>
                        <td>{Number(level.on_hand).toLocaleString("fa-IR")}</td>
                        <td>{Number(level.reserved).toLocaleString("fa-IR")}</td>
                        <td className={available <= Number(level.reorder_point) ? "cms-stock-low" : ""}>
                          {available.toLocaleString("fa-IR")}
                        </td>
                        <td>
                          <div className="cms-rp-edit">
                            <input
                              type="number"
                              min="0"
                              value={rpValue}
                              onChange={(e) => setEditingRp((s) => ({ ...s, [level.id]: e.target.value }))}
                              onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); saveReorderPoint(level); } }}
                            />
                            {isEditing && (
                              <button
                                type="button"
                                className="cms-outline"
                                onClick={() => saveReorderPoint(level)}
                                disabled={isSaving}
                              >
                                {isSaving ? "…" : "ذخیره"}
                              </button>
                            )}
                          </div>
                        </td>
                        <td>{money(Number(level.on_hand) * Number(product.cost_price || 0))}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            {totalPages > 1 && (
              <div className="cms-pagination">
                <button
                  type="button"
                  className="cms-outline"
                  disabled={page <= 1 || loadingLevels}
                  onClick={() => setPage(Math.max(1, page - 1))}
                >
                  قبلی
                </button>
                <span>صفحه {page.toLocaleString("fa-IR")} از {totalPages.toLocaleString("fa-IR")}</span>
                <button
                  type="button"
                  className="cms-outline"
                  disabled={page >= totalPages || loadingLevels}
                  onClick={() => setPage(Math.min(totalPages, page + 1))}
                >
                  بعدی
                </button>
              </div>
            )}
          </>
        )}
      </section>
      <section className="cms-box">
        <header>
          <div>
            <h2>دفتر گردش انبار</h2>
            <p>تاریخچهٔ تغییرات ثبت‌شده برای پیگیری و تطبیق موجودی.</p>
          </div>
        </header>
        <div className="cms-table-wrap">
          <table className="cms-table">
            <thead>
              <tr>
                <th>تاریخ</th>
                <th>محصول</th>
                <th>نوع</th>
                <th>تغییر</th>
                <th>مرجع</th>
                <th>یادداشت</th>
              </tr>
            </thead>
            <tbody>
              {movements.slice(0, 100).map((item) => (
                <tr key={item.id}>
                  <td>{new Date(item.created_at).toLocaleString("fa-IR")}</td>
                  <td>{item.product_name}</td>
                  <td>{item.kind}</td>
                  <td className={Number(item.quantity_delta) < 0 ? "cms-stock-low" : ""}>
                    {Number(item.quantity_delta) > 0 ? "+" : ""}
                    {Number(item.quantity_delta).toLocaleString("fa-IR")}
                  </td>
                  <td>{item.reference || "—"}</td>
                  <td>{item.note || "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {!movements.length && <p className="cms-empty">گردشی ثبت نشده است.</p>}
        </div>
      </section>
      {lowStockOpen && (
        <LowStockModal token={token} onClose={() => setLowStockOpen(false)} />
      )}
    </div>
  );
}
export function AccountingPage({ accounts, journals, report, token, onRefresh }) {
  const today = new Date().toISOString().slice(0, 10);
  const [startDate, setStartDate] = useState(`${today.slice(0, 7)}-01`);
  const [endDate, setEndDate] = useState(today);
  const [currentReport, setCurrentReport] = useState(report || {});
  const [account, setAccount] = useState({ code: "", name: "", kind: "expense" });
  const [entry, setEntry] = useState({ description: "", lines: [{ account: "", debit: "", credit: "" }, { account: "", debit: "", credit: "" }] });
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [saving, setSaving] = useState(false);
  React.useEffect(() => setCurrentReport(report || {}), [report]);
  const queryReport = async (event) => {
    event.preventDefault(); setError("");
    try { const params = new URLSearchParams({ start_date: startDate, end_date: endDate }); setCurrentReport(await cmsRequest(token, `cms/reports/financial/?${params}`)); }
    catch (reason) { setError(reason.message); }
  };
  const createAccount = async (event) => {
    event.preventDefault(); setError(""); setSuccess(""); setSaving(true);
    try { await cmsRequest(token, "accounts/", { method: "POST", body: JSON.stringify(account) }); setAccount({ code: "", name: "", kind: "expense" }); setSuccess("سرفصل حساب ثبت شد."); await onRefresh(); }
    catch (reason) { setError(reason.message); } finally { setSaving(false); }
  };
  const updateLine = (index, key, value) => setEntry((old) => ({ ...old, lines: old.lines.map((line, lineIndex) => lineIndex === index ? { ...line, [key]: value, ...(key === "debit" && value ? { credit: "" } : {}), ...(key === "credit" && value ? { debit: "" } : {}) } : line) }));
  const createEntry = async (event) => {
    event.preventDefault(); setError(""); setSuccess("");
    const lines = entry.lines.filter((line) => line.account && (Number(line.debit) > 0 || Number(line.credit) > 0)).map((line) => ({ account: Number(line.account), debit: Number(line.debit || 0), credit: Number(line.credit || 0), memo: "" }));
    const debits = lines.reduce((sum, line) => sum + line.debit, 0); const credits = lines.reduce((sum, line) => sum + line.credit, 0);
    if (lines.length < 2 || !debits || debits !== credits) { setError("سند باید حداقل دو ردیف داشته باشد و جمع بدهکار و بستانکار آن برابر و غیرصفر باشد."); return; }
    setSaving(true);
    try { await cmsRequest(token, "journal-entries/", { method: "POST", body: JSON.stringify({ reference: `CMS-${Date.now()}`, description: entry.description, is_posted: true, posted_at: new Date().toISOString(), lines }) }); setEntry({ description: "", lines: [{ account: "", debit: "", credit: "" }, { account: "", debit: "", credit: "" }] }); setSuccess("سند حسابداری ثبت و قطعی شد."); await onRefresh(); }
    catch (reason) { setError(reason.message); } finally { setSaving(false); }
  };
  const accountKindLabels = { asset: "دارایی", liability: "بدهی", equity: "حقوق مالکانه", revenue: "درآمد", expense: "هزینه" };
  return <div className="cms-content">
    <header className="cms-page-heading"><div><h2>حسابداری و گزارش مالی</h2><p>گزارش سود و زیان بر مبنای سندهای حسابداری قطعی‌شده محاسبه می‌شود.</p></div></header>
    <section className="cms-box"><header><div><h2>گزارش سود و زیان</h2><p>بازهٔ گزارش را انتخاب کن؛ فقط سندهای ثبت‌شده در محاسبه هستند.</p></div></header><form className="cms-report-filter" onSubmit={queryReport}><label className="cms-field"><span>از تاریخ</span><input type="date" value={startDate} onChange={(event) => setStartDate(event.target.value)} /></label><label className="cms-field"><span>تا تاریخ</span><input type="date" value={endDate} onChange={(event) => setEndDate(event.target.value)} /></label><button className="cms-primary">تهیه گزارش</button></form><div className="cms-stats cms-financial-stats"><div><small>درآمد ثبت‌شده در دفتر</small><b>{money(currentReport.revenue)}</b></div><div><small>هزینه ثبت‌شده در دفتر</small><b>{money(currentReport.expenses)}</b></div><div><small>سود / زیان خالص دفتری</small><b className={Number(currentReport.net_profit) < 0 ? "cms-stock-low" : ""}>{money(currentReport.net_profit)}</b></div></div><div className="cms-report-columns"><ReportAccounts title="تفکیک درآمد" rows={currentReport.revenue_accounts || []} /><ReportAccounts title="تفکیک هزینه" rows={currentReport.expense_accounts || []} /></div><section className="cms-order-margin"><h3>فروش و سود ناخالص سفارش‌ها</h3><p>فقط سفارش‌های پرداخت‌شده، در حال آماده‌سازی، ارسال‌شده یا تحویل‌شده؛ این شاخص عملیاتی جدا از سود خالص دفتر است.</p><div className="cms-stats cms-financial-stats"><div><small>تعداد سفارش معتبر</small><b>{Number(currentReport.completed_orders || 0).toLocaleString("fa-IR")}</b></div><div><small>فروش اقلام</small><b>{money(currentReport.order_sales)}</b></div><div><small>بهای تمام‌شده اقلام</small><b>{money(currentReport.order_cost)}</b></div><div><small>سود ناخالص اقلام</small><b>{money(currentReport.order_gross_profit)}</b></div></div></section></section>
    {error && <p className="cms-inline-error">{error}</p>}{success && <p className="cms-inline-success">{success}</p>}
    <form className="cms-box cms-operations-form" onSubmit={createAccount}><header><div><h2>افزودن سرفصل حساب</h2><p>برای ثبت سند، ابتدا حساب‌های درآمد، هزینه یا ترازنامه را تعریف کن.</p></div></header><div className="cms-home-fields"><label className="cms-field"><span>کد حساب</span><input required value={account.code} onChange={(event) => setAccount({ ...account, code: event.target.value })} /></label><label className="cms-field"><span>نام حساب</span><input required value={account.name} onChange={(event) => setAccount({ ...account, name: event.target.value })} /></label><label className="cms-field"><span>ماهیت</span><select value={account.kind} onChange={(event) => setAccount({ ...account, kind: event.target.value })}>{Object.entries(accountKindLabels).map(([key, label]) => <option key={key} value={key}>{label}</option>)}</select></label></div><button className="cms-primary" disabled={saving}>ثبت سرفصل</button></form>
    <form className="cms-box cms-operations-form" onSubmit={createEntry}><header><div><h2>ثبت سند حسابداری</h2><p>سند فقط در صورت توازن کامل ثبت قطعی می‌شود؛ سند قطعی قابل ویرایش یا حذف نیست.</p></div></header><label className="cms-field"><span>شرح سند</span><input required value={entry.description} onChange={(event) => setEntry({ ...entry, description: event.target.value })} /></label><div className="cms-journal-lines">{entry.lines.map((line, index) => <div className="cms-journal-line" key={index}><label className="cms-field"><span>حساب</span><select required value={line.account} onChange={(event) => updateLine(index, "account", event.target.value)}><option value="">انتخاب حساب</option>{accounts.map((item) => <option key={item.id} value={item.id}>{item.code} — {item.name}</option>)}</select></label><label className="cms-field"><span>بدهکار</span><input min="0" type="number" value={line.debit} onChange={(event) => updateLine(index, "debit", event.target.value)} /></label><label className="cms-field"><span>بستانکار</span><input min="0" type="number" value={line.credit} onChange={(event) => updateLine(index, "credit", event.target.value)} /></label></div>)}</div><div className="cms-operation-actions"><button type="button" className="cms-outline" onClick={() => setEntry((old) => ({ ...old, lines: [...old.lines, { account: "", debit: "", credit: "" }] }))}>افزودن ردیف</button><button className="cms-primary" disabled={saving || accounts.length < 2}>{saving ? "در حال ثبت…" : "ثبت قطعی سند"}</button></div></form>
    <section className="cms-box"><header><div><h2>دفتر حساب‌ها</h2></div></header><div className="cms-table-wrap"><table className="cms-table"><thead><tr><th>کد</th><th>عنوان</th><th>ماهیت</th><th>وضعیت</th></tr></thead><tbody>{accounts.map((item) => <tr key={item.id}><td>{item.code}</td><td>{item.name}</td><td>{accountKindLabels[item.kind] || item.kind}</td><td>{item.is_active ? "فعال" : "غیرفعال"}</td></tr>)}</tbody></table></div></section>
    <section className="cms-box"><header><div><h2>دفتر اسناد ثبت‌شده</h2></div></header><div className="cms-table-wrap"><table className="cms-table"><thead><tr><th>مرجع</th><th>شرح</th><th>تاریخ ثبت</th><th>ردیف</th><th>وضعیت</th></tr></thead><tbody>{journals.map((item) => <tr key={item.id}><td>{item.reference}</td><td>{item.description}</td><td>{item.posted_at ? new Date(item.posted_at).toLocaleDateString("fa-IR") : "پیش‌نویس"}</td><td>{item.lines?.length || 0}</td><td>{item.is_posted ? "قطعی" : "پیش‌نویس"}</td></tr>)}</tbody></table>{!journals.length && <p className="cms-empty">سندی ثبت نشده است.</p>}</div></section>
  </div>;
}

function ReportAccounts({ title, rows }) { return <section><h3>{title}</h3>{rows.length ? <div className="cms-table-wrap"><table className="cms-table"><thead><tr><th>کد حساب</th><th>عنوان</th><th>مبلغ</th></tr></thead><tbody>{rows.map((row) => <tr key={row.account_id}><td>{row.code}</td><td>{row.name}</td><td>{money(row.amount)}</td></tr>)}</tbody></table></div> : <p className="cms-empty">داده‌ای برای این بازه ثبت نشده است.</p>}</section>; }

export function MediaPage({ items, token, onRefresh }) {
  const [error, setError] = useState("");
  const [selected, setSelected] = useState(() => new Set());
  const [uploading, setUploading] = useState(false);

  const toggle = (name) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(name)) next.delete(name);
      else next.add(name);
      return next;
    });
  };

  const selectAll = () => {
    if (selected.size === items.length) setSelected(new Set());
    else setSelected(new Set(items.map((i) => i.name)));
  };

  const deleteOne = async (name) => {
    if (!window.confirm(`حذف «${name}»؟`)) return;
    setError("");
    try {
      const response = await fetch(`${API_BASE_URL}/cms/media/${encodeURIComponent(name)}/`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!response.ok) {
        const body = await response.json().catch(() => ({}));
        throw new Error(body.detail || "حذف ناموفق بود.");
      }
      setSelected((prev) => {
        const next = new Set(prev);
        next.delete(name);
        return next;
      });
      await onRefresh();
    } catch (reason) {
      setError(reason.message);
    }
  };

  const deleteSelected = async () => {
    if (!selected.size) return;
    if (!window.confirm(`حذف ${selected.size} فایل؟`)) return;
    setError("");
    try {
      const response = await fetch(`${API_BASE_URL}/cms/media/bulk-delete/`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ names: [...selected] }),
      });
      if (!response.ok) {
        const body = await response.json().catch(() => ({}));
        throw new Error(body.detail || "حذف ناموفق بود.");
      }
      setSelected(new Set());
      await onRefresh();
    } catch (reason) {
      setError(reason.message);
    }
  };

  const upload = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    setError("");
    setUploading(true);
    const form = new FormData();
    form.append("file", file);
    try {
      const response = await fetch(`${API_BASE_URL}/cms/media/`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
        body: form,
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.detail || "آپلود ناموفق بود.");
      await onRefresh();
    } catch (reason) {
      setError(reason.message);
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="cms-content">
      <header className="cms-page-heading">
        <div>
          <h2>کتابخانهٔ رسانه</h2>
          <p>
            {items.length.toLocaleString("fa-IR")} فایل
            {selected.size > 0 && ` — ${selected.size.toLocaleString("fa-IR")} انتخاب شده`}
          </p>
        </div>
        <div className="cms-page-actions">
          {items.length > 0 && (
            <>
              <button className="cms-outline" onClick={selectAll}>
                {selected.size === items.length ? "لغو انتخاب همه" : "انتخاب همه"}
              </button>
              {selected.size > 0 && (
                <button className="cms-outline danger" onClick={deleteSelected}>
                  <Icon name="delete" /> حذف {selected.size.toLocaleString("fa-IR")} مورد
                </button>
              )}
            </>
          )}
          <label className="cms-primary cms-file-button">
            {uploading ? "در حال آپلود…" : "آپلود تصویر"}
            <input type="file" accept="image/*" onChange={upload} disabled={uploading} />
          </label>
        </div>
      </header>
      {error && <p className="cms-inline-error">{error}</p>}
      {items.length === 0 && <p className="cms-empty">هنوز تصویری آپلود نشده است.</p>}
      <div className="cms-media-grid">
        {items.map((item) => (
          <article
            key={item.name}
            className={selected.has(item.name) ? "selected" : ""}
          >
            <label className="cms-media-check" title="انتخاب">
              <input
                type="checkbox"
                checked={selected.has(item.name)}
                onChange={() => toggle(item.name)}
              />
            </label>
            <img src={item.url} alt={item.name} />
            <div className="cms-media-meta">
              <small title={item.name}>{item.name}</small>
              <button
                className="cms-media-delete"
                onClick={() => deleteOne(item.name)}
                title="حذف"
              >
                <Icon name="delete" />
              </button>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}

export function HomePage({ block, products, categories, token, onSave }) { return <HomeEditor block={block} products={products} categories={categories} token={token} onSave={onSave} />; }
function HomeEditor({ block, products, categories, token, onSave }) {
  const [content, setContent] = useState({ ...(block?.content || {}) });
  const [tab, setTab] = useState("heroSlides");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  useEffect(() => setContent({ ...(block?.content || {}) }), [block]);
  const update = (key, value) => setContent((old) => ({ ...old, [key]: value }));
  const updateItem = (key, index, field, value) => update(key, content[key].map((item, i) => i === index ? { ...item, [field]: value } : item));
  const save = async () => { setError(""); setSaving(true); try { await onSave(content, block?.id); } catch (reason) { setError(reason.message); } finally { setSaving(false); } };
  const tabs = [
  ["heroSlides", "بنر ۱"],
  ["heroSlides2", "بنر ۲"],
  ["deal", "پیشنهاد شگفت‌انگیز"],
  ["sale", "حراج"],
  ["stories", "استوری‌ها"],
  ["benefits", "مزایا"],
  ["navItems", "نوار ناوبری"],
  ["sidebar", "سایدبار"],
  ["theme", "رنگ‌بندی"]
];
  return <div className="cms-content"><header className="cms-page-heading"><div><h2>ویرایش صفحهٔ اصلی</h2><p>تغییرها را با فرم ذخیره کن؛ نیازی به JSON نیست.</p></div><button className="cms-primary" disabled={!block || saving} onClick={save}>{saving ? "ذخیره…" : "ذخیرهٔ صفحه"}</button></header>{!block && <p className="cms-inline-error">تنظیمات صفحه پیدا نشد؛ migration دیتابیس را اجرا کن.</p>}{error && <p className="cms-inline-error">{error}</p>}<div className="cms-home-layout"><nav>{tabs.map(([key, label]) => <button className={tab === key ? "active" : ""} key={key} onClick={() => setTab(key)}>{label}</button>)}</nav><section className="cms-home-panel">
    {tab === "heroSlides" && (
  <HomeCollection
    title="بنرهای اصلی"
    items={content.heroSlides || []}
    add={() =>
      update("heroSlides", [
        ...(content.heroSlides || []),
        { image: "", alt: "", brand: "" },
      ])
    }
    remove={(i) =>
      update("heroSlides", content.heroSlides.filter((_, n) => n !== i))
    }
  >
    {(item, i) => (
      <>
        <HomeImage
          label="تصویر"
          token={token}
          value={item.image}
          set={(v) => updateItem("heroSlides", i, "image", v)}
        />
        <HomeInput
          label="متن جایگزین (alt)"
          value={item.alt || item.title || ""}
          set={(v) => updateItem("heroSlides", i, "alt", v)}
        />
        <HomeInput
          label="برند (کلیک → /shop?brand=…)"
          value={item.brand || ""}
          set={(v) => updateItem("heroSlides", i, "brand", v)}
        />
      </>
    )}
    
  </HomeCollection>
)}

{tab === "heroSlides" && (
  <div className="cms-home-fields">
    <HomeInput
      label="چرخش خودکار Hero (ثانیه)"
      value={(content.timers || {}).heroSeconds}
      set={(v) => update("timers", { ...(content.timers || {}), heroSeconds: Number(v) || 5 })}
    />
  </div>
)}

{tab === "heroSlides2" && (
  <HomeCollection
    title="بنرهای دوم — اگر خالی باشد، از بنرهای اصلی استفاده می‌شود"
    items={content.heroSlides2 || []}
    add={() =>
      update("heroSlides2", [
        ...(content.heroSlides2 || []),
        { image: "", alt: "", brand: "" },
      ])
    }
    remove={(i) =>
      update("heroSlides2", content.heroSlides2.filter((_, n) => n !== i))
    }
  >
    {(item, i) => (
      <>
        <HomeImage label="تصویر" token={token} value={item.image}
          set={(v) => updateItem("heroSlides2", i, "image", v)} />
        <HomeInput label="متن جایگزین (alt)" value={item.alt || ""}
          set={(v) => updateItem("heroSlides2", i, "alt", v)} />
        <HomeInput label="برند (کلیک → /shop?brand=…)" value={item.brand || ""}
          set={(v) => updateItem("heroSlides2", i, "brand", v)} />
      </>
    )}
  </HomeCollection>
)}


    {tab === "stories" && <StoriesEditor stories={content.stories || []} setStories={(stories) => update("stories", stories)} token={token} />}
    {tab === "benefits" && <HomeCollection title="مزیت‌های فروشگاه" items={content.benefits || []} add={() => update("benefits", [...(content.benefits || []), { icon: "verified", title: "مزیت جدید", desc: "توضیح", color: "#e63946" }])} remove={(i) => update("benefits", content.benefits.filter((_, n) => n !== i))}>{(item, i) => <><HomeInput label="عنوان" value={item.title} set={(v) => updateItem("benefits", i, "title", v)} /><HomeInput label="توضیح" value={item.desc} set={(v) => updateItem("benefits", i, "desc", v)} /><HomeInput label="آیکون Material" value={item.icon} set={(v) => updateItem("benefits", i, "icon", v)} /><HomeColor label="رنگ" value={item.color} set={(v) => updateItem("benefits", i, "color", v)} /></>}</HomeCollection>}
    {tab === "navItems" && <HomeCollection title="لینک‌های navbar" items={content.navItems || []} add={() => update("navItems", [...(content.navItems || []), { label: "لینک تازه", icon: "link", route: "home", color: "#e63946" }])} remove={(i) => update("navItems", content.navItems.filter((_, n) => n !== i))}>{(item, i) => <><HomeInput label="عنوان" value={item.label} set={(v) => updateItem("navItems", i, "label", v)} /><HomeInput label="آیکون Material" value={item.icon} set={(v) => updateItem("navItems", i, "icon", v)} /><HomeInput label="مسیر" value={item.route} set={(v) => updateItem("navItems", i, "route", v)} /><HomeColor label="رنگ" value={item.color} set={(v) => updateItem("navItems", i, "color", v)} /></>}</HomeCollection>}
    {tab === "sidebar" && <SidebarSectionsEditor sections={content.sidebarSections || []} products={products} categories={categories || []} token={token} setSections={(sections) => update("sidebarSections", sections)} />}
    {tab === "deal" && <DealEditor content={content} products={products} update={update} />}
    {tab === "sale" && <SaleEditor content={content} products={products} update={update} />}
    {tab === "theme" && <ThemeEditor value={content.theme || {}} set={(v) => update("theme", v)} />}
  </section></div></div>;
}
function SidebarSectionsEditor({ sections, products, categories, token, setSections }) {
  const safeSections = Array.isArray(sections) ? sections : [];
  const update = (index, key, value) => setSections(safeSections.map((section, i) => i === index ? { ...section, [key]: value } : section));
  const move = (index, delta) => {
    const target = index + delta;
    if (target < 0 || target >= safeSections.length) return;
    const next = [...safeSections]; [next[index], next[target]] = [next[target], next[index]]; setSections(next);
  };
  const templates = {
    text: { type: "text", title: "متن سایدبار", body: "متن دلخواه" },
    banner: { type: "banner", title: "بنر سایدبار", body: "توضیح بنر", image: "", button: "مشاهده", route: "shop" },
    products: { type: "products", title: "محصولات منتخب", productIds: [] },
    categories: { type: "categories", title: "دسته‌بندی‌ها", categoryIds: [] },
    links: { type: "links", title: "لینک‌های دلخواه", links: [{ label: "عنوان لینک", route: "shop" }] },
  };
  return <section className="cms-sidebar-sections"><header className="cms-editor-heading"><div><h2>سکشن‌های سایدبار</h2><p>هر تعداد سکشن لازم داری اضافه کن و ترتیب نمایش را با فلش‌ها جابه‌جا کن.</p></div><div className="cms-sidebar-adds">{Object.entries({ text: "متن", banner: "بنر", products: "محصولات", categories: "دسته‌ها", links: "لینک‌ها" }).map(([type, label]) => <button className="cms-outline" key={type} onClick={() => setSections([...safeSections, { ...templates[type] }])}>+ {label}</button>)}</div></header>
    {!safeSections.length && <p className="cms-empty">هنوز سکشنی نداری؛ از دکمه‌های بالا برای ساخت سایدبار دلخواه استفاده کن.</p>}
    {safeSections.map((section, index) => <article className="cms-home-item" key={`${section.type}-${index}`}><header><b>{section.title || `سکشن ${index + 1}`}</b><div className="cms-sidebar-item-actions"><button type="button" className="cms-outline" onClick={() => move(index, -1)} disabled={index === 0}>بالا</button><button type="button" className="cms-outline" onClick={() => move(index, 1)} disabled={index === safeSections.length - 1}>پایین</button><button type="button" className="danger" onClick={() => setSections(safeSections.filter((_, i) => i !== index))}>حذف سکشن</button></div></header>
      <div className="cms-home-fields"><label className="cms-field"><span>نوع سکشن</span><select value={section.type} onChange={(event) => update(index, "type", event.target.value)}>{Object.entries({ text: "متن", banner: "بنر تصویری", products: "محصولات", categories: "دسته‌بندی‌ها", links: "لینک‌ها" }).map(([type, label]) => <option key={type} value={type}>{label}</option>)}</select></label><HomeInput label="عنوان سکشن" value={section.title} set={(value) => update(index, "title", value)} />
        {section.type === "text" && <HomeTextarea label="متن" value={section.body} set={(value) => update(index, "body", value)} />}
        {section.type === "banner" && <><HomeTextarea label="توضیح بنر" value={section.body} set={(value) => update(index, "body", value)} /><HomeImage label="تصویر" token={token} value={section.image} set={(value) => update(index, "image", value)} /><HomeInput label="متن دکمه" value={section.button} set={(value) => update(index, "button", value)} /><HomeInput label="مسیر دکمه (مثل shop یا info-1)" value={section.route} set={(value) => update(index, "route", value)} /></>}
        {section.type === "products" && <div className="cms-product-select wide"><b>محصولات این سکشن</b>{products.map((product) => { const selected = (section.productIds || []).map(Number).includes(Number(product.id)); return <label key={product.id}><input type="checkbox" checked={selected} onChange={() => update(index, "productIds", selected ? section.productIds.filter((id) => Number(id) !== Number(product.id)) : [...(section.productIds || []), product.id])} />{product.name}</label>; })}</div>}
        {section.type === "categories" && <div className="cms-product-select wide"><b>دسته‌بندی‌های این سکشن</b>{categories.map((category) => { const selected = (section.categoryIds || []).map(Number).includes(Number(category.id)); return <label key={category.id}><input type="checkbox" checked={selected} onChange={() => update(index, "categoryIds", selected ? section.categoryIds.filter((id) => Number(id) !== Number(category.id)) : [...(section.categoryIds || []), category.id])} />{category.name}</label>; })}</div>}
        {section.type === "links" && <SidebarLinksEditor links={section.links || []} onChange={(links) => update(index, "links", links)} />}
      </div>
    </article>)}
  </section>;
}

function SidebarLinksEditor({ links, onChange }) {
  return <div className="cms-sidebar-link-editor wide"><header><b>لینک‌ها</b><button type="button" className="cms-outline" onClick={() => onChange([...links, { label: "لینک تازه", route: "shop" }])}>افزودن لینک</button></header>{links.map((link, index) => <div className="cms-home-fields" key={index}><HomeInput label="عنوان لینک" value={link.label} set={(value) => onChange(links.map((item, i) => i === index ? { ...item, label: value } : item))} /><HomeInput label="مسیر" value={link.route} set={(value) => onChange(links.map((item, i) => i === index ? { ...item, route: value } : item))} /><button type="button" className="danger" onClick={() => onChange(links.filter((_, i) => i !== index))}>حذف لینک</button></div>)}</div>;
}

function HomeCollection({ title, items, add, remove, children }) { return <><header className="cms-editor-heading"><h2>{title}</h2><button className="cms-outline" onClick={add}>افزودن</button></header>{items.map((item, i) => <article className="cms-home-item" key={i}><header><b>{item.label || item.title || `مورد ${i + 1}`}</b><button className="danger" onClick={() => remove(i)}>حذف</button></header><div className="cms-home-fields">{children(item, i)}</div></article>)}</>; }
function StoriesEditor({ stories, setStories, token }) {
  const safeStories = Array.isArray(stories) ? stories : [];
  const updateStory = (storyIndex, field, value) => setStories(safeStories.map((story, index) => index === storyIndex ? { ...story, [field]: value } : story));
  const updateSlide = (storyIndex, slideIndex, field, value) => setStories(safeStories.map((story, index) => index === storyIndex ? { ...story, slides: (Array.isArray(story.slides) ? story.slides : []).map((slide, innerIndex) => innerIndex === slideIndex ? { ...slide, [field]: value } : slide) } : story));
  return <section><header className="cms-editor-heading"><h2>استوری‌ها</h2><button className="cms-outline" onClick={() => setStories([...safeStories, { label: "استوری جدید", slides: [{ headline: "تیتر", caption: "توضیح", image: "" }] }])}>افزودن استوری</button></header>{safeStories.map((story, storyIndex) => <article className="cms-home-item" key={storyIndex}><header><b>{story.label || `استوری ${storyIndex + 1}`}</b><button className="danger" onClick={() => setStories(safeStories.filter((_, index) => index !== storyIndex))}>حذف استوری</button></header><HomeInput label="نام استوری" value={story.label} set={(value) => updateStory(storyIndex, "label", value)} />{(Array.isArray(story.slides) ? story.slides : []).map((slide, slideIndex) => <div className="cms-nested-slide" key={slideIndex}><b>اسلاید {slideIndex + 1}</b><HomeInput label="تیتر" value={slide.headline} set={(value) => updateSlide(storyIndex, slideIndex, "headline", value)} /><HomeInput label="متن" value={slide.caption} set={(value) => updateSlide(storyIndex, slideIndex, "caption", value)} /><HomeImage label="تصویر اسلاید" token={token} value={slide.image} set={(value) => updateSlide(storyIndex, slideIndex, "image", value)} /><button className="danger" onClick={() => updateStory(storyIndex, "slides", (Array.isArray(story.slides) ? story.slides : []).filter((_, index) => index !== slideIndex))}>حذف اسلاید</button></div>)}<button className="cms-outline" onClick={() => updateStory(storyIndex, "slides", [...(Array.isArray(story.slides) ? story.slides : []), { headline: "تیتر تازه", caption: "توضیح کوتاه", image: "" }])}>افزودن اسلاید</button></article>)}</section>;
}
function HomeInput({ label, value, set }) { return <label className="cms-field"><span>{label}</span><input value={value || ""} onChange={(event) => set(event.target.value)} /></label>; }
function HomeTextarea({ label, value, set }) { return <label className="cms-field wide"><span>{label}</span><textarea rows={4} value={value || ""} onChange={(event) => set(event.target.value)} /></label>; }
function HomeImage({ label, token, value, set }) { const upload = async (event) => { const file = event.target.files?.[0]; if (!file) return; const body = new FormData(); body.append("file", file); const response = await fetch(`${API_BASE_URL}/cms/media/`, { method: "POST", headers: { Authorization: `Bearer ${token}` }, body }); const result = await response.json(); if (response.ok) set(result.url); }; return <label className="cms-field"><span>{label}</span><input value={value || ""} onChange={(event) => set(event.target.value)} placeholder="URL تصویر یا بارگذاری" /><input type="file" accept="image/*" onChange={upload} /></label>; }
function HomeColor({ label, value, set }) { return <label className="cms-field"><span>{label}</span><input type="color" value={value || "#e63946"} onChange={(event) => set(event.target.value)} /></label>; }
function toggleId(arr, id) {
  const numId = Number(id);
  return arr.includes(numId) ? arr.filter((x) => x !== numId) : [...arr, numId];
}

function DealEditor({ content, products, update }) {
  const timers = content.timers || {};
  const ids = (content.dealProductIds || []).map(Number);
  return (
    <div>
      <h2>محصولات پیشنهاد شگفت‌انگیز</h2>
      <p className="cms-editor-hint">
        این محصولات در کاروسل «پیشنهاد شگفت‌انگیز» صفحه اصلی نمایش داده می‌شوند.
      </p>
      <div className="cms-product-select">
        {products.length === 0 && <p>محصولی ثبت نشده.</p>}
        {products.map((item) => (
          <label key={item.id}>
            <input
              type="checkbox"
              checked={ids.includes(Number(item.id))}
              onChange={() => update("dealProductIds", toggleId(ids, item.id))}
            />
            {item.name} — {Number(item.price).toLocaleString("fa-IR")} تومان
          </label>
        ))}
      </div>
      <div className="cms-home-fields">
        <HomeInput
          label="تایمر پیشنهاد شگفت‌انگیز (ثانیه)"
          value={timers.railSeconds}
          set={(v) => update("timers", { ...timers, railSeconds: Number(v) || 115122 })}
        />
      </div>
    </div>
  );
}

function SaleEditor({ content, products, update }) {
  const timers = content.timers || {};
  const ids = (content.saleProductIds || []).map(Number);
  return (
    <div>
      <h2>محصولات حراج</h2>
      <p className="cms-editor-hint">
        این محصولات در بخش «حراج» صفحه اصلی نمایش داده می‌شوند.
      </p>
      <div className="cms-product-select">
        {products.length === 0 && <p>محصولی ثبت نشده.</p>}
        {products.map((item) => (
          <label key={item.id}>
            <input
              type="checkbox"
              checked={ids.includes(Number(item.id))}
              onChange={() => update("saleProductIds", toggleId(ids, item.id))}
            />
            {item.name} — {Number(item.price).toLocaleString("fa-IR")} تومان
          </label>
        ))}
      </div>
      <div className="cms-home-fields">
        <HomeInput
          label="تایمر حراج (ثانیه)"
          value={timers.saleSeconds}
          set={(v) => update("timers", { ...timers, saleSeconds: Number(v) || 115122 })}
        />
      </div>
    </div>
  );
}
function ThemeEditor({ value, set }) { const labels = { primary: "قرمز اصلی", yellow: "زرد", orange: "نارنجی", pink: "صورتی", lilac: "یاسی", gold: "طلایی" }; return <div className="cms-theme-grid">{Object.entries(labels).map(([key, label]) => <label className="cms-field" key={key}><span>{label}</span><input type="color" value={value[key] || "#e63946"} onChange={(event) => set({ ...value, [key]: event.target.value })} /></label>)}</div>; }

function toggleRole(roles, role) {
  return roles.includes(role) ? roles.filter((r) => r !== role) : [...roles, role];
}

const ROLE_OPTIONS = [
  ["super_admin", "مدیر کل"],
  ["content_manager", "مدیر محتوا"],
  ["order_manager", "مدیر سفارش‌ها"],
  ["inventory_manager", "مدیر انبار"],
  ["accountant", "حسابدار"],
];

export function UsersPage({ items, token, onRefresh }) {
  const [record, setRecord] = useState(null);
  const [error, setError] = useState("");

  const save = async (form, id) => {
    setError("");
    const payload = { ...form };
    if (!payload.password) delete payload.password;
    if (!payload.role) delete payload.role;
    try {
      await cmsRequest(token, `cms/users/${id ? `${id}/` : ""}`, {
        method: id ? "PATCH" : "POST",
        body: JSON.stringify(payload),
      });
      setRecord(null);
      await onRefresh();
    } catch (reason) {
      setError(reason.message);
    }
  };

  const deactivate = async (user) => {
    if (!window.confirm(`غیرفعال کردن «${user.username}»؟`)) return;
    try {
      await cmsRequest(token, `cms/users/${user.id}/`, {
        method: "PATCH",
        body: JSON.stringify({ is_active: false }),
      });
      await onRefresh();
    } catch (reason) {
      setError(reason.message);
    }
  };

  const reactivate = async (user) => {
    try {
      await cmsRequest(token, `cms/users/${user.id}/`, {
        method: "PATCH",
        body: JSON.stringify({ is_active: true }),
      });
      await onRefresh();
    } catch (reason) {
      setError(reason.message);
    }
  };

  return (
    <div className="cms-content">
      <header className="cms-page-heading">
        <div>
          <h2>کاربران پنل</h2>
          <p>کاربران CMS با نقش‌های مشخص. حذف ممکن نیست؛ فقط غیرفعال‌سازی.</p>
        </div>
        <div className="cms-page-actions">
          <button
            className="cms-primary"
            onClick={() => setRecord({ id: null, username: "", email: "", first_name: "", last_name: "", password: "", roles: ["content_manager"], is_active: true })}
          >
            <Icon name="add" /> افزودن کاربر
          </button>
        </div>
      </header>
      {error && <p className="cms-inline-error">{error}</p>}
      <div className="cms-table-wrap">
        <table className="cms-table">
          <thead>
            <tr><th>نام کاربری</th><th>ایمیل</th><th>نقش</th><th>وضعیت</th><th>عملیات</th></tr>
          </thead>
          <tbody>
            {items.map((u) => (
              <tr key={u.id}>
                <td>{u.username}</td>
                <td>{u.email || "—"}</td>
                <td>{(u.roles_display || []).join("، ") || "—"}</td>
                <td>{u.is_active ? "فعال" : "غیرفعال"}</td>
                <td>
                  <button onClick={() => setRecord({ ...u, password: "", roles: u.role_names || [] })} title="ویرایش"><Icon name="edit" /></button>
                  {u.is_active ? (
                    <button onClick={() => deactivate(u)} title="غیرفعال‌سازی"><Icon name="delete" /></button>
                  ) : (
                    <button onClick={() => reactivate(u)} title="فعال‌سازی"><Icon name="check" /></button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {record && (
        <UserEditModal
          record={record}
          onClose={() => setRecord(null)}
          onSave={save}
        />
      )}
    </div>
  );
}
function UserEditModal({ record, onClose, onSave }) {
  const [values, setValues] = useState({ ...record, roles: record.roles || [] });
  const set = (k, v) => setValues((old) => ({ ...old, [k]: v }));
  const toggle = (role) => set("roles", toggleRole(values.roles, role));
  const submit = async (e) => {
    e.preventDefault();
    if (!values.roles?.length) {
      alert("حداقل یک نقش انتخاب کن.");
      return;
    }
    await onSave(values, record.id);
  };
  return (
    <div className="cms-modal-shade" onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <form className="cms-modal" onSubmit={submit}>
        <header><h2>{record.id ? "ویرایش کاربر" : "افزودن کاربر"}</h2><button type="button" onClick={onClose}><Icon name="close" /></button></header>
        <section className="cms-modal-fields">
          <label className="cms-field"><span>نام کاربری</span>
            <input required disabled={Boolean(record.id)} value={values.username || ""} onChange={(e) => set("username", e.target.value)} />
          </label>
          <label className="cms-field"><span>ایمیل</span>
            <input type="email" value={values.email || ""} onChange={(e) => set("email", e.target.value)} />
          </label>
          <label className="cms-field"><span>نام</span>
            <input value={values.first_name || ""} onChange={(e) => set("first_name", e.target.value)} />
          </label>
          <label className="cms-field"><span>نام خانوادگی</span>
            <input value={values.last_name || ""} onChange={(e) => set("last_name", e.target.value)} />
          </label>
          <label className="cms-field"><span>رمز عبور {record.id && "(خالی = بدون تغییر)"}</span>
            <input type="password" required={!record.id} value={values.password || ""} onChange={(e) => set("password", e.target.value)} />
          </label>
          <label className="cms-check"><input type="checkbox" checked={Boolean(values.is_active)} onChange={(e) => set("is_active", e.target.checked)} />فعال</label>

          <div className="cms-field wide">
            <span>نقش‌ها (چند تا می‌توانی انتخاب کنی)</span>
            <div className="cms-role-grid">
              {ROLE_OPTIONS.map(([key, label]) => (
                <label key={key} className={`cms-role-chip ${values.roles?.includes(key) ? "selected" : ""}`}>
                  <input
                    type="checkbox"
                    checked={values.roles?.includes(key) || false}
                    onChange={() => toggle(key)}
                  />
                  {label}
                </label>
              ))}
            </div>
          </div>
        </section>
        <footer><button type="button" onClick={onClose}>انصراف</button><button className="cms-primary">ذخیره</button></footer>
      </form>
    </div>
  );
}

export function CustomersPage({ items, token, onRefresh }) {
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");

  const filtered = items.filter((c) => {
    const q = query.toLowerCase();
    return !q || `${c.email || ""} ${c.username || ""} ${c.first_name || ""} ${c.last_name || ""} ${c.phone_number || ""}`.toLowerCase().includes(q);
  });

  const toggle = async (c, nextActive) => {
    if (!nextActive && !window.confirm(`غیرفعال کردن «${c.email || c.username}»؟`)) return;
    setError("");
    try {
      await cmsRequest(token, `cms/customers/${c.id}/`, {
        method: "PATCH",
        body: JSON.stringify({ is_active: nextActive }),
      });
      await onRefresh();
    } catch (reason) {
      setError(reason.message);
    }
  };

  return (
    <div className="cms-content">
      <header className="cms-page-heading">
        <div>
          <h2>مشتریان</h2>
          <p>{items.length.toLocaleString("fa-IR")} مشتری ثبت‌شده. مشتریان از سایت ثبت‌نام می‌کنند.</p>
        </div>
        <div className="cms-page-actions">
          <input className="cms-search-input" placeholder="جستجو…" value={query} onChange={(e) => setQuery(e.target.value)} />
        </div>
      </header>
      {error && <p className="cms-inline-error">{error}</p>}
      {!filtered.length && <p className="cms-empty">مشتری‌ای یافت نشد.</p>}
      {filtered.length > 0 && (
        <div className="cms-table-wrap">
          <table className="cms-table">
            <thead>
              <tr><th>ایمیل</th><th>موبایل</th><th>نام</th><th>تاریخ عضویت</th><th>وضعیت</th><th>عملیات</th></tr>
            </thead>
            <tbody>
              {filtered.map((c) => (
                <tr key={c.id}>
                  <td dir="ltr" style={{ textAlign: "right" }}>{c.email || c.username}</td>
                  <td dir="ltr" style={{ textAlign: "right" }}>{c.phone_number || "—"}</td>
                  <td>{[c.first_name, c.last_name].filter(Boolean).join(" ") || "—"}</td>
                  <td>{c.date_joined ? new Date(c.date_joined).toLocaleDateString("fa-IR") : "—"}</td>
                  <td>{c.is_active ? "فعال" : "غیرفعال"}</td>
                  <td>
                    {c.is_active ? (
                      <button onClick={() => toggle(c, false)} title="غیرفعال‌سازی"><Icon name="delete" /></button>
                    ) : (
                      <button onClick={() => toggle(c, true)} title="فعال‌سازی"><Icon name="check" /></button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

function ImportProductsButton({ token, onRefresh }) {
  const [open, setOpen] = useState(false);
  const [file, setFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [report, setReport] = useState(null);
  const [error, setError] = useState("");

  const close = () => { setOpen(false); setFile(null); setReport(null); setError(""); };
  const refresh = onRefresh || (() => window.location.reload());

  const downloadTemplate = async () => {
    setError("");
    try {
      const response = await fetch(`${API_BASE_URL}/products/import-template/`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!response.ok) throw new Error("دانلود قالب ناموفق بود.");
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "products-template.xlsx";
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch (reason) {
      setError(reason.message);
    }
  };

  const upload = async () => {
    if (!file) return;
    setError("");
    setUploading(true);
    setReport(null);
    const form = new FormData();
    form.append("file", file);
    try {
      const response = await fetch(`${API_BASE_URL}/products/import/`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
        body: form,
      });
      const body = await response.json();
      if (!response.ok) {
        const detail = body.detail || Object.values(body).flat().join(" ") || "بارگذاری ناموفق بود.";
        throw new Error(detail);
      }
      setReport(body);
      setFile(null);
      await refresh();
    } catch (reason) {
      setError(reason.message);
    } finally {
      setUploading(false);
    }
  };

  return (
    <>
      <button className="cms-outline" onClick={() => setOpen(true)} type="button">
        <Icon name="upload" /> بارگذاری از Excel
      </button>
      {open && (
        <div className="cms-modal-shade" onClick={(e) => { if (e.target === e.currentTarget) close(); }}>
          <div className="cms-modal">
            <header>
              <h2>بارگذاری محصولات از Excel</h2>
              <button type="button" onClick={close}><Icon name="close" /></button>
            </header>
            <section className="cms-modal-fields">
              <p className="cms-import-hint">
                فایل ZIP شامل <code>products.xlsx</code> و پوشهٔ <code>images/</code> (اختیاری) را آپلود کن.
              </p>
              <button type="button" className="cms-outline" onClick={downloadTemplate}>
                <Icon name="download" /> دانلود قالب Excel
              </button>
              <label className="cms-field">
                <span>فایل ZIP</span>
                <input type="file" accept=".zip" onChange={(e) => setFile(e.target.files?.[0] || null)} />
              </label>
              {error && <p className="cms-inline-error">{error}</p>}
              {report && (
                <div className="cms-import-report">
                  <p><b>ساخته‌شده:</b> {(report.created?.length || 0).toLocaleString("fa-IR")}</p>
                  <p><b>ناموفق:</b> {(report.failed?.length || 0).toLocaleString("fa-IR")}</p>
                  <p><b>نادیده‌گرفته‌شده:</b> {(report.skipped || 0).toLocaleString("fa-IR")}</p>
                  {report.created?.some((c) => c.warnings?.length) && (
                    <details>
                      <summary>هشدارها</summary>
                      <ul>
                        {report.created.filter((c) => c.warnings?.length).map((c, i) => (
                          <li key={i}>ردیف {c.row}: {(c.warnings || []).join("، ")}</li>
                        ))}
                      </ul>
                    </details>
                  )}
                  {report.failed?.length > 0 && (
                    <details>
                      <summary>جزئیات خطاها</summary>
                      <ul>
                        {report.failed.map((f, i) => (
                          <li key={i}>ردیف {f.row}: {(f.errors || []).join("، ")}</li>
                        ))}
                      </ul>
                    </details>
                  )}
                </div>
              )}
            </section>
            <footer>
              <button type="button" onClick={close}>بستن</button>
              <button type="button" className="cms-primary" disabled={!file || uploading} onClick={upload}>
                {uploading ? "در حال بارگذاری…" : "بارگذاری"}
              </button>
            </footer>
          </div>
        </div>
      )}
      
    </>
  );


}
  function LowStockModal({ token, onClose }) {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [exporting, setExporting] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const run = async () => {
      setLoading(true);
      setError("");
      try {
        const all = [];
        let url = "stock-levels/low-stock/";
        let guard = 0;
        while (url && guard < 20) {
          const body = await cmsRequest(token, url);
          if (Array.isArray(body)) {
            all.push(...body);
            break;
          }
          all.push(...(body.results || []));
          if (body.next) {
            const u = new URL(body.next);
            url = `stock-levels/low-stock/${u.search}`;
          } else {
            url = null;
          }
          guard += 1;
        }
        if (!cancelled) setItems(all);
      } catch (reason) {
        if (!cancelled) setError(reason.message);
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    run();
    return () => { cancelled = true; };
  }, [token]);

  const exportExcel = async () => {
    setError("");
    setExporting(true);
    try {
      const response = await fetch(`${API_BASE_URL}/stock-levels/low-stock/export/`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!response.ok) {
        const body = await response.json().catch(() => ({}));
        throw new Error(body.detail || "خروجی ناموفق بود.");
      }
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "low-stock.xlsx";
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch (reason) {
      setError(reason.message);
    } finally {
      setExporting(false);
    }
  };

  return (
    <div
      className="cms-modal-shade"
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div className="cms-modal" style={{ maxWidth: "960px" }}>
        <header>
          <h2>اقلام زیر نقطه سفارش</h2>
          <button type="button" onClick={onClose}><Icon name="close" /></button>
        </header>
        <section className="cms-modal-fields">
          {error && <p className="cms-inline-error">{error}</p>}
          {loading && <p className="cms-empty">در حال بارگذاری…</p>}
          {!loading && items.length === 0 && (
            <p className="cms-empty">هیچ قلمی زیر نقطه سفارش نیست. 🎉</p>
          )}
          {!loading && items.length > 0 && (
            <>
              <p className="cms-import-hint">
                {items.length.toLocaleString("fa-IR")} قلم — مرتب‌شده بر اساس کمبود.
              </p>
              <div className="cms-table-wrap" style={{ maxHeight: "50vh", overflowY: "auto" }}>
                <table className="cms-table">
                  <thead>
                    <tr>
                      <th>محصول</th>
                      <th>انبار</th>
                      <th>موجودی</th>
                      <th>رزرو</th>
                      <th>قابل فروش</th>
                      <th>نقطه سفارش</th>
                      <th>کمبود</th>
                    </tr>
                  </thead>
                  <tbody>
                    {items.map((item) => {
                      const available = Number(item.on_hand) - Number(item.reserved);
                      const diff = Math.max(0, Number(item.reorder_point) - available);
                      return (
                        <tr key={item.id}>
                          <td>{item.product_name}</td>
                          <td>{item.location_code}</td>
                          <td>{Number(item.on_hand).toLocaleString("fa-IR")}</td>
                          <td>{Number(item.reserved).toLocaleString("fa-IR")}</td>
                          <td className="cms-stock-low">{available.toLocaleString("fa-IR")}</td>
                          <td>{Number(item.reorder_point).toLocaleString("fa-IR")}</td>
                          <td className="cms-stock-low">{diff.toLocaleString("fa-IR")}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </section>
        <footer>
          <button type="button" onClick={onClose}>بستن</button>
          <button
            type="button"
            className="cms-outline"
            onClick={exportExcel}
            disabled={exporting || loading}
          >
            <Icon name="download" /> {exporting ? "در حال تهیه…" : "خروجی Excel"}
          </button>
        </footer>
      </div>
    </div>
  );
}
function ExportExcelButton({ token, path, filename, label = "خروجی Excel" }) {
  const [busy, setBusy] = useState(false);

  const download = async () => {
    setBusy(true);
    try {
      const response = await fetch(`${API_BASE_URL}/${path}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!response.ok) {
        const body = await response.json().catch(() => ({}));
        throw new Error(body.detail || "خروجی ناموفق بود.");
      }
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch (reason) {
      window.alert(reason.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <button
      type="button"
      className="cms-outline"
      onClick={download}
      disabled={busy}
      title={label}
    >
      <Icon name="download" /> {busy ? "در حال تهیه…" : label}
    </button>
  );
}
function ProductImagesField({ label, value, token, onChange }) {
  const list = Array.isArray(value) ? value : [];
  const [errors, setErrors] = useState({});

  const update = (idx, key, val) => {
    onChange(list.map((item, i) => (i === idx ? { ...item, [key]: val } : item)));
  };
  const remove = (idx) => {
    onChange(list.filter((_, i) => i !== idx));
    setErrors((s) => {
      const next = { ...s };
      delete next[idx];
      return next;
    });
  };
  const add = () => {
    onChange([...list, { image_url: "", alt: "" }]);
  };
  const upload = async (idx, file) => {
    if (!file) return;
    setErrors((s) => {
      const next = { ...s };
      delete next[idx];
      return next;
    });
    const form = new FormData();
    form.append("file", file);
    try {
      const response = await fetch(`${API_BASE_URL}/cms/media/`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
        body: form,
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.detail || "آپلود ناموفق بود.");
      update(idx, "image_url", result.url);
    } catch (reason) {
      setErrors((s) => ({ ...s, [idx]: reason.message }));
    }
  };

  return (
    <div className="cms-field wide cms-images-editor">
      <span>{label}</span>
      {list.length === 0 && (
        <p className="cms-images-empty">
          هنوز عکس اضافه‌ای ثبت نشده. تصویر اصلی در فیلد «تصویر محصول» بالاست.
        </p>
      )}
      {list.map((item, idx) => (
        <div className="cms-image-row" key={idx}>
          {item.image_url ? (
            <img className="cms-image-row-thumb" src={item.image_url} alt="" />
          ) : (
            <span className="cms-image-row-thumb cms-image-row-thumb--empty">
              <Icon name="image" />
            </span>
          )}
          <div className="cms-image-row-fields">
            <input
              type="text"
              placeholder="URL تصویر"
              value={item.image_url || ""}
              onChange={(e) => update(idx, "image_url", e.target.value)}
            />
            <input
              type="text"
              placeholder="متن جایگزین (alt) — اختیاری"
              value={item.alt || ""}
              onChange={(e) => update(idx, "alt", e.target.value)}
            />
            <input
              type="file"
              accept="image/*"
              onChange={(e) => {
                const f = e.target.files?.[0];
                e.target.value = "";
                upload(idx, f);
              }}
            />
            {errors[idx] && <small className="cms-inline-error">{errors[idx]}</small>}
          </div>
          <button
            type="button"
            className="cms-outline danger"
            onClick={() => remove(idx)}
            title="حذف عکس"
          >
            <Icon name="delete" />
          </button>
        </div>
      ))}
      <button type="button" className="cms-outline" onClick={add}>
        <Icon name="add" /> افزودن عکس
      </button>
    </div>
  );
}