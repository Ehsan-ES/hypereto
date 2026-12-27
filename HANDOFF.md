# ۱) HANDOFF به‌روزشده (آمادهٔ جایگزینی)

```markdown
# HANDOFF — هایپرتو (وضعیت پروژه در ۲۶ دسامبر ۲۰۲۶)

این فایل برای انتقال context به چت جدید AI است. اگر context چت قبلی پر شد،
این فایل را در پیام اول به AI جدید بده و بگو:
«این handoff است. تا اینجا کار کردیم. [تصمیم بعدی] را ادامه بده.»

---

## ۱. هدف پروژه

فروشگاه اینترنتی فارسی + پنل مدیریت (CMS).
- **فاز ۰:** تکمیل ✅
- **فاز ۱ (مقیاس):** تکمیل ✅ (به‌جز PgBouncer/Meilisearch که هنوز باز است)
- **فاز ۲ (انبار/خروجی‌ها/عملیات گروهی):** تکمیل ✅
- **فاز ۳ (چند عکس محصول + گالری + قالب Excel با dropdown دسته):** ⬜ بعدی

**تصمیم مهم:** بازنویسی از صفر انجام نمی‌شود. بک‌اند ریفکتور، فرانت پورت.

**تصمیم CDN:** skip شد — media لوکال می‌ماند (`MEDIA_ROOT=BASE_DIR/media`).
در production (`DEBUG=False`) باید nginx/serving جایگزین شود (deployment concern).

---

## ۲. Stack

**بک‌اند:**
- Python 3.12, Django 5.2, DRF 3.15, SimpleJWT
- MariaDB 11 (dev) / SQLite (fallback)
- Redis 7 (cache db/1, celery broker db/2, celery result db/3)
- Celery 5.4 + Redis broker
- sentry-sdk[django] + django-structlog
- PyMySQL, django-filter, django-cors-headers, python-dotenv
- **openpyxl** (خواندن/نوشتن Excel — import و export)
- **jdatetime** (تبدیل تاریخ شمسی در import)

**فرانت:**
- React 18, Vite 6, Vazirmatn Variable, lucide-react
- react-router-dom ^6.30
- @sentry/react ^8.55
- react-multi-date-picker ^4.5 (تقویم شمسی)
- بدون axios (fetch + authFetch + X-Request-ID)

**محیط:** Windows 10, VSCode, PowerShell

---

## ۳. ساختار پروژه (تغییرات کلیدی)

```
D:\hypereto-new
├── HANDOFF.md
├── backend
│ ├── config
│ │ ├── settings.py (HasRole default, throttle rates incl product_import, CORS, Celery, Sentry)
│ │ ├── test_settings.py
│ │ ├── celery.py
│ │ └── urls.py
│ ├── apps
│ │ ├── core
│ │ │ ├── roles.py
│ │ │ ├── permissions.py (HasRole, IsSuperAdmin, IsOrderManagerOrSuper, has_any_role)
│ │ │ ├── admin.py (CustomUserAdmin — UnicodeUsernameValidator حذف)
│ │ │ ├── middleware.py (RequestIDMiddleware)
│ │ │ ├── views.py (health, cms_summary)
│ │ │ ├── tasks.py (debug_task)
│ │ │ ├── export.py  ← NEW: build_workbook + workbook_http_response
│ │ │ └── migrations/0001_roles.py
│ │ ├── identity
│ │ │ ├── models.py (CustomerProfile)
│ │ │ ├── serializers.py (CmsUserSerializer multi-role, CustomerSerializer)
│ │ │ └── views.py (cms_login, request_otp, verify_otp, customer_register, customer_login, me, CmsUserViewSet, CustomerViewSet)
│ │ ├── catalog
│ │ │ ├── models.py (Category, Product + Product.reorder_point property)
│ │ │ ├── serializers.py (ProductSerializer شامل reorder_point read-only)
│ │ │ ├── views.py (CategoryViewSet + ProductViewSet:
│ │ │ │   required_roles, filterset_fields, cursor pagination, update_stock_quantity با reorder_point,
│ │ │ │   destroy با ProtectedError, @action import/import-template/export/bulk-deactivate)
│ │ │ ├── services.py  ← NEW: import_products_from_zip, build_import_template, SKU, parse helpers
│ │ │ ├── throttles.py ← NEW: ProductImportThrottle (scope=product_import, 5/min)
│ │ │ └── tests.py (import, delete protection, reorder_point, export, bulk-deactivate, cursor, brand filter)
│ │ ├── content (ContentBlock, BlogPost + cms_media/cms_media_delete/cms_media_bulk_delete)
│ │ ├── commerce (Order, OrderItem + OrderViewSet @action export)
│ │ ├── inventory (StockLevel, StockMovement + @action summary, low-stock, low-stock/export)
│ │ ├── fulfillment (Shipment, DeliverySlot)
│ │ └── accounting (Account, JournalEntry, JournalLine)
│ ├── requirements.txt (شامل openpyxl, jdatetime)
│ └── manage.py
└── frontend
  └── src
    ├── pages (HomePage, ShopPage, BlogPage, CheckoutPage, ProfilePage, InfoPage, ProductPage)
    ├── components (MaterialIcon, ProductCard, CartDrawer, SiteHeader, SiteNavbar, SiteFooter,
    │               QuantityButton, SectionHeading, ProductDetailModal, LoginModal, StoryModal)
    ├── storefront (StorefrontApp, CmsContext, CmsProvider)
    ├── cms
    │ ├── CmsApp.jsx (role-based menu, sessionStorage page, stockLevels از load حذف شد)
    │ ├── CmsPages.jsx (Resource + EditModal + ImportProductsButton + ExportExcelButton +
    │ │                 LowStockModal + InventoryPage paginated + UsersPage + CustomersPage +
    │ │                 MediaPage + HomeEditor + OrdersPage ...)
    │ ├── cms.css (pagination, rp-edit, stat-button, row-selected, import report, ...)
    │ └── operations.css
    ├── authFetch.js
    ├── cmsApi.js (normalizeCategory با sortOrder + sort categories)
    ├── data.js
    ├── App.jsx, main.jsx
    ├── styles.css, theme.css
    └── home-v2.css (DealRailV2 با direction:ltr viewport, CategoryTilesRow Grid full-width)
```

---

## ۴. راه‌اندازی

### پیش‌نیازها
Python 3.12+, Node 18+, Redis (Docker), MariaDB 11 (یا SQLite)

### اجرا
```powershell
# Redis
docker start hypereto-redis

# بک‌اند
cd D:\hypereto-new\backend
venv\Scripts\activate
pip install -r requirements.txt
python manage.py migrate
python manage.py runserver

# worker
celery -A config worker -l info --pool=solo

# فرانت
cd D:\hypereto-new\frontend
npm run dev
```

### تست
```powershell
cd D:\hypereto-new\backend
venv\Scripts\activate
Get-ChildItem -Path . -Recurse -Directory -Filter "__pycache__" | Remove-Item -Recurse -Force
python manage.py test --settings=config.test_settings -v 2
```

**قانون:** هرگز تست را بدون `--settings=config.test_settings` اجرا نکن.
**نکته مهم تست‌ها:** کاربران staff در تست‌ها باید `is_superuser=True` هم داشته باشند
(چون `HasRole` برای نوشتن، عضویت در گروه `required_roles` را چک می‌کند).

### ساختار نقش‌ها (بعد از migrate)
```python
from django.contrib.auth import get_user_model
from django.contrib.auth.models import Group
User = get_user_model()
admin = User.objects.get(username="YOUR_ADMIN")
admin.groups.add(Group.objects.get(name="super_admin"))
```
**نکته:** `is_superuser=True` نیازی به گروه ندارد — همه‌چیز کار می‌کند.

---

## ۵. فاز ۰ — تکمیل ✅
(refund، rate limiting auth، N+1 + financial_report، سفارش‌ها روی سرور،
refresh token + auto-refresh، React Router، StoryModal fallback، paginated fetch، neutral fallback)

---

## ۶. فاز ۱ و ۲ — تکمیل ✅

### فاز ۱
| # | آیتم | وضعیت |
|---|---|---|
| ۱ | Sentry + structlog + X-Request-ID | ✅ |
| ۲ | Celery + Redis broker | ✅ |
| ۳ | Cursor pagination | ✅ |
| ۴ | HomePage v2 + بخش حراج | ✅ |
| ۵ | CDN | ⏭️ skip |
| ۶ | PgBouncer/ProxySQL | ⬜ بعداً |
| ۷ | Search (Meilisearch) | ⬜ بعداً |

### اضافه‌های فاز ۱ (این جلسات)
- Import محصولات از Excel/ZIP (`POST /api/v1/products/import/`, `GET /api/v1/products/import-template/`)
- مگامنوی ۲ سطحی جدید (root راست، زیردسته‌ها/grandchildren چپ، **بدون عکس محصول**)
- رفع `sort_order` در نوبار و Tiles صفحه اصلی (همهٔ دسته‌ها، سورت‌شده)
- `CategoryTilesRow` → CSS Grid full-width، مربع‌های بزرگ‌تر، gap کمتر
- `destroy` برای Category/Product با گرفتن `ProtectedError` → 400 فارسی
- `remove` در CmsApp با try/catch → نمایش خطا در بنر به‌جای crash
- ستون «ترتیب» در جدول دسته‌بندی + پیش‌فرض `max+1` برای دستهٔ جدید

### فاز ۲
| # | آیتم | وضعیت |
|---|---|---|
| ۲.۱ | نقطه سفارش (reorder_point) در فرم محصول + رفع باگ کاهش خاموش موجودی | ✅ |
| ۲.۲ | Pagination سرور انبار + fetch مستقل + inline reorder_point | ✅ |
| ۲.۳ | لیست زیر نقطه سفارش (modal + خروجی Excel) | ✅ |
| ۲.۴ | خروجی Excel محصولات / دسته / سفارش | ✅ |
| ۲.۵ | غیرفعال‌سازی گروهی محصولات / دسته | ✅ |

**تست‌ها:** مجموع **۶۵ تست — همه pass**.

---

## ۷. قواعد طلایی (نقض نکن)

1. UI و CSS بقیه صفحات دست نمی‌خورد (مگر درخواست صریح).
2. هیچ کد production بدون تست.
3. هیچ view در DRF منطق کسب‌وکار ندارد (services.py یا متد ViewSet).
4. هیچ N+1 مجاز نیست (select_related/prefetch_related).
5. هیچ endpoint بدون rate-limit یا permission.
6. هر اپ فقط از طریق service layer با اپ دیگر حرف می‌زند.
7. کامنت و پیام خطا فارسی، نام‌های کد انگلیسی.
8. تست همیشه با `--settings=config.test_settings`.
9. بعد از هر تغییر، `__pycache__` را پاک کن.
10. بعد از هر آیتم، commit بزن.
11. در هر ترک `width: max-content` که داخل صفحهٔ RTL با `translateX` جابه‌جا می‌شود،
    viewport باید `direction: ltr` داشته باشد (`.deal-rail-v2__viewport`).

---

## ۸. نکات فنی مهم

### بک‌اند

**نقش‌ها و مجوزها:**
- `apps/core/roles.py`: `ROLE_SUPER_ADMIN`, `ROLE_CONTENT`, `ROLE_ORDER`, `ROLE_INVENTORY`, `ROLE_ACCOUNTANT` + `ALL_ROLES`, `ROLE_LABELS`
- `HasRole` (DEFAULT_PERMISSION_CLASSES): خواندن آزاد، نوشتن → staff + عضو در `view.required_roles` (یا superuser)
- `has_any_role(*roles)`: هر دو فرمت `has_any_role("a","b")` و `has_any_role(["a","b"])`
- `IsSuperAdmin`، `IsOrderManagerOrSuper`
- `ViewSet.required_roles = [...]`
- `DEFAULT_PERMISSION_CLASSES = ["apps.core.permissions.HasRole"]`
- Throttle rates: `customer_login: 10/min`, `customer_register: 3/min`, `cms_login: 5/min`, `otp_request: 3/min`, `otp_verify: 5/min`, **`product_import: 5/min`**

**مدیریت کاربران/مشتریان:**
- `CmsUserViewSet` (فقط super_admin، بدون delete — فقط غیرفعال‌سازی)
- `CustomerViewSet` (IsOrderManagerOrSuper، بدون delete)
- `me` endpoint: `roles`, `roles_display`, `phone_number`
- Django admin: `CustomUserAdmin` با حذف `UnicodeUsernameValidator`

**Import محصول (ZIP):**
- `POST /api/v1/products/import/` — multipart `file` (ZIP شامل `products.xlsx` + `images/`)
- `GET /api/v1/products/import-template/` — دانلود قالب xlsx (۲۰۰۰ ردیف SKU پیش‌پر از `max+1`)
- ZIP max 50MB، هر عکس 8MB، حداکثر 2000 ردیف
- Partial import (هر ردیف `transaction.atomic` مستقل) → `{created, failed, skipped}`
- SKU: از Excel (اگر پر بود) وگرنه خودکار `HTO-100000` ... `HTO-999999`
- دستهٔ ناموجود → auto-create (root، is_active=True)؛ `category_id` اولویت بر `category`
- تاریخ ISO (`2026-12-20T10:00:00Z`) یا Jalali (`1403/09/30`) — تشخیص خودکار
- `specifications` هر خط `key: value`
- `discount_mode`: `none` / `percent` / `manual` (منطق مثل فرم CMS)
- موجودی از طریق `StockLevel`/`StockMovement`
- عکس‌ها: basename فایل در ZIP، ذخیره در `uploads/{uuid}.ext`، `image_url` absolute
- `ProductImportThrottle` scope `product_import` — 5/min per user
- `services.py`: `import_products_from_zip`, `build_import_template`, `generate_next_sku`, `parse_datetime`, `parse_bool`, `parse_specs`, `resolve_category`, `set_stock_quantity`

**خروجی Excel (core/export.py):**
- `build_workbook(sheet_title, headers, rows)`
- `workbook_http_response(wb, filename)`
- `@action export` روی Product/Category/Order — با `filter_queryset` (فیلترهای API اعمال می‌شوند)
- `/api/v1/products/export/`, `/api/v1/categories/export/`, `/api/v1/orders/export/?status=...`

**انبار:**
- `StockLevelViewSet.get_queryset` پشتیبانی `?below_reorder=true`
- `@action summary` → `{total_levels, total_value, low_stock_count, page_size}`
- `@action low-stock` (paginated) + `@action low-stock/export` (xlsx)
- `reorder_point` به `Product` به‌عنوان property (از main StockLevel)
- `ProductSerializer` → `reorder_point` read-only
- `ProductViewSet.update_stock_quantity(product, quantity, reorder_point=None)`:
  - اگر `quantity` برابر `on_hand - reserved` باشد → no-op (رفع باگ کاهش خاموش)
  - `reorder_point` منفی → ValidationError

**حذف/غیرفعال‌سازی گروهی:**
- `@action bulk-deactivate` (POST `{"ids": [...]}`) روی ProductViewSet و CategoryViewSet
- پاسخ `{"updated": n}`؛ `Product` با `update(..., updated_at=timezone.now())`
- `destroy` هر دو ViewSet: `ProtectedError` → 400 فارسی

**سایر:**
- `makemigrations` فقط اپ‌های خودت: `catalog content identity commerce inventory fulfillment accounting core`
- `cms_media_delete` / `cms_media_bulk_delete` — path traversal چک می‌شود
- `CategoryViewSet.perform_create`: parent falsy حذف می‌شود
- `ProductViewSet.filterset_fields = ["category", "is_featured", "brand"]`

### فرانت

**HeroCarousel v2:** inline styles، ResizeObserver، transform-based، ۲ clone هر سر، drag pointer، dots داخل active slide، موبایل 4/3.
**DealRailV2:** `direction: ltr` روی viewport الزامی؛ `copies` داینامیک 4–12؛ rAF loop؛ wrap با `while` در `(-unit, 0]`؛ drag.
**CategoryTilesRow:** CSS Grid `repeat(auto-fill, minmax(175px, 1fr))` با gap 12px؛ `aspect-ratio: 1/1`؛ همهٔ دسته‌ها؛ موبایل ۲ ستون.
**SiteNavbar:** مگامنوی ۲ سطحی — roots راست با آیکون، پنل چپ: subs با آیکون + لیست grandchildren متنی (بدون عکس محصول). root بدون sub → محصولات متنی (بدون عکس). `sortCats` روی sortOrder.
**cmsApi.js:** `normalizeCategory` شامل `sortOrder: Number(item.sort_order ?? 0)`؛ سورت categories در `fetchCmsData`؛ fallback `sortOrder: i`.
**HomePage.jsx:** `rootCategories` = sort همهٔ categories بر اساس sortOrder (بدون فیلتر rootها).
**CmsPages.jsx:**
- `Resource` امضا: `{ kind, items, categories, token, onSave, onDelete, onRefresh }`
- ستون checkbox + انتخاب همه + دکمهٔ bulk-deactivate (فقط products/categories)
- ستون «ترتیب» در جدول categories + سورت خودکار + پیش‌فرض max+1
- `schemas.products.fields`: `reorder_point` اضافه شد
- `submit` محصول: `stock_quantity` و `reorder_point` خالی حذف می‌شوند
- `ImportProductsButton` (modal ZIP + دانلود قالب + گزارش created/failed/skipped)
- `ExportExcelButton` (fetch با Authorization → blob → download)
- `InventoryPage` بازنویسی: fetch `stock-levels/?page=N` + `summary`، pagination UI، inline reorder_point (input + ذخیره + Enter)، sessionStorage `hypereto_inv_page`
- `LowStockModal`: fetch `stock-levels/low-stock/` (با next)، جدول + دکمه خروجی Excel
- `OrdersPage` header: دکمه Export Excel
- `CategoriesPage` در CmsApp اکنون `onRefresh={load}` می‌گیرد
- `CmsApp.load`: `stockLevels` حذف شد؛ `InventoryPage` فقط `token` می‌گیرد
- `remove` در CmsApp: try/catch → `setError(reason.message)`

**LoginModal:** ایمیل + رمز + موبایل (OTP حذف شد).
**ProductDetailModal:** هنوز تک‌عکس (`product.image`) — فاز ۳ گالری اضافه می‌شود.

---

## ۹. باگ‌های باقی‌مانده

### P2
- CMS ۱۴ endpoint بدون فیلتر در load (به‌جز stock-levels که صفحه‌بندی شد) — lazy load در آینده
- localStorage سبد خرید
- ProductRoute ممکن است flash بزند
- Legacy hero slides (`{title, desc, tag, button, bg, image}`)
- CSSهای legacy در `home-v2.css` (`.hero-carousel*`, `.hero-grid`, `.flash-card`, `.stories-*`, `.featured-*`, `.deal-rail*` قدیمی)
- مگامنو وابسته به label «محصولات» در navItems (TODO: شناسایی با route/icon)
- media در production → nginx
- `CmsPages.jsx` ~۱۱۰۰ خط — سنگین؛ refactor گزینه B/C
- **فاز ۳:** چند عکس محصول + گالری + قالب Excel با dropdown دسته

### P1 / P0
هیچ.

---

## ۱۰. تست‌ها

- مجموع: **۶۵ تست — همه pass**
- شامل: commerce (orders + export)، identity (OTP/login/refresh/throttle)، catalog (public/cursor/brand/import/delete-protection/reorder_point/export/bulk-deactivate)، accounting، core (celery)، inventory (adjust/summary/pagination/low-stock/export)
- فرانت تست خودکار ندارد (فاز بعدی: Vitest)

---

## ۱۱. دستور ادامه در چت جدید

> «این handoff است. تا اینجا فاز ۰، فاز ۱ و فاز ۲ کامل شده‌اند (شامل Excel import/export، انبار با pagination، reorder_point، low-stock، bulk-deactivate، مگامنوی ۲ سطحی، سورت دسته‌ها).
>
> فاز بعدی **فاز ۳** است: چند عکس محصول (`ProductImage`) + گالری در `ProductDetailModal` + `image_filenames` در Excel + dropdown دسته در قالب Excel (`DataValidation`).
>
> قواعد طلایی بخش ۷ را رعایت کن. قبل از هر کد، تحلیل کوتاه بده و صبر کن تأیید کنم.»

---

## ۱۲. خلاصهٔ تغییرات جلسات ۲۱ تا ۲۶ دسامبر

**بک‌اند:**
- `core/export.py` (جدید)
- `catalog/services.py`، `catalog/throttles.py` (جدید)
- `catalog/models.py`: `Product.reorder_point` property
- `catalog/serializers.py`: `reorder_point` read-only
- `catalog/views.py`: import/import-template/export/bulk-deactivate، `update_stock_quantity` جدید، `destroy` با ProtectedError، `CategoryViewSet.destroy`
- `inventory/views.py`: `summary`, `below_reorder`, `low-stock`, `low-stock/export`
- `commerce/views.py`: `export`
- `config/settings.py`: `product_import: 5/min`
- `requirements.txt`: `openpyxl`, `jdatetime`
- تست‌های جدید: ۶۵ total

**فرانت:**
- `cmsApi.js`: sortOrder + sort
- `HomePage.jsx`: sort همهٔ دسته‌ها
- `SiteNavbar.jsx`: مگامنوی ۲ سطحی بدون عکس
- `home-v2.css`: CategoryTilesRow Grid
- `CmsApp.jsx`: remove try/catch؛ stockLevels از load حذف؛ onRefresh به CategoriesPage؛ InventoryPage token
- `CmsPages.jsx`: Resource با onRefresh/checkbox/export/import؛ InventoryPage جدید؛ LowStockModal؛ ExportExcelButton؛ ستون ترتیب؛ reorder_point field
- `cms.css`: pagination/rp-edit/stat-button/row-selected/import report
```

---

# ۲) فاز ۳ — پلن پیشنهادی

فاز ۳ دو محور دارد:

## ۳.۱ — چند عکس محصول (بک‌اند + فرانت + import)

**بک‌اند:**
- مدل جدید `ProductImage` در `catalog/models.py`:
  - `product` FK (`related_name="images"`), `image_url`, `alt`, `sort_order`, `is_primary`
- migration `catalog` (فقط `catalog`)
- `ProductImageSerializer`
- `ProductSerializer`:
  - `images` read-only list (از prefetch)
- API نوشتن چند عکس: پیشنهاد: `ProductViewSet.perform_create/update` یا serializer writable:
  - در فرم CMS: `images` آرایه‌ای از `{image_url, alt, sort_order, is_primary}` (یا لیست URL ساده)
  - همگام‌سازی `ProductImage` در `perform_create/update` (در `transaction.atomic` با ذخیرهٔ محصول)
- `Product.image_url` همچنان تصویر اصلی (سازگاری کامل با کد فعلی)
- `catalog/services.py` import:
  - ستون جدید `image_filenames` (چند نام با `,` یا `|`)
  - اولین عکس → `image_url` محصول؛ بقیه → `ProductImage`
  - ستون قدیمی `image_filename` (تک) همچنان پشتیبانی می‌شود
- تست‌ها: ایجاد با چند عکس، import با چند عکس، حذف محصول → cascade ProductImage

**فرانت:**
- `cmsApi.js` `normalizeProduct`: `images: Array.isArray(item.images) ? item.images : []`
- `ProductDetailModal`: گالری با thumbnail (تصویر اصلی + `product.images`)، انتخاب عکس → نمایش بزرگ
- `CmsPages.jsx` `EditModal` محصول:
  - فیلد `images` به‌صورت لیست قابل ویرایش: هر ردیف `{image_url, alt}` با دکمه حذف + دکمه «افزودن عکس» + آپلود (استفاده از همان endpoint `cms/media/`)
  - در `submit` محصول: `images` را در payload بفرست (لیست شیءها)
  - مقداردهی اولیه از `record.images`
- `schemas.products.fields`: فیلد `images` از نوع `product_images` (یا مدیریت دستی در EditModal)
- `product.images` در `ShopPage`/`ProductCard` لازم نیست (فقط در modal)

## ۳.۲ — dropdown دسته در قالب Excel (`DataValidation`)

- در `build_import_template`:
  - شیت مخفی `categories_list` با لیست نام دسته‌های فعلی (و اختیاری `category_id`)
  - `DataValidation(type="list", formula1="=categories_list!$A$2:$A$N", allow_blank=True, showErrorMessage=False)`
  - روی ستون `category` از ردیف ۲ تا MAX_ROWS+1
  - `showErrorMessage=False` → کاربر می‌تواند دستهٔ جدید هم تایپ کند (auto-create)
- تست: template دارای DataValidation روی ستون category؛ شیت categories_list موجود است.

## ۳.۳ — (اختیاری در همین فاز) بهبودهای جانبی
- `ProductDetailModal` اگر `images` خالی بود، همان `product.image` را نشان بده (سازگاری).
- در `ProductCard` نیازی به تغییر نیست.

---

## ۳) تقسیم به زیرمرحله‌ها (پیشنهاد)

| # | عنوان | فایل‌ها | تست |
|---|---|---|---|
| **۳.۱** | مدل `ProductImage` + migration + serializer + API sync | `catalog/models.py`, `serializers.py`, `views.py`, migration | ۳ |
| **۳.۲** | فرانت: گالری در `ProductDetailModal` + فیلد چند عکس در `EditModal` + normalize | `ProductDetailModal.jsx`, `CmsPages.jsx`, `cmsApi.js`, `cms.css` | — |
| **۳.۳** | Excel import چند عکس (`image_filenames`) + dropdown دسته در قالب | `catalog/services.py` | ۳ |

---

## ۴) سؤال‌های کوتاه قبل از شروع ۳.۱

1. **API چند عکس:** payload را به‌صورت `images: [{image_url, alt, sort_order}]` بفرستیم (سازگار با فرم CMS) یا فقط `image_urls: ["...", "..."]`؟
   - **پیشنهاد:** `images: [{image_url, alt, sort_order}]` — انعطاف‌پذیرتر و آماده برای alt و ترتیب.
2. **عکس اصلی:** `Product.image_url` همچنان primary باشد (سازگاری کامل) و اولین عکس در `ProductImage` هم `is_primary=True` باشد؟ یا فقط `Product.image_url` مرجع باشد و `is_primary` در ProductImage نگه نداریم؟
   - **پیشنهاد:** `Product.image_url` = تصویر اصلی (بدون تغییر در کد فعلی)؛ `ProductImage.is_primary` را نگه می‌داریم ولی در UI/سریالایزر فقط برای نمایش/ترتیب استفاده می‌شود. در import: اولین `image_filenames` → `Product.image_url` + `ProductImage(is_primary=True)`.
3. **گالری:** thumbnailها زیر تصویر بزرگ در `ProductDetailModal` (راست‌چین) — تأیید می‌کنی؟
4. **فیلد `images` در `schemas.products.fields`:** به‌عنوان نوع جدید `product_images` مدیریت شود (داخل `EditModal` با کامپوننت اختصاصی) یا به‌صورت فیلد معمولی `textarea` با URL در هر خط؟ (پیشنهاد: کامپوننت اختصاصی با آپلود + حذف + ترتیب ساده)

با تأیید این ۴ مورد، **۳.۱ را کد می‌فرستم**.