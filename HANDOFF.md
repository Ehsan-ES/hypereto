## آیتم ۴ بسته شد ✅

پروفایل از سرور می‌خواند، سفارش ثبت می‌شود، در incognito (دستگاه دیگر) همان سفارش‌ها را می‌بیند. حالا فایل handoff را می‌دهم.

---

## فایل `HANDOFF.md` — این را در ریشهٔ `D:\hypereto-new\` ذخیره کن

```markdown
# HANDOFF — هایپرتو (وضعیت پروژه در ۱۰ دسامبر ۲۰۲۶)

این فایل برای انتقال زمینه (context) به چت جدید AI است. اگر context چت قبلی پر شد،
این فایل را در پیام اول به AI جدید بده و بگو: «این handoff است، از اینجا ادامه بده.»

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
- بدون react-router-dom (state-based routing)
- بدون axios (fetch)

**محیط:** Windows 10, VSCode, PowerShell

---

## ۳. ساختار پروژه

```
D:\hypereto-new\
├── backend\
│   ├── config\
│   │   ├── settings.py          (CACHES=Redis، REST_FRAMEWORK، SIMPLE_JWT)
│   │   ├── test_settings.py     (CACHES=LocMemCache برای تست)
│   │   └── urls.py
│   ├── apps\
│   │   ├── core\                (permissions, throttles, health, cms_summary)
│   │   ├── identity\            (cms_login, request_otp, verify_otp)
│   │   ├── catalog\             (Category, Product)
│   │   ├── content\             (BlogPost, ContentBlock, cms_media)
│   │   ├── commerce\            (Order, OrderItem)
│   │   ├── inventory\           (StockLevel, StockMovement)
│   │   ├── fulfillment\         (Shipment, DeliverySlot)
│   │   └── accounting\          (Account, JournalEntry, JournalLine)
│   ├── requirements.txt
│   └── manage.py
└── frontend\
    └── src\
        ├── pages\               (HomePage, ShopPage, ProfilePage, ...)
        ├── components\          (MaterialIcon, ProductCard, CartDrawer, ...)
        ├── storefront\          (StorefrontApp, CmsContext, CmsProvider)
        ├── cms\                 (CmsApp, CmsPages)
        ├── cmsApi.js            (HTTP client برای storefront)
        ├── data.js              (fallback داده دمو)
        ├── App.jsx, main.jsx
        └── styles.css, theme.css
```

**نکته مهم:** فایل‌های `api.py` در هر اپ به `views.py` تغییر نام داده‌اند.
در `config/urls.py` importها از `.views` هستند. در `apps/identity/tests.py` هم
`@patch("apps.identity.views.secrets.randbelow", ...)`.

---

## ۴. راه‌اندازی در محیط جدید

### پیش‌نیازها
- Python 3.12+, Node 18+, Redis (Docker یا Memurai), MariaDB 11 (یا SQLite)

### اجرا
```powershell
# Redis (اگر Docker داری)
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
python manage.py test --settings=config.test_settings -v 2
```

**قانون:** هرگز تست را بدون `--settings=config.test_settings` اجرا نکن (وگرنه روی Redis واقعی می‌نویسد).

### متغیرهای محیطی (`.env` در backend)
```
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
```

---

## ۵. نقشه راه فاز ۰ (وضعیت فعلی)

فاز ۰ = «اول همه‌چیز درست کار کند»، بدون بازنویسی.

| # | آیتم | وضعیت | یادداشت |
|---|---|---|---|
| ۱ | باگ refund (بازگرداندن stock در SHIPPED→REFUNDED) | ✅ انجام شد | `apps/commerce/views.py` → `update_status` |
| ۲ | Rate limiting روی auth | ✅ انجام شد | `apps/core/throttles.py` + Redis |
| ۳ | رفع N+1 در catalog + بازنویسی financial_report | ✅ انجام شد | `prefetch_related("stock_levels")` + `aggregate` |
| ۴ | انتقال سفارش‌ها از localStorage به سرور | ✅ انجام شد | ProfilePage از `/orders/` می‌خواند |
| ۵ | Refresh token + URL routing | ⬜ بعدی | مشکل: بعد از F5 در `/profile` به home برمی‌گردد. JWT بعد از ۲ ساعت expire می‌شود بدون refresh خودکار. |
| ۶ | تکمیل StoryModal + رفع ناسازگاری fallback استوری‌ها | ⬜ | در HomePage fallback هست ولی StoryModal `cms.config.stories` می‌گیرد |
| ۷ | rename `api.py` → `views.py` | ✅ انجام شد | همهٔ ۸ اپ |

### بعد از فاز ۰ (فاز ۱ — مقیاس)
- Celery + Redis broker
- PgBouncer/ProxySQL برای connection pooling
- Cursor pagination برای لیست‌های بزرگ
- CDN برای media/static
- Sentry + structured logging
- جداسازی Search/Discovery به سرویس جدا (Elasticsearch/Meilisearch)

---

## ۶. قواعد طلایی (نقض نکن)

1. **UI و CSS** پورت می‌شود، بازنویسی نمی‌شود. `styles.css`, `theme.css`, `cms.css`, `operations.css` دست نمی‌خورند.
2. **هیچ کد production بدون تست**. هر اپ حداقل ۳ تست happy-path + ۱ تست خطا.
3. **هیچ view در DRF منطق کسب‌وکار ندارد**. منطق در `services.py` (آینده) یا متد ViewSet. view فقط validate + call + serialize.
4. **هیچ N+1 مجاز نیست**. `select_related`/`prefetch_related` در همهٔ ViewSetها.
5. **هیچ endpoint بدون rate-limit یا permission**.
6. **هر اپ فقط از طریق service layer** با اپ دیگر حرف می‌زند (به‌جز ForeignKey که لازم است).
7. **کامنت و پیام خطا فارسی**، نام‌های کد انگلیسی.
8. **تست همیشه** با `--settings=config.test_settings`.
9. **بعد از هر تغییر، `__pycache__` را پاک کن** (مخصوصاً ویندوز):
   ```powershell
   Get-ChildItem -Path . -Recurse -Directory -Filter "__pycache__" | Remove-Item -Recurse -Force
   ```

---

## ۷. نکات فنی مهم که در طول کار یاد گرفتیم

- **`@action` در DRF** باید داخل بدنهٔ کلاس (با indentation درست) باشد، وگرنه router نمی‌بیند و URL 404 می‌دهد (بدون هیچ error).
- **`patch.object(ThrottleClass, "get_rate")`** در تست‌ها، نه `patch.object(ThrottleClass, "rate")`. `rate` class attribute نیست، در `__init__` روی instance ست می‌شود.
- **`@throttle_classes([...])`** باید **زیر** `@api_view` باشد (چسبیده به `def`).
- **`select_for_update()`** روی queryset ای که `prefetch_related` دارد، در MariaDB باگ می‌دهد. جدا بگیر.
- **`catalog.0005` migration** باید روی دیتابیس واقعی هم اعمال شود، نه فقط در تست.
- **tʰrottle rate در تست:** با `DEBUG=True` view کد ۲۰۰/۴۰۰ می‌دهد ولی throttle مستقل شمارش می‌کند و در n+1 ام ۴۲۹ می‌دهد.
- **دیتابیس واقعی vs تست:** تست DB را از صفر می‌سازد، پس migration اعمال نشده در DB واقعی را نمی‌بیند.

---

## ۸. باگ‌های شناخته‌شده که هنوز باز هستند

### P0 (باید در آیتم ۵ حل شوند)
- **Refresh token در فرانت:** `StorefrontApp` فقط `access` را در localStorage نگه می‌دارد؛ بعد از ۲ ساعت (انقضای access) درخواست‌های محافظت‌شده ۴۰۱ می‌دهند بدون refresh خودکار. باید `refresh` را هم ذخیره کند و در ۴۰۱ اول تلاش کند توکن را تجدید کند.
- **URL routing:** `page` state است، نه URL. در `/profile`, `/shop`, `/blog` بعد از F5 به home برمی‌گردد. باید React Router یا حداقل یک sync از URL به state اضافه شود.

### P1
- **StoryModal fallback:** `HomePage` وقتی `config.stories` خالی است از `fallbackStories` استفاده می‌کند و `setActiveStoryIndex` را ست می‌کند، ولی `StorefrontApp` می‌دهد `<StoryModal stories={cms.config.stories || []}>` → آرایه خالی → modal بسته. کلیک روی استوری در حالت fallback هیچ کاری نمی‌کند.
- **جستجو فقط ۲۴ محصول اول را می‌بیند:** `fetchCmsData` بدون pagination می‌خواند.
- **`fetchCmsProduct` fallback از اولین محصول دمو** برای badge/image/unit می‌گیرد.

### P2
- **CMS ۱۴ endpoint را بدون فیلتر در هر load() می‌خواند:** `allRows` تا page=100.
- **`localStorage` همچنان برای سبد خرید است:** باید در فاز ۱ به سرور منتقل شود.

---

## ۹. آنچه در فاز ۰ انجام شد (جزئیات)

### آیتم ۱ — باگ refund
`apps/commerce/views.py` → `update_status`:
- `self.get_object()` برای 404 استاندارد
- `Order.objects.select_for_update().get(pk=...)` داخل `transaction.atomic` برای جلوگیری از double refund
- بلوک سوم اضافه شد: `next_status == REFUNDED and previous_status in {SHIPPED, DELIVERED}` → `level.on_hand += item.quantity` و `StockMovement(Kind.RETURN)`
- ۳ تست regression اضافه شد (paid→refund, shipped→refund, delivered→refund)

### آیتم ۲ — Rate limiting
- `apps/core/throttles.py` با `_IdentThrottle` (base) + `CmsLoginThrottle` + `OtpRequestThrottle` + `OtpVerifyThrottle`
- نرخ‌ها در `settings.REST_FRAMEWORK["DEFAULT_THROTTLE_RATES"]`: `anon=300/min`, `cms_login=5/min`, `otp_request=3/min`, `otp_verify=5/min`
- Redis از روز اول در `CACHES["default"]` (db/1)
- `config/test_settings.py` برای تست روی LocMemCache
- ۳ تست throttle

### آیتم ۳ — N+1 و financial_report
- `ProductViewSet.queryset = Product.objects.select_related("category").prefetch_related("stock_levels")`
- `financial_report` → `orders_qs.count()` + `OrderItem.objects.filter(order__in=orders_qs).aggregate(Sum(F("unit_price") * F("quantity")))` به‌جای loop پایتونی

### آیتم ۴ — پروفایل از سرور
- `src/pages/ProfilePage.jsx` از `/orders/` با `Authorization: Bearer` می‌خواند
- `StorefrontApp.placeOrder` دیگر در `localStorage` ذخیره نمی‌کند
- prop `orders` از `ProfilePage` حذف شد

---

## ۱۰. تست‌ها (وضعیت فعلی)

- `apps/commerce/tests.py`: ۷ تست (checkout, refund×3, shipment, unavailable, ownership)
- `apps/identity/tests.py`: ۶ تست (mock OTP×3, throttle×3)
- `apps/catalog/tests.py`: ۶ تست (discount window, staff permissions)
- `apps/accounting/tests.py`: ۲ تست (P&L, unbalanced rejected)

اجرا: `python manage.py test --settings=config.test_settings -v 2` → همه باید pass شوند.

---

## ۱۱. چطور با AI جدید ادامه بدهم

پیام اول به AI جدید:

> «این فایل handoff پروژهٔ هایپرتو است. بخوانش و از آیتم ۵ فاز ۰ ادامه بده. قواعد طلایی در بخش ۶ را رعایت کن. قبل از هر کد، تحلیل کوتاه بده و صبر کن تأیید کنم.»

سپس:
- هر آیتم فاز ۰ را جدا انجام بده
- بعد از هر آیتم، یک commit بزن (اگر git راه انداختی)
- تست بگیر و pass شدن را چک کن
- فقط بعد از pass شدن، برو آیتم بعدی

---

## ۱۲. اطلاعات محرمانه (این‌ها را در این فایل ننویس)

- `DJANGO_SECRET_KEY` واقعی
- `DB_PASSWORD` واقعی
- کلیدهای API خارجی (درگاه پرداخت، پیامک، …)

این‌ها در `.env` لوکال هستند و در gitignore.

---

**آخرین به‌روزرسانی:** ۱۰ دسامبر ۲۰۲۶ — پایان آیتم ۴ فاز ۰
```

---

## نکته

فایل را ذخیره کن (نه در git اگر می‌خواهی، ولی حداقل لوکال داشته باش). در چت جدید، **همین فایل + یک جمله** «از آیتم ۵ ادامه بده» کافی است — نیازی نیست کل کد را دوباره بفرستی، AI جدید می‌تواند از تو بخواهد فقط فایل‌های مربوط به آیتم ۵ را بفرستی.

**پیشنهاد من:** قبل از رفتن به آیتم ۵، یک `git init` و commit اولیه بزن. اگر خواستی، دستورش را می‌دهم. اگر هم نمی‌خواهی، برویم مستقیم سر آیتم ۵ (refresh token + URL routing).