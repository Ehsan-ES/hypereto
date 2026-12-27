import { authFetch } from "./authFetch.js";

async function parse(response) {
  const text = await response.text();
  let body = {};
  try { body = text ? JSON.parse(text) : {}; } catch { body = { detail: text }; }
  if (!response.ok) {
    const message =
      body.detail ||
      (Array.isArray(body) ? "" : Object.values(body).flat().join(" ")) ||
      `خطا (${response.status})`;
    throw new Error(message);
  }
  return body;
}

export async function updateMe(payload) {
  const response = await authFetch("auth/me/", {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
  return parse(response);
}

export async function fetchAddresses() {
  const response = await authFetch("addresses/");
  const body = await parse(response);
  return Array.isArray(body) ? body : body.results || [];
}

export async function createAddress(payload) {
  const response = await authFetch("addresses/", {
    method: "POST",
    body: JSON.stringify(payload),
  });
  return parse(response);
}

export async function updateAddress(id, payload) {
  const response = await authFetch(`addresses/${id}/`, {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
  return parse(response);
}

export async function deleteAddress(id) {
  const response = await authFetch(`addresses/${id}/`, { method: "DELETE" });
  if (!response.ok && response.status !== 204) {
    return parse(response);  // پرتاب خطا
  }
  return null;
}

export async function setDefaultAddress(id) {
  const response = await authFetch(`addresses/${id}/set-default/`, { method: "POST" });
  return parse(response);
}

/** سازگاری با sessionهای قدیمی (nested user.user) و جدید (flattened). */
export function getUserProfile(user) {
  if (!user) return {};
  if ("phone_number" in user) return user;
  return user.user || {};
}

export function isValidPhone(value) {
  return /^09\d{9}$/.test((value || "").trim());
}

export function formatAddress(addr) {
  if (!addr) return "";
  const parts = [addr.province, addr.city, addr.address].filter(Boolean);
  if (addr.house_no) parts.push(`پلاک ${addr.house_no}`);
  if (addr.unit) parts.push(`واحد ${addr.unit}`);
  return parts.join("، ");
}