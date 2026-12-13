import { API_BASE_URL } from "./cmsApi.js";

const USER_KEY = "hypereto_user";

function readUser() {
  try {
    return JSON.parse(localStorage.getItem(USER_KEY) || "null");
  } catch {
    return null;
  }
}

function writeUser(user) {
  if (user) {
    localStorage.setItem(USER_KEY, JSON.stringify(user));
  } else {
    localStorage.removeItem(USER_KEY);
  }
}

export function clearSession() {
  writeUser(null);
}

// اگر چند درخواست هم‌زمان 401 بگیرند، فقط یک refresh زده می‌شود
let refreshInFlight = null;

async function refreshAccessToken(refreshToken) {
  if (refreshInFlight) return refreshInFlight;
  refreshInFlight = (async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/auth/token/refresh/`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ refresh: refreshToken }),
      });
      if (!response.ok) return null;
      const body = await response.json();
      return body.access || null;
    } catch {
      return null;
    } finally {
      refreshInFlight = null;
    }
  })();
  return refreshInFlight;
}

function syntheticResponse(status, detail) {
  return new Response(JSON.stringify({ detail }), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

/**
 * fetch با Authorization خودکار + تلاش برای refresh در صورت 401.
 * هدر X-Request-ID برای correlation با لاگ‌های بک‌اند ارسال می‌شود.
 */
export async function authFetch(path, options = {}) {
  const user = readUser();
  if (!user?.access) {
    return syntheticResponse(401, "برای دسترسی ابتدا وارد شوید.");
  }

  // یک شناسه برای کل چرخهٔ این درخواست (شامل retry پس از refresh)
  const requestId = crypto.randomUUID();

  const makeRequest = (token) => {
    const headers = { ...(options.headers || {}) };
    headers.Authorization = `Bearer ${token}`;
    if (!headers["X-Request-ID"]) headers["X-Request-ID"] = requestId;
    if (
      options.body &&
      !(options.body instanceof FormData) &&
      !headers["Content-Type"]
    ) {
      headers["Content-Type"] = "application/json";
    }
    return fetch(`${API_BASE_URL}/${path.replace(/^\//, "")}`, {
      ...options,
      headers,
    });
  };

  let response = await makeRequest(user.access);

  if (response.status === 401 && user.refresh) {
    const newAccess = await refreshAccessToken(user.refresh);

    if (!newAccess) {
      clearSession();
      window.dispatchEvent(new CustomEvent("hypereto:session-expired"));
      return syntheticResponse(
        401,
        "نشست شما منقضی شده است. لطفاً دوباره وارد شوید."
      );
    }

    writeUser({ ...user, access: newAccess });
    response = await makeRequest(newAccess);
  }

  return response;
}