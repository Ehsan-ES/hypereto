## HANDOFF کامل به‌روزشده — کپی کن و جایگزین کن

```markdown
# HANDOFF — هایپرتو (وضعیت پروژه در ۱۹ دسامبر ۲۰۲۶)

این فایل برای انتقال context به چت جدید AI است. اگر context چت قبلی پر شد،
این فایل را در پیام اول به AI جدید بده و بگو:
«این handoff است، از فاز ۱ آیتم ۶ (PgBouncer/ProxySQL) ادامه بده.»
(یا هر تصمیم دیگری که کاربر بگیرد)

---

## ۱. هدف پروژه

فروشگاه اینترنتی فارسی + پنل مدیریت (CMS). فاز ۰ تکمیل شد. فاز ۱ در حال انجام:
observability، celery، cursor pagination، **بازطراحی HomePage v2 + بخش حراج** — همه ✅.

**تصمیم مهم:** بازنویسی از صفر انجام نمی‌شود. بک‌اند ریفکتور، فرانت پورت.
UI/CSS بقیه صفحات دست‌نخورده است؛ فقط HomePage بازطراحی شد (`home-v2.css` جدید).

**تصمیم CDN:** کاربر گفت **CDN لازم ندارم** — media لوکال می‌مونه (`MEDIA_ROOT=BASE_DIR/media` + `cms_media` view). در production (DEBUG=False) باید `django.conf.urls.static` را با nginx/serving جایگزین کرد (یادداشت deployment، فعلاً ربطی به کد ندارد).

---

## ۲. Stack

**بک‌اند:**
- Python 3.12, Django 5.2, DRF 3.15, SimpleJWT
- MariaDB 11 (dev) / SQLite (fallback)
- Redis 7 (cache db/1, celery broker db/2, celery result db/3)
- Celery 5.4 + Redis broker
- sentry-sdk[django] + django-structlog
- PyMySQL, django-filter, django-cors-headers, python-dotenv

**فرانت:**
- React 18, Vite 6, Vazirmatn Variable, lucide-react
- react-router-dom ^6.30
- @sentry/react ^8.55
- **react-multi-date-picker ^4.5** (تقویم شمسی در CMS — جدید)
- بدون axios (fetch + authFetch + X-Request-ID)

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
│ │ ├── celery.py
│ │ ├── __init__.py
│ │ └── urls.py
│ ├── apps
│ │ ├── core\ (permissions, throttles, health, cms_summary, middleware.py, tasks.py)
│ │ ├── identity\ (cms_login, request_otp, verify_otp) — OTP mock
│ │ ├── catalog\ (Category.parent، Product.brand، ProductCursorPagination، filterset_fields=[category, is_featured, brand])
│ │ ├── content\ (BlogPost, ContentBlock JSONField — homepage-config)
│ │ ├── commerce\ (Order, OrderItem)
│ │ ├── inventory\ (StockLevel, StockMovement)
│ │ ├── fulfillment\ (Shipment, DeliverySlot)
│ │ └── accounting\ (Account, JournalEntry, JournalLine)
│ ├── requirements.txt
│ └── manage.py
└── frontend
  └── src
    ├── pages\ (HomePage, ShopPage, BlogPage, CheckoutPage, ProfilePage, InfoPage, ProductPage)
    ├── components\ (MaterialIcon, ProductCard, CartDrawer, SiteHeader, SiteNavbar, SiteFooter, QuantityButton, SectionHeading, ProductDetailModal, LoginModal, StoryModal)
    ├── storefront\ (StorefrontApp, CmsContext, CmsProvider)
    ├── cms\ (CmsApp, CmsPages, cms.css, operations.css)
    ├── authFetch.js
    ├── cmsApi.js
    ├── data.js
    ├── App.jsx, main.jsx (Sentry + BrowserRouter + ErrorBoundary + home-v2.css import)
    ├── styles.css, theme.css
    └── home-v2.css (جدید — HomePage v2, Mega Menu, Navbar tree, ShopPage scroll, Card consistency)

---

## ۴. راه‌اندازی

### پیش‌نیازها
- Python 3.12+, Node 18+, Redis (Docker), MariaDB 11 (یا SQLite)

### اجرا
```powershell
# Redis
docker start hypereto-redis

# بک‌اند
cd D:\hypereto-new\backend
venv\Scripts\activate
python manage.py migrate
python manage.py runserver

# worker (ویندوز نیاز به --pool=solo)
celery -A config worker -l info --pool=solo

# فرانت
cd D:\hypereto-new\frontend
npm run dev
```

### تست
```powershell
cd D:\hypereto-new\backend
Get-ChildItem -Path . -Recurse -Directory -Filter "__pycache__" | Remove-Item -Recurse -Force
python manage.py test --settings=config.test_settings -v 2
```

**قانون:** هرگز تست را بدون `--settings=config.test_settings` اجرا نکن.

---

## ۵. فاز ۰ — تکمیل شد ✅

| # | آیتم | وضعیت |
|---|---|---|
| ۱ | باگ refund | ✅ |
| ۲ | Rate limiting روی auth | ✅ |
| ۳ | رفع N+1 + financial_report | ✅ |
| ۴ | سفارش‌ها از localStorage به سرور | ✅ |
| ۵a | Refresh token + auto-refresh | ✅ |
| ۵b | URL routing با React Router | ✅ |
| ۶ | StoryModal fallback (resolveStories) | ✅ |
| P1-A | paginated fetch در getList | ✅ |
| P1-B | neutral fallback در fetchCmsProduct | ✅ |

---

## ۶. فاز ۱ (مقیاس) — در حال انجام

| # | آیتم | وضعیت | یادداشت |
|---|---|---|---|
| ۱ | Sentry + structlog + X-Request-ID | ✅ | sentry-sdk + django-structlog + middleware RequestID + ErrorBoundary فرانت |
| ۲ | Celery + Redis broker | ✅ | broker db/2، result db/3، eager در تست، debug_task |
| ۳ | Cursor pagination | ✅ | ordering=`-id`. staff→PageNumber. سقف ۲۰ صفحه در getList |
| ۴ | **بازطراحی HomePage v2 + بخش حراج** | ✅ | جزئیات در بخش ۱۲ |
| ۵ | CDN | ⏭️ **skip توسط کاربر** | media لوکال می‌مونه |
| ۶ | **PgBouncer/ProxySQL** | ⬜ **بعدی** | connection pooling |
| ۷ | Elasticsearch/Meilisearch | ⬜ | جداسازی Search/Discovery |

### کارهای اضافی این جلسه (فراتر از آیتم ۴):

- **CMS fixها** (بخشی از آیتم ۴ — همراه با HomePage v2):
  - parent category در جدول نمایش داده شد + fix wiring CategoriesPage
  - تخفیف داینامیک (none / percent / manual) + preview زنده
  - تقویم شمسی (`react-multi-date-picker` + `portal` + `editable={false}`)
  - فیلد `stock_quantity` (موجودی انبار) با محاسبهٔ نهایی
  - برچسب‌های واضح‌تر (SKU، واحد فروش، قیمت اصلی)
- **Navbar Mega Menu** (Digikala-style):
  - هاور «محصولات» → منوی بزرگ هم‌عرض container زیر navbar
  - ستون راست root ها، پنل چپ زیردسته‌ها با ۶ محصول هرکدام
  - یا اگر زیردسته ندارد → گرید محصولات مستقیم
- **کارت محصول هم‌قد** — single-price برای بدون تخفیف، badge فقط اگر `discount > 0`
- **ProductDetailModal** همان منطق single-price

---

## ۷. قواعد طلایی (نقض نکن)

1. **UI و CSS بقیه صفحات دست نمی‌خورد.** فقط HomePage بازطراحی شد.
2. **هیچ کد production بدون تست.** هر اپ حداقل ۳ تست happy + ۱ خطا.
3. **هیچ view در DRF منطق کسب‌وکار ندارد.** (services.py یا متد ViewSet)
4. **هیچ N+1 مجاز نیست.** select_related/prefetch_related در همه ViewSetها.
5. **هیچ endpoint بدون rate-limit یا permission.**
6. **هر اپ فقط از طریق service layer با اپ دیگر حرف می‌زند.**
7. **کامنت و پیام خطا فارسی، نام‌های کد انگلیسی.**
8. **تست همیشه با `--settings=config.test_settings`.**
9. **بعد از هر تغییر، `__pycache__` را پاک کن.**
10. **بعد از هر آیتم، commit بزن.**

---

## ۸. نکات فنی مهم

### بک‌اند:
- `@action` در DRF باید داخل بدنه کلاس باشد.
- `patch.object(ThrottleClass, "get_rate")` در تست‌ها.
- `select_for_update()` روی queryset با `prefetch_related` در MariaDB باگ می‌دهد.
- `TokenRefreshView` از `rest_framework_simplejwt.views`.
- **Cursor pagination:** `ordering = "-id"`؛ staff همچنان `PageNumberPagination` با `count`.
- **Sentry:** `before_send` PII scrubber؛ `send_default_pii=False`؛ `SENTRY_DSN` اختیاری.
- **Celery:** `CELERY_TASK_ALWAYS_EAGER=True` در تست، `broker_url=memory://`؛ ویندوز `--pool=solo`.
- **X-Request-ID:** `RequestIDMiddleware` در `apps/core/middleware.py`.
- **`ProductViewSet.filterset_fields = ["category", "is_featured", "brand"]`** — از قبل بود.
- **`update_stock_quantity`:** `if quantity in (None, ""):` (fix اخیر) — اگر CMS موجودی را خالی بگذارد، `int("")` خطا نمی‌دهد.
- **`CategoryViewSet.perform_create`** — اگر `parent` falsy باشد، حذف می‌شود (جلوگیری از self-parent).

### فرانت:
- `authFetch`: 401 → refresh → retry؛ شکست → `hypereto:session-expired`.
- `getList` در `cmsApi.js` paginated (سقف ۲۰ صفحه).
- `normalizeProduct`: `categoryId: item.category`, `brand: item.brand || ""` (بدون fallback demo).
- `normalizeCategory`: `parentId: item.parent ?? null`.
- **HeroCarousel v2** (`HomePage.jsx`):
  - **کاملاً self-contained inline styles** — بدون CSS کلاس (`.hero-carousel*` در `home-v2.css` ممکن است هنوز باشد = legacy، cleanup candidate).
  - `containerWidth` با `ResizeObserver` اندازه‌گیری می‌شود (`getBoundingClientRect().width`).
  - `slideW = containerWidth * (isMobile ? 0.85 : 0.5)`, `gap = 16`, `step = slideW + gap`.
  - `transform: translateX(-shift)` + `transition: transform 0.5s cubic-bezier(0.22, 1, 0.36, 1)`.
  - ۲ clone در هر سر (`[...slides.slice(-2), ...slides, ...slides.slice(0, 2)]`) — حلقه بی‌پایان.
  - Wrap: بعد از `index >= count` → `noTransition=true` و `index = index - count` → snap بی‌صدا.
  - Pointer drag: `pointerdown/move/up` روی `window`, threshold = `Math.max(50, containerWidth * 0.08)`.
  - Dots داخل active slide (`isActive && isMulti` — فقط روی اسلاید فعال رندر می‌شود). موبایل: 4px، دسکتاپ: 6px؛ active: 10/16px.
  - Debug log یک‌بار در mount: `[HeroCarousel] mounted: { containerWidth, slideW, count, isMulti }`.
- **`HomePage` v2 ساختار:**
  1. Hero #1 (از `config.heroSlides`)
  2. DealRailV2 (`variant="deal"`, `dealProductIds`, `railSeconds`, id="offers")
  3. CategoryTilesRow (`categories` — همه root + child)
  4. Hero #2 (از `config.heroSlides2` — اگر خالی بود، fallback به `heroSlides`)
  5. DealRailV2 (`variant="sale"`, `saleProductIds`, `saleSeconds`)
- **`HomePage` props:** فقط `changeCart, cart, setSelectedProduct, setQuickViewProduct`. `openPage`, `setActiveStoryIndex` حذف شدند.
- **`normalizeSlides(raw)`:** فیلتر `image.trim().length > 0` (اسلاید بدون تصویر حذف). Fallback به `fallbackHeroSlides`.
- **`CategoryTilesRow`:** flex-wrap، همه `categories` (نه فیلتر root). هر کارت: `category.image` → img، وگرنه `MaterialIcon(category.iconName)`. موبایل: ۴ در هر ردیف (`calc(25% - 6px)`).
- **`DealRailV2`:** تایمر قرمز + pulse (`@keyframes pulse-red`). دو variant: `deal` (قرمز) و `sale` (نارنجی #f59e0b). تایمر: `CountdownTimer` با localStorage.
- **Mega Menu** (`SiteNavbar.jsx`):
  - فقط روی آیتم label === "محصولات" فعال (اگر navItems از CMS عوض شود و label عوض، mega menu اعمال نمی‌شود → normal button).
  - `.nav-inner { position: relative }` (اضافه شد به home-v2.css) + `.nav-dropdown.mega-menu-wrapper { position: static }` → `.mega-menu` (position: absolute; top: 100%; left: 0; right: 0) = **هم‌عرض container**.
  - Left column: roots با `onMouseEnter={setActiveRootId(root.id)}`؛ default: `roots[0]`.
  - Right panel: `subs.length > 0` → گرید زیردسته‌ها با ۶ محصول هرکدام؛ `subs.length === 0` → گرید محصولات مستقیم (تا ۱۲).
  - `productsIn(cat)` = `products.filter(p => p.category === cat.name || p.categoryId === cat.id)`.
- **`ProductCard.jsx`:** `old-price` فقط اگر `product.oldPrice > product.price`؛ badge فقط اگر `product.discount > 0`. CSS: `.product-card { height: 100%; display: flex; flex-direction: column }` + `.product-info { flex: 1; display: flex; flex-direction: column }` + `.product-card-actions { margin-top: auto }` + `.product-prices { min-height: 42px }`.
- **`ProductDetailModal.jsx`:** همان منطق single-price.
- **CMS (`CmsPages.jsx`):**
  - `heroSlides` tab: `{ image, alt, brand }` — کلیک → `/shop?brand=<brand>` (اگر brand خالی → `/shop`).
  - `heroSlides2` tab (جدید): مستقل — اگر خالی، HomePage از `heroSlides` استفاده می‌کند.
  - `OfferEditor`: `dealProductIds` + `saleProductIds` + timers `heroSeconds, railSeconds, saleSeconds`. `flashProductId, dealSeconds, flashSeconds, featuredSeconds` حذف شدند.
  - `schemas.products.fields`: فیلدها با placeholder clearer، `discount_starts_at/ends_at` نوع `jalali_datetime`، `stock_quantity` اضافه.
  - `discount_mode` (none/percent/manual) → فیلدهای داینامیک + preview:
    - `percent`: قیمت اصلی × (100−درصد)/100 → price، compare_at_price = قیمت اصلی
    - `manual`: sale_price (< price اصلی) → price = sale_price، compare_at_price = price اصلی
    - `none`: price = قیمت اصلی، compare_at_price = null
  - `EditModal`: dynamic filter بر اساس `discount_mode` — فقط فیلدهای مربوطه نمایش داده می‌شوند. backdrop-click حالا `e.target === e.currentTarget` (بدون `stopPropagation` روی form) — تا DatePicker portal کار کند.
  - `EditorField` Jalali: `<DatePicker portal editable={false} calendar={persian} locale={persian_fa} format="YYYY/MM/DD" ...>`.
  - `CategoriesPage`: باید `categories` prop پاس بگیرد (`<CategoriesPage items={data.categories} categories={data.categories} ...>`) — در `CmsApp.jsx` هم fallback `categories={props.categories || props.items}` گذاشته شد.
  - جدول Categories: ستون دوم = نام parent (جستجو در `safeCategories` بر اساس `item.parent` id) یا `—`.
  - `EditorField` برای `category`: `categoryOptions.filter(c => !record?.id || c.id !== record.id)` (self-parent ممنوع).
  - فیلد `unit` برچسب: «مقدار / وزن / حجم هر بسته» (قبلاً «واحد فروش» گیج‌کننده).
  - فیلد `sku` برچسب: «کد محصول (SKU)» + placeholder `مثال: MILK-001 — کد یکتا برای انبارداری`.
  - فیلد `price` برچسب: «قیمت اصلی (قبل از تخفیف)».
  - فیلد `cost_price`: «قیمت خرید (اختیاری)».
- **`StorefrontApp.jsx`:** `<HomePage>` فقط propهای `changeCart, cart, setSelectedProduct, setQuickViewProduct`. `StoryModal` هنوز mount (با `resolveStories` — کلید `stories` در CMS حفظ شد ولی HomePage دیگر دکمه‌اش را نمی‌سازد).

---

## ۹. باگ‌های باقی‌مانده

### P2
- CMS ۱۴ endpoint بدون فیلتر در هر load (allRows تا page=100) — performance (فاز ۲: lazy load).
- localStorage همچنان برای سبد خرید (فاز ۲).
- ProductRoute ممکن است flash بزند (اول `products.find()` بعد `fetchCmsProduct`).
- **Legacy hero slides:** اسلایدهای قدیمی با ساختار `{ title, desc, tag, button, bg, image }` در `normalizeSlides` به `{ image, alt: title, brand: "" }` تبدیل می‌شوند → کلیک به `/shop` (نه برند). برای فعال شدن `/shop?brand=X`، باید در CMS هر بنر re-edit شود و `brand` پر شود.
- **hero carousel CSS legacy:** کلاس‌های `.hero-carousel*` در `home-v2.css` هنوز هستند ولی استفاده نمی‌شوند (HeroCarousel inline styled). cleanup candidate.
- **`home-v2.css` هم‌زیستی با legacy `styles.css`/`theme.css`:** استایل‌های `.hero-grid`, `.hero-slide`, `.flash-card`, `.stories-*`, `.featured-*`, `.deal-rail*` (نه `.deal-rail-v2*`) هنوز در CSS هستند ولی HomePage v2 استفاده نمی‌کند. دست‌نخورده (طبق قاعده ۱).
- **`media` در production:** الان لوکال است، در `DEBUG=False` باید nginx/serving جایگزین شود (deployment concern، نه کد).
- **Mega menu وابسته به label «محصولات»** در `navItems` (اگر کاربر در CMS label را عوض کند، mega menu از کار می‌افتد — باید آیتم با `route === "shop"` یا `icon === "category"` شناسایی شود. fix کوچک در آینده).

### P1 / P0
هیچ. همه حل شدند.

---

## ۱۰. تست‌ها

- `apps/commerce/tests.py`: ۷ تست
- `apps/identity/tests.py`: ۷ تست
- `apps/catalog/tests.py`: ۱۰ تست
- `apps/accounting/tests.py`: ۲ تست
- `apps/core/tests_celery.py`: ۳ تست
- **مجموع: ۲۹ تست — همه pass** (بعد از fix `update_stock_quantity` هم pass).

فرانت: تست خودکار ندارد. فاز ۲: Vitest.

---

## ۱۱. دستور ادامه در چت جدید

> «این handoff است. فاز ۱ آیتم ۴ (HomePage v2 + بخش حراج) + CMS fixها + Navbar Mega Menu تمام شد. CDN به تصمیم کاربر skip شد. از فاز ۱ آیتم ۶ (PgBouncer/ProxySQL) ادامه بده — یا اگر کاربر تصمیم دیگری گرفت (مثلاً پالیش CMS / باگ‌های P2)، همان را انجام بده.
> قواعد طلایی بخش ۷ را رعایت کن. قبل از هر کد، تحلیل کوتاه بده و صبر کن تأیید کنم.»

---

## ۱۲. آیتم بعدی — فاز ۱ آیتم ۶ (PgBouncer/ProxySQL)

### هدف:
کاهش overhead اتصالات به DB در بار بالا با connection pooling.

### وضعیت فعلی:
- MariaDB 11 (dev) / SQLite (fallback)
- `DATABASES["default"]` مستقیم به DB (بدون pool)
- Django `CONN_MAX_AGE = 0` (پیش‌فرض) — هر request یک اتصال جدید

### تصمیمات لازم قبل از شروع (سؤال از کاربر):
1. **PgBouncer یا ProxySQL؟** — برای MariaDB، ProxySQL مناسب‌تر است. PgBouncer فقط PostgreSQL.
2. **Deploy می‌شود یا فقط dev/تست؟** — در dev نیازی نیست، در production مهم است.
3. **CONN_MAX_AGE افزایش پیدا کند؟** (default: 60s یا 600s) — یا pool در سطح DB.
4. **Docker یا bare metal؟**

### پیشنهاد:
برای MariaDB → **ProxySQL** (یا `HAProxy` + pooling). یا در سطح Django: `CONN_MAX_AGE = 60` + `OPTIONS: {"connect_timeout": 5}` (ساده‌ترین راه، بدون افزودن سرویس).

### تغییرات پیش‌بینی‌شده (بستگی به تصمیم کاربر):
- `config/settings.py`: `CONN_MAX_AGE`, `CONN_HEALTH_CHECKS`, `OPTIONS`
- `docker-compose.yml` (اگر ProxySQL): سرویس جدید + مسیر DB از `127.0.0.1:3306` → `127.0.0.1:6033`
- `.env`: `DB_PORT=6033` (ProxySQL port) یا `DB_PORT=3306` (بدون Proxy)
- تست: بدون تغییر (SQLite در `test_settings`)

---

## ۱۳. فایل‌های تغییرکرده در این جلسه (فاز ۱ آیتم ۴ + CMS + Navbar)

### بک‌اند:
- `backend/apps/catalog/views.py` — `update_stock_quantity` handles `""`

### فرانت:
- `frontend/src/pages/HomePage.jsx` — بازنویسی کامل
- `frontend/src/home-v2.css` — کامل
- `frontend/src/cms/CmsPages.jsx` — تغییرات متعدد (schema, dynamic discount, jalali, heroSlides2, OfferEditor)
- `frontend/src/cms/CmsApp.jsx` — `CategoriesPage` prop `categories`
- `frontend/src/components/SiteNavbar.jsx` — mega menu
- `frontend/src/components/ProductCard.jsx` — single-price
- `frontend/src/components/ProductDetailModal.jsx` — single-price
- `frontend/src/storefront/StorefrontApp.jsx` — حذف propهای HomePage
- `frontend/src/data.js` — `fallbackHeroSlides` اضافه شد
- `frontend/src/main.jsx` — `import "./home-v2.css"` (از قبل بود)
- `frontend/src/package.json` — `react-multi-date-picker` (از قبل بود)

### package.json:
- `react-multi-date-picker ^4.5.2` — از قبل نصب بود، الان استفاده می‌شود.
```

---
