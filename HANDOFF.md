# HANDOFF نهایی — فاز ۰ بسته شد ✅

این نسخهٔ کامل و به‌روز `HANDOFF.md` است. جایگزین کل فایل قبلی کن:

```markdown
# HANDOFF — هایپرتو (وضعیت پروژه در ۱۳ دسامبر ۲۰۲۶)

این فایل برای انتقال زمینه (context) به چت جدید AI است. اگر context چت قبلی پر شد،
این فایل را در پیام اول به AI جدید بده و بگو: «این handoff است، از فاز ۱ آیتم ۱ ادامه بده.»

---

## ۱. هدف پروژه

فروشگاه اینترنتی فارسی + پنل مدیریت (CMS). فاز ۰ **تکمیل شد**. هدف فاز ۱:
مقیاس‌پذیری زیرساخت تا چند میلیون کاربر فعال با معماری Modular Monolith.

**تصمیم مهم:** بازنویسی از صفر انجام نمی‌شود. بک‌اند موجود ریفکتور می‌شود، فرانت موجود پورت می‌شود،
UI و CSS دست نمی‌خورد (کاربر از ظاهر راضی است).

---

## ۲. Stack

**بک‌اند:**
- Python 3.12, Django 5.2, DRF 3.15, SimpleJWT
- MariaDB 11 (dev) / SQLite (fallback)
- Redis 7 (cache + throttle) — از روز اول
- PyMySQL, django-filter, django-cors-headers, python-dotenv

**فرانت:**
- React 18, Vite 6, Vazirmatn, lucide-react
- **react-router-dom ^6.28** (از آیتم ۵b)
- بدون axios (fetch + authFetch helper)

**محیط:** Windows 10, VSCode, PowerShell

---

## ۳. ساختار پروژه

D:\hypereto-new
├── HANDOFF.md
├── .gitignore
├── backend
│ ├── config
│ │ ├── settings.py
│ │ ├── test_settings.py
│ │ └── urls.py
│ ├── apps
│ │ ├── core\ (permissions, throttles, health, cms_summary)
│ │ ├── identity\ (cms_login, request_otp, verify_otp)
│ │ ├── catalog\ (Category, Product)
│ │ ├── content\ (BlogPost, ContentBlock, cms_media)
│ │ ├── commerce\ (Order, OrderItem)
│ │ ├── inventory\ (StockLevel, StockMovement)
│ │ ├── fulfillment\ (Shipment, DeliverySlot)
│ │ └── accounting\ (Account, JournalEntry, JournalLine)
│ ├── requirements.txt
│ └── manage.py
└── frontend
  └── src
    ├── pages\ (HomePage, ShopPage, ProfilePage, ...)
    ├── components\ (MaterialIcon, ProductCard, CartDrawer, ...)
    ├── storefront\ (StorefrontApp, CmsContext, CmsProvider)
    ├── cms\ (CmsApp, CmsPages)
    ├── authFetch.js
    ├── cmsApi.js
    ├── data.js
    ├── App.jsx, main.jsx
    └── styles.css, theme.css

---

## ۴. راه‌اندازی در محیط جدید

### پیش‌نیازها
- Python 3.12+, Node 18+, Redis (Docker یا Memurai), MariaDB 11 (یا SQLite)

### اجرا
```powershell
# Redis
docker run -d --name hypereto-redis -p 6379:6379 redis:7-alpine

# بک‌اند
cd D:\hypereto-new\backend
python -m venv venv
venv\Scripts\activate
pip install -r requirements.txt
python manage.py migrate
python manage.py createsuperuser
python manage.py runserver

# فرانت (ترمینال دیگر)
cd D:\hypereto-new\frontend
npm install
npm run dev
```

### تست (همیشه با test_settings)
```powershell
cd D:\hypereto-new\backend
Get-ChildItem -Path . -Recurse -Directory -Filter "__pycache__" | Remove-Item -Recurse -Force
python manage.py test --settings=config.test_settings -v 2
```

**قانون:** هرگز تست را بدون `--settings=config.test_settings` اجرا نکن.

---

## ۵. فاز ۰ — تکمیل شد ✅

| # | آیتم | وضعیت | یادداشت |
|---|---|---|---|
| ۱ | باگ refund | ✅ | select_for_update + StockMovement RETURN |
| ۲ | Rate limiting روی auth | ✅ | throttles.py + Redis |
| ۳ | رفع N+1 + financial_report | ✅ | prefetch_related + aggregate |
| ۴ | سفارش‌ها از localStorage به سرور | ✅ | ProfilePage از /orders/ |
| ۵a | Refresh token + auto-refresh | ✅ | authFetch.js + /auth/token/refresh/ |
| ۵b | URL routing با React Router | ✅ | react-router-dom@^6.28 — مسیر `/products/:id` (جمع) |
| ۶ | StoryModal fallback | ✅ | resolveStories(config) در data.js — CMS اولویت |
| P1-A | paginated fetch در getList | ✅ | همهٔ صفحات تا سقف ۲۰. فاز ۱: cursor pagination |
| P1-B | neutral fallback در fetchCmsProduct | ✅ | neutralProductFallback — بدون قرض‌گیری از دمو |

---

## ۶. نقشه راه فاز ۱ (مقیاس) — شروع

هدف فاز ۱: آماده‌سازی زیرساخت برای مقیاس واقعی بدون تغییر UI.

| # | آیتم | وضعیت | یادداشت |
|---|---|---|---|
| ۱ | Sentry + structured logging | ⬜ **بعدی** | پایهٔ observability — پیش‌نیاز همه |
| ۲ | Celery + Redis broker | ⬜ | email/SMS/report پس‌زمینه |
| ۳ | Cursor pagination | ⬜ | جایگزینی سقف ۲۰ صفحهٔ P1-A |
| ۴ | CDN برای media/static | ⬜ | S3/MinIO + CloudFront/ArvanCloud |
| ۵ | PgBouncer/ProxySQL | ⬜ | connection pooling |
| ۶ | Elasticsearch/Meilisearch | ⬜ | جداسازی Search/Discovery |

پس از فاز ۱ (فاز ۲ — بهینه‌سازی):
- Image optimization (WebP/AVIF)
- HTTP/2 push, preload critical assets
- Frontend code splitting + React.lazy
- Lighthouse audit + PWA (offline cart)
- Load testing (Locust/k6)

---

## ۷. قواعد طلایی (نقض نکن)

1. **UI و CSS پورت می‌شود، بازنویسی نمی‌شود.** `styles.css, theme.css, cms.css, operations.css` دست نمی‌خورند.
2. **هیچ کد production بدون تست.** هر اپ حداقل ۳ تست happy-path + ۱ تست خطا.
3. **هیچ view در DRF منطق کسب‌وکار ندارد.** منطق در services.py یا متد ViewSet.
4. **هیچ N+1 مجاز نیست.** `select_related/prefetch_related` در همهٔ ViewSetها.
5. **هیچ endpoint بدون rate-limit یا permission.**
6. **هر اپ فقط از طریق service layer با اپ دیگر حرف می‌زند** (به‌جز ForeignKey).
7. **کامنت و پیام خطا فارسی، نام‌های کد انگلیسی.**
8. **تست همیشه با `--settings=config.test_settings`.**
9. **بعد از هر تغییر، `__pycache__` را پاک کن** (مخصوصاً ویندوز).
10. **بعد از هر آیتم، commit بزن.**

---

## ۸. نکات فنی مهم (از فاز ۰)

- `@action` در DRF باید داخل بدنهٔ کلاس باشد، وگرنه router نمی‌بیند و URL 404 می‌دهد (بدون error).
- `patch.object(ThrottleClass, "get_rate")` در تست‌ها، نه `patch.object(ThrottleClass, "rate")`.
- `@throttle_classes([...])` باید زیر `@api_view` باشد.
- `select_for_update()` روی queryset با `prefetch_related` در MariaDB باگ می‌دهد — جدا بگیر.
- تست DB را از صفر می‌سازد → migration اعمال‌نشده در DB واقعی را نمی‌بیند.
- `TokenRefreshView` از `rest_framework_simplejwt.views` — بدنه `{"refresh": "..."}`.
- `authFetch`: ۴۰۱ → refresh → retry؛ شکست refresh → رویداد `hypereto:session-expired`.
- `getList` در `cmsApi.js` حالا paginated است (سقف ۲۰ صفحه). تغییر آینده = cursor pagination.
- `neutralProductFallback` در `cmsApi.js`: محصول تکی CMS با فیلد خالی، دمو را قرض نمی‌گیرد.
- `resolveStories(config)` در `data.js`: CMS اولویت، fallback فقط اگر `stories.length === 0`.

---

## ۹. باگ‌های شناخته‌شده باقی‌مانده

### P2 (کم‌اهمیت)
- **CMS ۱۴ endpoint بدون فیلتر در هر load:** `allRows` تا `page=100`. در فاز ۱ با cursor و lazy load حل می‌شود.
- **localStorage همچنان برای سبد خرید:** در فاز ۱ یا ۲ به سرور منتقل می‌شود.
- **ProductRoute ممکن است flash بزند:** اول `products.find()` (لیست با fallback index)، بعد `fetchCmsProduct`. روی LAN نامحسوس. روی سرور دور، <۵۰۰ms. اگر درد شد: `products.find()` را skip کن و مستقیم `fetchCmsProduct`.

### P1
هیچ. همه حل شدند.

### P0
هیچ. همه حل شدند.

---

## ۱۰. تست‌ها (وضعیت فعلی)

- `apps/commerce/tests.py`: ۷ تست
- `apps/identity/tests.py`: ۷ تست
- `apps/catalog/tests.py`: ۶ تست
- `apps/accounting/tests.py`: ۲ تست
- **مجموع: ۲۲ تست — همه pass**

فرانت: تست خودکار ندارد (فاز ۰ — تست دستی). فاز ۱/۲: افزودن Vitest.

---

## ۱۱. دستور ادامه در چت جدید

> «این handoff است. فاز ۰ کامل است. از فاز ۱ آیتم ۱ (Sentry + structured logging) ادامه بده.
> قواعد طلایی بخش ۷ را رعایت کن. قبل از هر کد، تحلیل کوتاه بده و صبر کن تأیید کنم.»
```

---

## حالا — شروع فاز ۱، آیتم ۱: Sentry + Structured Logging

### تحلیل کوتاه قبل از پلن دقیق

**هدف:** در فاز ۰ هیچ observability نداشتیم — اگر در production خطا رخ دهد، فقط `console`/`traceback` داریم. Sentry لاگ متمرکز + alerting می‌دهد؛ structured logging (JSON) امکان جستجو و correlation با Sentry event id را فراهم می‌کند.

**دامنهٔ تغییر (پیش‌بینی):**

| فایل | تغییر |
|---|---|
| `backend/requirements.txt` | + `sentry-sdk[django]`, `structlog` (یا `python-json-logger`) |
| `backend/config/settings.py` | init Sentry + LOGGING dict با JSON formatter |
| `backend/.env` | + `SENTRY_DSN=` (اختیاری — اگر خالی، Sentry نصب نمی‌شود ولی کد سالم می‌ماند) |
| `backend/config/test_settings.py` | خاموش کردن Sentry در تست (`SENTRY_DSN=""`, `SENTRY_ENVIRONMENT="test"`) |
| `frontend/package.json` | + `@sentry/react` |
| `frontend/src/main.jsx` | init Sentry (اگر `VITE_SENTRY_DSN` تنظیم باشد) |
| `frontend/.env` | + `VITE_SENTRY_DSN=` (اختیاری) |

**تصمیمات کلیدی که باید تأیید کنی:**

1. **Structlog یا python-json-logger؟**
   - پیشنهاد من: **structlog** — API بهتر، contextvars برای correlation id، در سطح production استاندارد.
   - جایگزین: python-json-logger (سبک‌تر، بدون وابستگی).

2. **Sentry SaaS یا self-hosted؟**
   - پیشنهاد من: **SaaS (sentry.io)** — فاز ۰/۱. self-hosted خیلی سنگین است.
   - DSN اختیاری → اگر تنظیم نشد، no-op (برای dev/test).

3. **Correlation ID بین بک و فرانت؟**
   - بک: middleware کوچک که `X-Request-ID` را تولید/می‌خواند و در `structlog.contextvars` می‌گذارد.
   - فرانت: `authFetch`/`fetch` هم همین header را بفرستد.
   - **این یک آیتم جدا (۱b) می‌شود** اگر بخواهی — پیشنهاد من: در همین آیتم ۱، چون بدون correlation، structured logging نصف ارزشش را دارد.

4. **Log rotation و حجم؟** — Sentry خودش مدیریت می‌کند. `console` log به stdout (برای Docker/K8s) می‌رود. هیچ فایل لاگ محلی در production.

5. **PII scrubbing:** Sentry به‌طور پیش‌فرض password/token scrubbing دارد. اضافه: `send_default_pii=False` + filter روی `order.address_snapshot`, `user.identifier` (phone/email).

**لازم است این ۲ فایل را قبل از پلن نهایی ببینم:**

1. `backend/config/settings.py` (بخش LOGGING و MIDDLEWARE — اگر دارد)
2. `backend/config/test_settings.py`

بعد از دیدن، **پلن diff-level** می‌دهم و بدون کد منتظر تأیید می‌مانم.

**سؤال‌های بالا (۱–۵) را هم تأیید یا رد کن تا هم‌زمان با فایل‌ها پیش برویم.**