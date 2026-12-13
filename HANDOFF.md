# HANDOFF — هایپرتو (وضعیت پروژه در ۱۲ دسامبر ۲۰۲۶)

این فایل برای انتقال زمینه (context) به چت جدید AI است. اگر context چت قبلی پر شد،
این فایل را در پیام اول به AI جدید بده و بگو: «این handoff است، از آیتم ۵b ادامه بده.»

---

## ۱. هدف پروژه

فروشگاه اینترنتی فارسی + پنل مدیریت (CMS). هدف فاز ۰: قابل استفاده بودن بدون باگ.
هدف بلندمدت: مقیاس تا چند میلیون کاربر فعال با معماری Modular Monolith.

**تصمیم مهم:** بازنویسی از صفر انجام نمی‌شود. بک‌اند موجود ریفکتور می‌شود، فرانت موجود پورت می‌شود،
UI و CSS دست نمی‌خورد (کاربر از ظاهر راضی است).

---

## ۲. Stack

**بک‌اند:**
- Python 3.12, Django 5.2, DRF 3.15, SimpleJWT
- MariaDB 11 (dev) / SQLite (fallback)
- Redis 7 (cache + throttle) — از روز اول، نه LocMemCache
- PyMySQL, django-filter, django-cors-headers, python-dotenv

**فرانت:**
- React 18, Vite 6, Vazirmatn, lucide-react
- بدون react-router-dom (state-based routing) — **تصمیم آیتم 5b: نصب React Router**
- بدون axios (fetch + authFetch helper)

**محیط:** Windows 10, VSCode, PowerShell

---

## ۳. ساختار پروژه

D:\hypereto-new
├── HANDOFF.md
├── .gitignore
├── backend
│ ├── config
│ │ ├── settings.py (CACHES=Redis، REST_FRAMEWORK، SIMPLE_JWT)
│ │ ├── test_settings.py (CACHES=LocMemCache برای تست)
│ │ └── urls.py (شامل /auth/token/refresh/)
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
├── authFetch.js ← جدید (آیتم 5a): refresh token + auto-refresh
├── cmsApi.js (HTTP client برای storefront)
├── data.js (fallback داده دمو)
├── App.jsx, main.jsx
└── styles.css, theme.css

text

**نکته مهم:** فایل‌های `api.py` در هر اپ به `views.py` تغییر نام داده‌اند.
در `config/urls.py` importها از `.views` هستند. در `apps/identity/tests.py` هم
`@patch("apps.identity.views.secrets.randbelow", ...)`.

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
تست (همیشه با test_settings)
powershell
cd D:\hypereto-new\backend
Get-ChildItem -Path . -Recurse -Directory -Filter "__pycache__" | Remove-Item -Recurse -Force
python manage.py test --settings=config.test_settings -v 2
قانون: هرگز تست را بدون --settings=config.test_settings اجرا نکن (وگرنه روی Redis واقعی می‌نویسد).

متغیرهای محیطی (.env در backend)
text
DJANGO_SECRET_KEY=...
DJANGO_DEBUG=1
DJANGO_ALLOWED_HOSTS=localhost,127.0.0.1
DB_ENGINE=mariadb
DB_NAME=hypereto
DB_USER=hypereto
DB_PASSWORD=...
DB_HOST=127.0.0.1
DB_PORT=3306
REDIS_URL=redis://127.0.0.1:6379/1
CORS_ALLOWED_ORIGINS=http://localhost:5173
۵. نقشه راه فاز ۰ (وضعیت فعلی)
فاز ۰ = «اول همه‌چیز درست کار کند»، بدون بازنویسی.

#	آیتم	وضعیت	یادداشت
۱	باگ refund (بازگرداندن stock در SHIPPED→REFUNDED)	✅	apps/commerce/views.py → update_status
۲	Rate limiting روی auth	✅	apps/core/throttles.py + Redis
۳	رفع N+1 در catalog + بازنویسی financial_report	✅	prefetch_related("stock_levels") + aggregate
۴	انتقال سفارش‌ها از localStorage به سرور	✅	ProfilePage از /orders/ می‌خواند
۵a	Refresh token + auto-refresh در فرانت	✅	src/authFetch.js + /auth/token/refresh/
۵b	URL routing با React Router	⬜ بعدی	مشکل: بعد از F5 در /profile, /shop, /blog به home برمی‌گردد. تصمیم: نصب react-router-dom، بازنویسی StorefrontApp
۶	تکمیل StoryModal + رفع ناسازگاری fallback استوری‌ها	⬜	HomePage fallback هست ولی StoryModal cms.config.stories می‌گیرد
۷	rename api.py → views.py	✅	همهٔ ۸ اپ
بعد از فاز ۰ (فاز ۱ — مقیاس)
Celery + Redis broker

PgBouncer/ProxySQL برای connection pooling

Cursor pagination برای لیست‌های بزرگ

CDN برای media/static

Sentry + structured logging

جداسازی Search/Discovery به سرویس جدا (Elasticsearch/Meilisearch)

۶. قواعد طلایی (نقض نکن)
UI و CSS پورت می‌شود، بازنویسی نمی‌شود. styles.css, theme.css, cms.css, operations.css دست نمی‌خورند.

هیچ کد production بدون تست. هر اپ حداقل ۳ تست happy-path + ۱ تست خطا.

هیچ view در DRF منطق کسب‌وکار ندارد. منطق در services.py (آینده) یا متد ViewSet. view فقط validate + call + serialize.

هیچ N+1 مجاز نیست. select_related/prefetch_related در همهٔ ViewSetها.

هیچ endpoint بدون rate-limit یا permission.

هر اپ فقط از طریق service layer با اپ دیگر حرف می‌زند (به‌جز ForeignKey که لازم است).

کامنت و پیام خطا فارسی، نام‌های کد انگلیسی.

تست همیشه با --settings=config.test_settings.

بعد از هر تغییر، __pycache__ را پاک کن (مخصوصاً ویندوز).

بعد از هر آیتم، commit بزن در git.

۷. نکات فنی مهم که در طول کار یاد گرفتیم
@action در DRF باید داخل بدنهٔ کلاس (با indentation درست) باشد، وگرنه router نمی‌بیند و URL 404 می‌دهد (بدون هیچ error).

patch.object(ThrottleClass, "get_rate") در تست‌ها، نه patch.object(ThrottleClass, "rate"). rate class attribute نیست، در __init__ روی instance ست می‌شود.

@throttle_classes([...]) باید زیر @api_view باشد (چسبیده به def).

select_for_update() روی queryset ای که prefetch_related دارد، در MariaDB باگ می‌دهد. جدا بگیر.

catalog.0005 migration باید روی دیتابیس واقعی هم اعمال شود، نه فقط در تست.

دیتابیس واقعی vs تست: تست DB را از صفر می‌سازد، پس migration اعمال نشده در DB واقعی را نمی‌بیند.

TokenRefreshView از rest_framework_simplejwt.views import می‌شود و در urls با path(...) ثبت می‌شود. بدنه {"refresh": "..."} می‌گیرد.

authFetch در src/authFetch.js:

با access درخواست می‌زند

اگر ۴۰۱ شد و refresh هست، POST /auth/token/refresh/ می‌زند

اگر موفق بود، access را در localStorage به‌روزرسانی و درخواست را تکرار می‌کند

اگر refresh هم نامعتبر بود، session پاک می‌شود، window.dispatchEvent(new CustomEvent("hypereto:session-expired")) و پاسخ ۴۰۱ برمی‌گردد

StorefrontApp به hypereto:session-expired گوش می‌دهد و modal ورود را باز می‌کند

۸. باگ‌های شناخته‌شده که هنوز باز هستند
P0 (باید در آیتم ۵b حل شوند)
URL routing: page state است، نه URL. در /profile, /shop, /blog بعد از F5 به home برمی‌گردد.
تصمیم آیتم 5b: نصب react-router-dom و بازنویسی StorefrontApp با Routes/Route/useNavigate.
مسیرهای هدف: / (home), /shop, /blog, /blog/:id, /product/:id, /checkout, /profile, /info/:page, /cms/* (با main.jsx تفکیک شده).
نکته: main.jsx فعلاً با window.location.pathname.startsWith("/cms") تفکیک می‌کند؛ با React Router می‌توان همان را حفظ کرد یا در App.jsx یک Route برای CMS گذاشت.

P1
StoryModal fallback: HomePage وقتی config.stories خالی است از fallbackStories استفاده می‌کند و setActiveStoryIndex را ست می‌کند، ولی StorefrontApp می‌دهد <StoryModal stories={cms.config.stories || []}> → آرایه خالی → modal بسته. کلیک روی استوری در حالت fallback هیچ کاری نمی‌کند.

جستجو فقط ۲۴ محصول اول را می‌بیند: fetchCmsData بدون pagination می‌خواند.

fetchCmsProduct fallback از اولین محصول دمو برای badge/image/unit می‌گیرد.

P2
CMS ۱۴ endpoint را بدون فیلتر در هر load() می‌خواند: allRows تا page=100.

localStorage همچنان برای سبد خرید است: باید در فاز ۱ به سرور منتقل شود.

۹. آنچه در فاز ۰ انجام شد (جزئیات)
آیتم ۱ — باگ refund
apps/commerce/views.py → update_status:

self.get_object() برای 404 استاندارد

Order.objects.select_for_update().get(pk=...) داخل transaction.atomic برای جلوگیری از double refund

بلوک سوم اضافه شد: next_status == REFUNDED and previous_status in {SHIPPED, DELIVERED} → level.on_hand += item.quantity و StockMovement(Kind.RETURN)

۳ تست regression اضافه شد

آیتم ۲ — Rate limiting
apps/core/throttles.py با _IdentThrottle + CmsLoginThrottle + OtpRequestThrottle + OtpVerifyThrottle

نرخ‌ها در settings.REST_FRAMEWORK["DEFAULT_THROTTLE_RATES"]: anon=300/min, cms_login=5/min, otp_request=3/min, otp_verify=5/min

Redis از روز اول در CACHES["default"] (db/1)

config/test_settings.py برای تست روی LocMemCache

۳ تست throttle

آیتم ۳ — N+1 و financial_report
ProductViewSet.queryset = Product.objects.select_related("category").prefetch_related("stock_levels")

financial_report → orders_qs.count() + OrderItem.objects.filter(order__in=orders_qs).aggregate(Sum(F("unit_price") * F("quantity")))

آیتم ۴ — پروفایل از سرور
src/pages/ProfilePage.jsx از /orders/ با Authorization: Bearer می‌خواند

StorefrontApp.placeOrder دیگر در localStorage ذخیره نمی‌کند

prop orders از ProfilePage حذف شد

آیتم ۵a — Refresh token
بک‌اند: path("api/v1/auth/token/refresh/", TokenRefreshView.as_view(), name="token-refresh") در config/urls.py

فرانت: src/authFetch.js جدید با authFetch(path, options) که auto-refresh دارد و در صورت شکست refresh، رویداد hypereto:session-expired را dispatch می‌کند

src/pages/ProfilePage.jsx و StorefrontApp.placeOrder از authFetch استفاده می‌کنند

StorefrontApp یک useEffect دارد که به hypereto:session-expired گوش می‌دهد و setLoginOpen(true) می‌کند

تست جدید در apps/identity/tests.py → کلاس TokenRefreshTests (endpoint /auth/token/refresh/ را چک می‌کند)

۱۰. تست‌ها (وضعیت فعلی)
apps/commerce/tests.py: ۷ تست

apps/identity/tests.py: ۷ تست (mock OTP×3، throttle×3، token refresh×1)

apps/catalog/tests.py: ۶ تست

apps/accounting/tests.py: ۲ تست

مجموع: ۲۲ تست. همه باید pass شوند.