# ۱. HANDOFF به‌روز (کل فایل را جایگزین کن)

```markdown
# HANDOFF — هایپرتو (وضعیت پروژه در ۱۶ دسامبر ۲۰۲۶)

این فایل برای انتقال زمینه (context) به چت جدید AI است. اگر context چت قبلی پر شد،
این فایل را در پیام اول به AI جدید بده و بگو: «این handoff است، از فاز ۱ آیتم ۴ (بازطراحی HomePage) ادامه بده.»

---

## ۱. هدف پروژه

فروشگاه اینترنتی فارسی + پنل مدیریت (CMS). فاز ۰ تکمیل شد. فاز ۱ در حال انجام
(observability و celery و cursor pagination تمام). **آیتم بعدی: بازطراحی HomePage v2.**

**تصمیم مهم:** بازنویسی از صفر انجام نمی‌شود. بک‌اند ریفکتور، فرانت پورت.
UI/CSS در فاز ۰ دست‌نخورده بود؛ **ولی کاربر تصمیم گرفت HomePage در فاز ۱ بازطراحی شود**
(قانون طلایی «UI دست نمی‌خورد» برای HomePage لغو شد — بقیه صفحات همچنان دست‌نخورده).

---

## ۲. Stack

**بک‌اند:**
- Python 3.12, Django 5.2, DRF 3.15, SimpleJWT
- MariaDB 11 (dev) / SQLite (fallback)
- Redis 7 (cache db/1, celery broker db/2, celery result db/3)
- Celery 5.4 + Redis broker
- sentry-sdk[django] + django-structlog (observability)
- PyMySQL, django-filter, django-cors-headers, python-dotenv

**فرانت:**
- React 18, Vite 6, Vazirmatn, lucide-react
- **react-router-dom ^6.28** (آیتم ۵b)
- **@sentry/react ^8.40** (آیتم ۱ فاز ۱)
- بدون axios (fetch + authFetch + X-Request-ID)

**محیط:** Windows 10, VSCode, PowerShell

---

## ۳. ساختار پروژه

D:\hypereto-new
├── HANDOFF.md
├── .gitignore
├── backend
│ ├── config
│ │ ├── settings.py (Sentry, structlog, Celery, CORS, REST_FRAMEWORK)
│ │ ├── test_settings.py (LocMemCache, Sentry off, Celery eager)
│ │ ├── celery.py (Celery app, namespace=CELERY)
│ │ ├── __init__.py (imports celery_app)
│ │ └── urls.py
│ ├── apps
│ │ ├── core\ (permissions, throttles, health, cms_summary, middleware.py: RequestIDMiddleware, tasks.py: debug_task)
│ │ ├── identity\ (cms_login, request_otp, verify_otp) — OTP mock، بدون مدل
│ │ ├── catalog\ (Category.parent، Product.brand، ProductCursorPagination)
│ │ ├── content\ (BlogPost, ContentBlock JSONField)
│ │ ├── commerce\ (Order, OrderItem)
│ │ ├── inventory\ (StockLevel, StockMovement)
│ │ ├── fulfillment\ (Shipment, DeliverySlot)
│ │ └── accounting\ (Account, JournalEntry, JournalLine)
│ ├── requirements.txt
│ └── manage.py
└── frontend
  └── src
    ├── pages\ (HomePage, ShopPage, ProfilePage, ...)
    ├── components\ (MaterialIcon, ProductCard, CartDrawer, SiteHeader, SiteNavbar, SiteFooter, ...)
    ├── storefront\ (StorefrontApp, CmsContext, CmsProvider)
    ├── cms\ (CmsApp, CmsPages)
    ├── authFetch.js
    ├── cmsApi.js
    ├── data.js
    ├── App.jsx, main.jsx (Sentry + BrowserRouter + ErrorBoundary)
    ├── styles.css, theme.css, cms.css, operations.css
    └── (آینده: home-v2.css)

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

# worker (ترمینال دوم، ویندوز نیاز به --pool=solo)
celery -A config worker -l info --pool=solo

# فرانت (ترمینال سوم)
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
| ۲ | Celery + Redis broker | ✅ | broker db/2، result db/3، eager در تست، debug_task در apps/core/tasks.py |
| ۳ | Cursor pagination | ✅ | ProductCursorPagination ordering=`-id`. staff→PageNumber (CMS سالم). سقف ۲۰ صفحه در getList |
| ۴ | **بازطراحی HomePage v2** | ⬜ **بعدی** | جزئیات در بخش ۱۲ |
| ۵ | CDN برای media/static | ⬜ | S3/MinIO + CloudFront/ArvanCloud |
| ۶ | PgBouncer/ProxySQL | ⬜ | connection pooling |
| ۷ | Elasticsearch/Meilisearch | ⬜ | جداسازی Search/Discovery |

---

## ۷. قواعد طلایی (نقض نکن)

1. **UI و CSS برای بقیه صفحات دست نمی‌خورد.** فقط HomePage بازطراحی می‌شود (تصمیم کاربر).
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

- `@action` در DRF باید داخل بدنه کلاس باشد، وگرنه router نمی‌بیند.
- `patch.object(ThrottleClass, "get_rate")` در تست‌ها.
- `@throttle_classes([...])` زیر `@api_view`.
- `select_for_update()` روی queryset با `prefetch_related` در MariaDB باگ می‌دهد.
- `TokenRefreshView` از `rest_framework_simplejwt.views`.
- `authFetch`: 401 → refresh → retry؛ شکست refresh → `hypereto:session-expired`.
- `getList` در `cmsApi.js` paginated (سقف ۲۰ صفحه) + `console.warn` اگر رد شود.
- `resolveStories(config)` در `data.js`: CMS اولویت، fallback اگر خالی.
- **Cursor pagination:** `ordering = "-id"` (جدیدترین اول). staff همچنان `PageNumberPagination` با `count` دارد (CMS سالم). `?ordering=` از anonymous نادیده گرفته می‌شود.
- **Sentry:** `before_send` PII scrubber. `send_default_pii=False`. `SENTRY_DSN` اختیاری.
- **Celery:** `CELERY_TASK_ALWAYS_EAGER=True` در تست، `broker_url=memory://`. ویندوز: `--pool=solo`.
- **X-Request-ID:** `RequestIDMiddleware` در `apps/core/middleware.py` binds to structlog contextvars. `authFetch` می‌فرستد. CORS: allow+expose.

---

## ۹. باگ‌های باقی‌مانده

### P2
- CMS ۱۴ endpoint بدون فیلتر در هر load (allRows تا page=100).
- localStorage همچنان برای سبد خرید.
- ProductRoute ممکن است flash بزند (اول `products.find()`، بعد `fetchCmsProduct`).
- `normalizeProduct` فعلاً `brand` را از fallback demo قرض می‌گیرد → در آیتم ۴ (HomePage v2) اصلاح می‌شود تا brand فیلتر درست کار کند.

### P1 / P0
هیچ. همه حل شدند.

---

## ۱۰. تست‌ها

- `apps/commerce/tests.py`: ۷ تست
- `apps/identity/tests.py`: ۷ تست
- `apps/catalog/tests.py`: ۱۰ تست (۶ قبلی + ۴ cursor)
- `apps/accounting/tests.py`: ۲ تست
- `apps/core/tests_celery.py`: ۳ تست
- **مجموع: ۲۹ تست — همه pass**

فرانت: تست خودکار ندارد. فاز ۲: Vitest.

---

## ۱۱. دستور ادامه در چت جدید

> «این handoff است. فاز ۱ آیتم ۳ (cursor pagination) تمام شد. از فاز ۱ آیتم ۴ (بازطراحی HomePage v2) ادامه بده.
> قواعد طلایی بخش ۷ را رعایت کن. قبل از هر کد، تحلیل کوتاه بده و صبر کن تأیید کنم.»

---

## ۱۲. آیتم بعدی — بازطراحی HomePage v2

### تصمیمات قطعی کاربر:
- استوری‌ها **حذف** می‌شوند (HomePage نمایش ندهد؛ CMS UI می‌ماند)
- **پیشنهاد لحظه‌ای (flash card)** حذف می‌شود
- Modalها (CartDrawer, LoginModal, StoryModal, ProductDetailModal) **حفظ** می‌شوند
- کارت محصول (`ProductCard.jsx`) **دست‌نخورده**
- navbar (`SiteNavbar.jsx`) و header (`SiteHeader.jsx`) **دست‌نخورده** (فقط قابل استفاده در طراحی جدید)
- CSS جدید: **فایل `home-v2.css`** (styles.css دست‌نخورده)
- بخش «حراج» — روش **A (config-based)**: `config.saleProductIds` در `homepage-config` JSON (بدون تغییر مدل)
- «مشاهده همه» پیشنهاد شگفت‌انگیز → `/shop?deal=1`
- کلیک دسته‌بندی در HomePage → `/shop?category=<name>`
- Hero carousel کلیک → `/shop?brand=<brand>`؛ اگر برند محصولی نداشت → پیام «محصولات این برند هنوز موجود نشده»
- تایمر پیشنهاد شگفت‌انگیز: پس‌زمینه **قرمز** + box-shadow با **ضربان ضعیف**
- ردیف دسته‌بندی در ShopPage: اسکرول چپ/راست، در بدنه بعد از nav؛ بعد از انتخاب، ردیف زیردسته‌بندی‌ها

### ساختار HomePage v2 (به ترتیب):
1. **Hero carousel #1** — بنر برندها (auto-slide) — CMS: `config.heroSlides`
2. **پیشنهاد شگفت‌انگیز** («ویژه خرید اول» — همان deal rail) — تایمر red+ pulse — دکمه «مشاهده همه» → `/shop?deal=1`
3. **خرید از دسته‌بندی** — ردیف آیکون دسته‌بندی‌ها (اسکرول افقی) — کلیک → `/shop?category=<name>`
4. **Hero carousel #2** — بنر برندها (auto-slide)
5. **حراج** — بخش جدید شبیه deal rail — CMS: `config.saleProductIds` — «مشاهده همه» → `/shop?sale=1`
6. **فوتر**

### سؤالات باز (قبل از شروع):
- **عکس ۲** (ردیف‌های محصول به تفکیک دسته با اسکرول افقی مثل «ماسط و پنیر کم قیمت»): آیا بخشی از HomePage است یا فقط نمونه‌ای از صفحهٔ دسته‌بندی؟
- بخش‌های موجود فعلی (FeaturedDeal، Fresh products، Popular products، Blog section، Benefits، Sidebar) در HomePage v2 **حذف** می‌شوند یا **جای دیگری** می‌روند؟
- یک `heroSlides` برای هر دو carousel یا دو آرایهٔ جدا (`heroSlides` و `heroSlides2`)؟

### تغییرات پیش‌بینی‌شده:
- **Backend:**
  - `apps/catalog/views.py`: `filterset_fields = ["category", "is_featured", "brand"]` (اختیاری — برای API consumers)
  - هیچ migration لازم نیست (همه config-based)
- **Frontend:**
  - `src/home-v2.css` (جدید) — import در `main.jsx`
  - `src/pages/HomePage.jsx` — بازطراحی کامل (یا `HomePageV2.jsx` + جایگزینی در StorefrontApp)
  - `src/pages/ShopPage.jsx` — `useSearchParams` برای `category`, `subcategory`, `deal`, `sale`, `brand`, `q`؛ ردیف دسته‌بندی اسکرول‌دار؛ ردیف زیردسته‌بندی
  - `src/cmsApi.js`: `normalizeProduct` → اضافه `categoryId: item.category`، `brand: item.brand || ""` (بدون fallback demo)؛ `normalizeCategory` → اضافه `parentId: item.parent`
  - `src/cms/CmsPages.jsx` — `HomeEditor`: تب جدید `heroSlides` (ساختار جدید با `image`, `alt`, `brand`, `link`) + تب `saleProductIds`؛ تب `stories` و `flashProductId` حذف/غیرفعال
  - `src/data.js`: fallback برای `heroSlides` جدید
  - `src/storefront/StorefrontApp.jsx` — حذف prop `category`/`query` که ممکن است به ShopPage می‌رسد اگر URL-based شود (یا نگه‌داشتن برای هم‌زیستی)
```

---

# ۲. پلن کوتاه HomePage v2 (منتظر تأیید — بدون کد)

فقط ۳ سؤال قبل از شروع:

## سؤال ۱ — عکس ۲ (ردیف محصولات به تفکیک دسته)

مثل «ماسط و پنیر کم قیمت» + «پتروکیمن، پلاستیک تجزیه‌پذیر» + «کنسرو و برگک، سریع آماده میشه!» که در هر کدام ۱۰ محصول افقی اسکرول می‌شود.

- **A)** بله، بخشی از HomePage است (بعد از Sale section، قبل از Footer). هر دسته یک ردیف محصول دارد.
- **B)** نه، فقط نمونه‌ای از صفحهٔ دسته‌بندی است. HomePage همان ۵ بخش گفته‌شده است.

## سؤال ۲ — بخش‌های فعلی HomePage

این‌ها الان در HomePage هستند:
- استوری‌ها → **حذف** (گفته شد)
- Flash card (پیشنهاد لحظه‌ای) → **حذف** (گفته شد)
- Benefits (مزایا: تضمین قیمت، پشتیبانی ۲۴ ساعته، ...)
- Featured deal (پیشنهاد ویژه این هفته)
- Fresh products (تازه‌های هایپرتو — اسکرول افقی)
- Popular products (محبوب‌ترین‌های این هفته — اسکرول افقی)
- Blog section (از مجله)
- Sidebar (راست کنار)

بقیه‌ی این‌ها **حذف** بشوند یا **بمانند**؟ (به ترتیب پیشنهاد من: حذف همه — HomePage فقط ۵ بخش جدید + فوتر.)

## سؤال ۳ — Hero Carousel دو بار

- **A)** یک `config.heroSlides`، نمایش دو بار (همان بنرها در بخش ۱ و ۴).
- **B)** دو آرایهٔ جدا: `config.heroSlides` (بالا) + `config.heroSlidesBottom` (پایین).

پیشنهاد من: **A** (ساده‌تر برای CMS).

---

**جواب این ۳ تا + عکس ۲ را توضیح بده (جزء HomePage است یا نه) → پلن diff-level دقیق + کد نهایی.**

تا آن لحظه کدی نمی‌نویسم.