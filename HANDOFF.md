```markdown
# HANDOFF — هایپرتو (وضعیت پروژه در ۲۷ دسامبر ۲۰۲۶)

این فایل برای انتقال context به چت جدید AI است. اگر context چت قبلی پر شد،
این فایل را در پیام اول به AI جدید بده و بگو:
«این handoff است. تا اینجا کار کردیم. [تصمیم بعدی] را ادامه بده.»

---

## ۱. هدف پروژه

فروشگاه اینترنتی فارسی + پنل مدیریت (CMS).
- **فاز ۰:** تکمیل ✅
- **فاز ۱ (مقیاس):** تکمیل ✅ (به‌جز PgBouncer/Meilisearch که هنوز باز است)
- **فاز ۲ (انبار/خروجی‌ها/عملیات گروهی):** تکمیل ✅
- **فاز ۳ (چند عکس محصول + گالری + قالب Excel):** تکمیل ✅
- **فاز ۴ (فاکتور حرارتی + برچسب ارسال + شماره فاکتور ۴ رقمی):** تکمیل ✅

**تصمیم مهم:** بازنویسی از صفر انجام نمی‌شود. بک‌اند ریفکتور، فرانت پورت.

**تصمیم CDN:** skip شد — media لوکال می‌ماند (`MEDIA_ROOT=BASE_DIR/media`).
در production (`DEBUG=False`) باید nginx/serving جایگزین شود.

---

## ۲. Stack

**بک‌اند:**
- Python 3.12, Django 5.2, DRF 3.15, SimpleJWT
- MariaDB 11 (dev) / SQLite (fallback)
- Redis 7 (cache db/1, celery broker db/2, celery result db/3)
- Celery 5.4 + Redis broker
- sentry-sdk[django] + django-structlog
- PyMySQL, django-filter, django-cors-headers, python-dotenv
- **openpyxl** (Excel import/export)
- **jdatetime** (تبدیل تاریخ شمسی در import و فاکتور)

**فرانت:**
- React 18, Vite 6, Vazirmatn Variable, lucide-react
- react-router-dom ^6.30
- @sentry/react ^8.55
- react-multi-date-picker ^4.5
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
│ │ │ ├── export.py ← NEW: build_workbook + workbook_http_response
│ │ │ └── migrations/0001_roles.py
│ │ ├── identity
│ │ │ ├── models.py (CustomerProfile)
│ │ │ ├── serializers.py (CmsUserSerializer multi-role, CustomerSerializer)
│ │ │ └── views.py (cms_login, request_otp, verify_otp, customer_register,
│ │ │              customer_login, me, CmsUserViewSet, CustomerViewSet)
│ │ ├── catalog
│ │ │ ├── models.py (Category, Product + reorder_point property + ProductImage)
│ │ │ ├── serializers.py (ProductSerializer با reorder_point + images read-only،
│ │ │ │   ProductImageSerializer، ProductImageInputSerializer)
│ │ │ ├── views.py (ProductViewSet + CategoryViewSet:
│ │ │ │   required_roles, filterset_fields, cursor pagination,
│ │ │ │   update_stock_quantity با reorder_point + جلوگیری از کاهش خاموش,
│ │ │ │   sync_images، destroy با ProtectedError، @action import/import-template/export/bulk-deactivate)
│ │ │ ├── services.py ← NEW: import_products_from_zip (با image_filenames چندتایی),
│ │ │ │   build_import_template (با categories_list + DataValidation)،
│ │ │ │   generate_next_sku، parse_datetime، parse_bool، parse_specs،
│ │ │ │   resolve_category، set_stock_quantity
│ │ │ ├── throttles.py ← NEW: ProductImportThrottle (scope=product_import, 5/min)
│ │ │ └── tests.py (import, multi-image import, delete protection, reorder_point,
│ │ │                export, bulk-deactivate, cursor, brand filter, ProductImage)
│ │ ├── content (ContentBlock, BlogPost + cms_media/cms_media_delete/cms_media_bulk_delete)
│ │ ├── commerce
│ │ │ ├── models.py (Order با invoice_number، OrderItem با unit_compare_price)
│ │ │ ├── migrations/0003_order_invoice_number_orderitem_unit_compare_price.py
│ │ │ ├── serializers.py (OrderSerializer شامل invoice_number، OrderItemSerializer شامل unit_compare_price،
│ │ │ │   OrderCreateSerializer محاسبهٔ discount_total + _generate_invoice_number)
│ │ │ ├── views.py (OrderViewSet + @action export + thermal-invoice + shipping-label + update_status)
│ │ │ └── tests.py (orders, export, invoice HTML, label HTML، invoice_number)
│ │ ├── inventory (StockLevel, StockMovement + @action summary/low-stock/low-stock/export)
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
    │ ├── CmsApp.jsx (role-based menu، sessionStorage page، stockLevels از load حذف،
    │ │                 CategoriesPage حالا onRefresh می‌گیرد، remove با try/catch)
    │ ├── CmsPages.jsx (Resource + EditModal + ImportProductsButton + ExportExcelButton +
    │ │                 LowStockModal + InventoryPage paginated + ProductImagesField +
    │ │                 UsersPage + CustomersPage + MediaPage + HomeEditor + OrdersPage +
    │ │                 OrderDocumentsButtons)
    │ ├── cms.css (pagination, rp-edit, stat-button, row-selected, import report,
    │ │             images-editor, order-docs)
    │ └── operations.css
    ├── authFetch.js
    ├── cmsApi.js (normalizeCategory با sortOrder + sort categories،
    │              normalizeProduct شامل images array)
    ├── data.js
    ├── App.jsx, main.jsx
    ├── styles.css (شامل product-detail-gallery/thumbs/thumb)
    ├── theme.css
    └── home-v2.css (DealRailV2 با direction:ltr viewport، CategoryTilesRow Grid full-width)
```

---

## ۴. راه‌اندازی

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

**نکتهٔ حیاتی تست‌ها:** کاربران staff در تست‌ها باید `is_superuser=True` هم داشته باشند
(چون `HasRole` برای نوشتن، عضویت در گروه `required_roles` را چک می‌کند).

**نکتهٔ URL در تست‌ها:** `URLValidator` جنگو `testserver` را قبول نمی‌کند — از `http://localhost:8000/...` استفاده کن.

**ساختار نقش‌ها (بعد از migrate):**
```python
from django.contrib.auth import get_user_model
from django.contrib.auth.models import Group
User = get_user_model()
admin = User.objects.get(username="YOUR_ADMIN")
admin.groups.add(Group.objects.get(name="super_admin"))
```
`is_superuser=True` نیازی به گروه ندارد.

---

## ۵. فاز ۰ و ۱ — تکمیل ✅ (مرجع: HANDOFF قبلی)

فاز ۰ و فاز ۱ (به‌جز PgBouncer/Meilisearch) کامل شده‌اند.

---

## ۶. فاز ۲ — تکمیل ✅

| # | آیتم | جزئیات |
|---|---|---|
| ۲.۱ | `reorder_point` در فرم محصول | property روی `Product`، `ProductSerializer` read-only، `update_stock_quantity` با reorder_point + **رفع باگ کاهش خاموش** (اگر quantity ارسالی برابر `on_hand - reserved` بود → no-op) |
| ۲.۲ | Pagination سرور انبار | `@action summary` (total_value/low_stock_count/total_levels/page_size)، `InventoryPage` fetch مستقل `?page=N`، inline reorder_point (input + ذخیره + Enter)، sessionStorage `hypereto_inv_page`؛ `stockLevels` از `CmsApp.load` حذف شد |
| ۲.۳ | زیر نقطه سفارش | `StockLevelViewSet.get_queryset` پشتیبانی `?below_reorder=true`، `@action low-stock` + `low-stock/export`، `LowStockModal` با جدول + خروجی Excel |
| ۲.۴ | خروجی Excel | `core/export.py` helpers، `@action export` روی Product/Category/Order با `filter_queryset`، `ExportExcelButton` در CMS |
| ۲.۵ | غیرفعال‌سازی گروهی | `@action bulk-deactivate` (POST `{ids: [...]}`) روی Product/Category، checkbox + select-all در Resource، `.cms-row-selected` |

**تست‌ها:** ۶۵ تست در پایان فاز ۲

---

## ۷. فاز ۳ — تکمیل ✅

| # | آیتم | جزئیات |
|---|---|---|
| ۳.۱ | مدل `ProductImage` | FK به Product (cascade)، `image_url`, `alt`, `sort_order`، `created_at`؛ `prefetch_related("images")`؛ `sync_images` در ViewSet (replace-all)؛ payload `images: [{image_url, alt, sort_order}]`؛ `Product.image_url` همچنان تصویر اصلی |
| ۳.۲ | گالری در فرانت | `ProductDetailModal` بازنویسی با thumbnailها؛ `ProductPage.jsx` (صفحهٔ `/products/:id`) گالری گرفت (`.product-detail-gallery` / `.product-detail-thumbs` / `.product-detail-thumb`)؛ `CmsPages.jsx` فیلد `product_images` + `ProductImagesField`؛ `normalizeProduct` شامل `images` |
| ۳.۳ | Excel چند عکس + dropdown دسته | ستون `image_filenames` (جدا با `,` یا `\|`) + سازگاری با `image_filename` قدیمی؛ شیت `categories_list` + `DataValidation` روی ستون `category` با `showErrorMessage=False` (auto-create دستهٔ جدید مجاز) |

**تست‌ها:** ۷۳ تست در پایان فاز ۳

**باگ رفع‌شده:** در `parse_row` متغیر `name` (نام محصول) در حلقهٔ dedupe عکس‌ها shadow می‌شد → نام محصول اشتباه ذخیره می‌شد.

**نکتهٔ ساختاری:** `ProductPage.jsx` (صفحهٔ `/products/:id`) از `ProductDetailModal` جداست؛ گالری باید در هر دو باشد.

---

## ۸. فاز ۴ — تکمیل ✅

### فاز ۴.۰
- `@action thermal-invoice` (80mm `@page`، HTML، `?autoprint=1` برای چاپ خودکار)
- `@action shipping-label` (100mm×150mm، HTML، `?autoprint=1`)
- helperها در `commerce/views.py`: `_fa_digits`, `_format_money`, `_format_datetime` (jdatetime), `_order_customer_info` (با fallback از snapshot → customer.first/last + profile.phone)، `_autoprint_script`, `_render_invoice_html`, `_render_shipping_label_html`
- `IsAdminUser` روی هر دو action
- `OrderDocumentsButtons` در `OrdersPage` (۵ دکمه: نمایش فاکتور / چاپ فاکتور / چاپ برچسب / دانلود فاکتور / دانلود برچسب) — fetch با Authorization → blob → open/download

### فاز ۴.۱
- `Order.invoice_number`: `CharField(4, unique, null, blank)` — ۱۰۰۰ تا ۹۹۹۹، `_generate_invoice_number` در `OrderCreateSerializer` (random.choice از available، پر شدن ظرفیت → ValidationError)
- `OrderItem.unit_compare_price`: `PositiveBigIntegerField(null, blank)` — snapshot `product.effective_compare_at_price` هنگام ساخت سفارش
- `OrderCreateSerializer.create`: محاسبهٔ `discount_total = max(0, subtotal_before_discount - subtotal)`
- migration `0003` با `RunPython` که سفارش‌های موجود را با شماره‌های یکتا پر می‌کند
- فاکتور حرارتی:
  - هدر: `فاکتور #{invoice_number or order.id}`
  - بلوک مشتری: نام + تلفن + آدرس (خط آدرس اضافه شد)
  - جدول ۴ ستونه: `شرح | فی | تعداد | جمع`
  - سلول فی: اگر `unit_compare_price > unit_price` → قیمت قبل با `<del>` بالا + قیمت پرداختی پایین
  - ردیف تخفیف اگر `discount_total > 0`
- `OrdersPage` در CMS: زیر `#id` کوچک `فاکتور #XXXX` نمایش می‌دهد

**تست‌ها:** ۸۲ تست pass در پایان فاز ۴.۱

---

## ۹. قواعد طلایی (نقض نکن)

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
12. **تست‌های staff باید `is_superuser=True` داشته باشند** (چون `HasRole` گروه را چک می‌کند).
13. **در تست‌ها `URLField` با `localhost` معتبر است، با `testserver` نه.**

---

## ۱۰. نکات فنی مهم (فشرده)

### بک‌اند

**نقش‌ها:**
- `ROLE_SUPER_ADMIN`, `ROLE_CONTENT`, `ROLE_ORDER`, `ROLE_INVENTORY`, `ROLE_ACCOUNTANT`
- `HasRole` (DEFAULT_PERMISSION_CLASSES): خواندن آزاد، نوشتن → staff + عضو در `view.required_roles` (یا superuser)
- `has_any_role(*roles)` هر دو فرمت را قبول می‌کند
- throttle rates: `customer_login: 10/min`, `customer_register: 3/min`, `cms_login: 5/min`, `otp_request: 3/min`, `otp_verify: 5/min`, `product_import: 5/min`

**Import محصول (ZIP):**
- `POST /api/v1/products/import/` — ZIP شامل `products.xlsx` + `images/`
- `GET /api/v1/products/import-template/` — قالب با ۲۰۰۰ ردیف SKU پیش‌پر + شیت `categories_list` + DataValidation روی `category`
- ZIP 50MB، هر عکس 8MB، حداکثر 2000 ردیف
- Partial import (هر ردیف atomic) → `{created, failed, skipped}`
- SKU خودکار: `HTO-100000` تا `HTO-999999` (۶ رقم، max+1)؛ یا اگر در Excel بود استفاده می‌شود (تکراری → failed)
- دستهٔ ناموجود → auto-create؛ `category_id` اولویت بر `category`
- تاریخ ISO یا Jalali؛ `specifications` هر خط `key: value`
- `discount_mode`: `none`/`percent`/`manual`
- `image_filenames`: چند نام با `,` یا `|`؛ اولین → `Product.image_url`، بقیه → `ProductImage`؛ سازگاری با `image_filename` قدیمی
- `ProductImportThrottle` scope `product_import` — 5/min per user

**خروجی Excel:**
- `core/export.py`: `build_workbook(sheet_title, headers, rows)` + `workbook_http_response(wb, filename)`
- `@action export` روی Product/Category/Order — با `filter_queryset` (فیلترهای API اعمال می‌شوند)
- `/api/v1/products/export/`, `/api/v1/categories/export/`, `/api/v1/orders/export/?status=...`

**انبار:**
- `StockLevelViewSet.get_queryset` پشتیبانی `?below_reorder=true`
- `@action summary` → `{total_levels, total_value, low_stock_count, page_size}`
- `@action low-stock` (paginated) + `@action low-stock/export` (xlsx)
- `Product.reorder_point` property (از main StockLevel)
- `update_stock_quantity(product, quantity, reorder_point=None)`: no-op اگر quantity == `on_hand - reserved` (رفع کاهش خاموش)

**حذف/غیرفعال‌سازی:**
- `destroy` هر دو ViewSet: `ProtectedError` → 400 فارسی
- `@action bulk-deactivate` (POST `{ids: [...]}`) روی Product/Category → `{"updated": n}`
- Product با `update(..., updated_at=timezone.now())`

**سفارش:**
- `Order.invoice_number` (4 digit، unique، تولید random.choice از 1000–9999)
- `OrderItem.unit_compare_price` (snapshot `product.effective_compare_at_price`)
- `discount_total` محاسبه خودکار در `OrderCreateSerializer`
- `@action thermal-invoice` و `@action shipping-label` — HTML با `@page` برای چاپ، `?autoprint=1`
- فاکتور: هدر `فاکتور #{invoice_number or order.id}`، جدول ۴ ستونه (شرح/فی/تعداد/جمع)، `<del>` برای قیمت قبل از تخفیف، ردیف تخفیف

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

**cmsApi.js:** `normalizeCategory` شامل `sortOrder`؛ سورت categories در `fetchCmsData`؛ `normalizeProduct` شامل `images` (لیست نرمال‌شده).

**HomePage.jsx:** `rootCategories` = sort همهٔ categories بر اساس sortOrder (بدون فیلتر rootها).

**ProductDetailModal.jsx:** گالری با thumbnail، `product-detail-gallery` / `product-detail-thumbs` / `product-detail-thumb`.

**ProductPage.jsx (`/products/:id`):** گالری مشابه `ProductDetailModal` با همان کلاس‌ها؛ `useEffect` reset `activeIndex` با عوض شدن product.id.

**CmsPages.jsx:**
- `Resource` امضا: `{ kind, items, categories, token, onSave, onDelete, onRefresh }`
- ستون checkbox + انتخاب همه + دکمهٔ bulk-deactivate (فقط products/categories)
- ستون «ترتیب» در جدول categories + سورت خودکار + پیش‌فرض max+1
- `schemas.products.fields`: `reorder_point`، `images` (نوع `product_images`)
- `submit` محصول: `stock_quantity`/`reorder_point` خالی حذف، `images` اعتبارسنجی URL غیرخالی + نرمال‌سازی
- `ImportProductsButton` (modal ZIP + دانلود قالب + گزارش created/failed/skipped)
- `ExportExcelButton` (fetch با Authorization → blob → download)
- `InventoryPage`: fetch `stock-levels/?page=N` + `summary`، pagination UI، inline reorder_point، sessionStorage `hypereto_inv_page`
- `LowStockModal`: fetch `stock-levels/low-stock/` (با next)، جدول + خروجی Excel
- `OrdersPage`: دکمه Export + ستون عملیات با `OrderDocumentsButtons` (نمایش/چاپ/دانلود فاکتور و برچسب)
- `ProductImagesField`: آپلود/URL/alt/حذف عکس در EditModal محصول
- `CategoriesPage` در CmsApp اکنون `onRefresh={load}` می‌گیرد

**CmsApp.jsx:**
- `stockLevels` از `load` حذف شد (InventoryPage خودش fetch می‌کند)
- `InventoryPage` فقط `token` می‌گیرد (نه stockLevels)
- `remove` با try/catch → `setError(reason.message)`
- `sessionStorage` کلیدهای: `hypereto_cms_access`, `hypereto_cms_name`, `hypereto_cms_login_at`, `hypereto_cms_page` (و `hypereto_inv_page` جدید)

**LoginModal:** ایمیل + رمز + موبایل (OTP حذف شد).

---

## ۱۱. باگ‌های باقی‌مانده

### P2
- CMS ۱۴ endpoint بدون فیلتر در load (به‌جز stock-levels که صفحه‌بندی شد)
- localStorage سبد خرید
- ProductRoute ممکن است flash بزند
- Legacy hero slides (`{title, desc, tag, button, bg, image}`)
- CSSهای legacy در `home-v2.css`
- مگامنو وابسته به label «محصولات» در navItems
- media در production → nginx
- `CmsPages.jsx` ~۱۲۰۰ خط — سنگین؛ refactor گزینه B/C
- **خطای اخیر CMS (لاینحل؟):** `Cannot find menu item with id save-page` — کاربر بعد از فاز ۴.۱ گزارش داد. احتمالاً stale `sessionStorage` (کلید `hypereto_cms_page`) از یک نسخهٔ قدیمی. راه‌حل سریع: `sessionStorage.removeItem("hypereto_cms_page"); location.reload();`. اگر باقی ماند، جستجوی `save-page` در کد برای ریشه‌یابی.

### P1 / P0
هیچ.

---

## ۱۲. تست‌ها

**مجموع: ۸۲ تست — همه pass**

توزیع:
- `apps/commerce/tests.py`: ~۱۶ تست (orders, refund, export, invoice HTML, label HTML, invoice_number, compare price)
- `apps/identity/tests.py`: ۷ تست (OTP, login, refresh, throttle)
- `apps/catalog/tests.py`: ~۴۰ تست (public, cursor, brand filter, import, multi-image, delete protection, reorder_point, export, bulk-deactivate, ProductImage)
- `apps/inventory/tests.py`: ~۱۰ تست (adjust, summary, pagination, low-stock, export)
- `apps/accounting/tests.py`: ۲ تست
- `apps/core/tests_celery.py`: ۳ تست

فرانت تست خودکار ندارد.

---

## ۱۳. دستور ادامه در چت جدید

> «این handoff است. فاز ۰، ۱، ۲، ۳، ۴ (شامل ۴.۱: فاکتور حرارتی + شماره فاکتور ۴ رقمی + قیمت فی و قبل از تخفیف) کامل شده‌اند. **۸۲ تست pass.**
>
> قدم بعدی بسته به تصمیم کاربر:
> - فاز ۱ آیتم ۶: PgBouncer/ProxySQL (connection pooling)
> - فاز ۱ آیتم ۷: Meilisearch (Search)
> - Refactor CMS (`CmsPages.jsx` ~۱۲۰۰ خط)
> - رفع خطای `Cannot find menu item with id save-page` (اگر هنوز باز است)
> - هر باگ/فیچر جدید که کاربر گفت
>
> قواعد طلایی بخش ۹ را رعایت کن. قبل از هر کد، تحلیل کوتاه بده و صبر کن تأیید کنم.»

---

## ۱۴. خلاصهٔ تغییرات جلسات ۲۱ تا ۲۷ دسامبر

**بک‌اند:**
- `core/export.py` (جدید)
- `catalog/services.py`, `catalog/throttles.py` (جدید)
- `catalog/models.py`: `Product.reorder_point` property, `ProductImage` model
- `catalog/serializers.py`: `reorder_point` + `images` read-only, `ProductImageSerializer`, `ProductImageInputSerializer`
- `catalog/views.py`: import/import-template/export/bulk-deactivate/low-stock، `update_stock_quantity` جدید با reorder_point + no-op، `sync_images`, `destroy` با ProtectedError
- `inventory/views.py`: `summary`, `?below_reorder`, `low-stock`, `low-stock/export`
- `commerce/models.py`: `Order.invoice_number`, `OrderItem.unit_compare_price`
- `commerce/migrations/0003`: add fields + RunPython fill invoice numbers
- `commerce/serializers.py`: `invoice_number` + `unit_compare_price` + `discount_total` + `_generate_invoice_number`
- `commerce/views.py`: `@action export` + `thermal-invoice` + `shipping-label` + helpers
- `config/settings.py`: `product_import: 5/min`
- `requirements.txt`: `openpyxl`, `jdatetime`
- تست‌ها: ۸۲ total

**فرانت:**
- `cmsApi.js`: sortOrder + sort, images in normalizeProduct
- `HomePage.jsx`: sort همهٔ دسته‌ها
- `SiteNavbar.jsx`: مگامنوی ۲ سطحی بدون عکس
- `home-v2.css`: CategoryTilesRow Grid
- `CmsApp.jsx`: remove try/catch, stockLevels حذف, onRefresh به CategoriesPage, InventoryPage token
- `CmsPages.jsx`: Resource با onRefresh/checkbox/export/import، InventoryPage جدید، LowStockModal، ExportExcelButton، ProductImagesField، OrderDocumentsButtons، ستون ترتیب، reorder_point field، شماره فاکتور زیر #id
- `ProductDetailModal.jsx` + `ProductPage.jsx`: گالری با thumbnail
- `cms.css`: pagination/rp-edit/stat-button/row-selected/import report/images-editor/order-docs
- `styles.css`: product-detail-gallery/thumbs/thumb
```

---