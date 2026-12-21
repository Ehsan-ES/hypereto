## HANDOFF کامل به‌روزشده — کپی کن و جایگزین کن

```markdown
# HANDOFF — هایپرتو (وضعیت پروژه در ۲۱ دسامبر ۲۰۲۶)

این فایل برای انتقال context به چت جدید AI است. اگر context چت قبلی پر شد،
این فایل را در پیام اول به AI جدید بده و بگو:
«این handoff است. تا اینجا کار کردیم. [تصمیم بعدی] را ادامه بده.»

---

## ۱. هدف پروژه

فروشگاه اینترنتی فارسی + پنل مدیریت (CMS). فاز ۰ تکمیل شد. فاز ۱ در حال انجام:
observability، celery، cursor pagination، HomePage v2 + بخش حراج، **مدیریت کاربران با نقش + مدیریت مشتریان** — همه ✅.

**تصمیم مهم:** بازنویسی از صفر انجام نمی‌شود. بک‌اند ریفکتور، فرانت پورت.

**تصمیم CDN:** کاربر گفت CDN لازم ندارم — media لوکال می‌مونه (`MEDIA_ROOT=BASE_DIR/media`). در production (DEBUG=False) باید nginx/serving جایگزین شود (deployment concern، نه کد).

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
- react-multi-date-picker ^4.5 (تقویم شمسی)
- بدون axios (fetch + authFetch + X-Request-ID)

**محیط:** Windows 10, VSCode, PowerShell

---

## ۳. ساختار پروژه

D:\hypereto-new
├── HANDOFF.md
├── .gitignore
├── backend
│ ├── config
│ │ ├── settings.py (HasRole default permission, throttle rates, CORS, Celery, Sentry)
│ │ ├── test_settings.py
│ │ ├── celery.py
│ │ ├── __init__.py
│ │ └── urls.py (routes: auth/register, auth/login, auth/me, cms/users, cms/customers, cms/media delete)
│ ├── apps
│ │ ├── core\
│ │ │ ├── roles.py (NEW: 5 role constants + labels)
│ │ │ ├── permissions.py (IsStaffOrReadOnly, HasRole, IsSuperAdmin, IsOrderManagerOrSuper, has_any_role)
│ │ │ ├── admin.py (NEW: CustomUserAdmin — UnicodeUsernameValidator حذف)
│ │ │ ├── middleware.py (RequestIDMiddleware)
│ │ │ ├── views.py (health, cms_summary)
│ │ │ ├── tasks.py (debug_task)
│ │ │ └── migrations/0001_roles.py (NEW: 5 groups ساخته می‌شوند)
│ │ ├── identity\
│ │ │ ├── models.py (NEW: CustomerProfile with phone_number)
│ │ │ ├── serializers.py (CmsUserSerializer multi-role, CustomerSerializer)
│ │ │ └── views.py (cms_login, request_otp, verify_otp + customer_register, customer_login, me, CmsUserViewSet, CustomerViewSet)
│ │ ├── catalog\ (filterset_fields=[category, is_featured, brand], required_roles)
│ │ ├── content\ (ContentBlock, BlogPost + cms_media_delete, cms_media_bulk_delete, required_roles)
│ │ ├── commerce\ (Order, OrderItem, required_roles=[order_manager, super_admin])
│ │ ├── inventory\ (StockLevel, StockMovement, required_roles=[inventory_manager, super_admin])
│ │ ├── fulfillment\ (Shipment, DeliverySlot, required_roles=[inventory_manager, super_admin])
│ │ └── accounting\ (Account, JournalEntry, JournalLine, required_roles=[accountant, super_admin])
│ ├── requirements.txt
│ └── manage.py
└── frontend
  └── src
    ├── pages\ (HomePage, ShopPage, BlogPage, CheckoutPage, ProfilePage, InfoPage, ProductPage)
    ├── components\ (MaterialIcon, ProductCard, CartDrawer, SiteHeader, SiteNavbar, SiteFooter, QuantityButton, SectionHeading, ProductDetailModal, LoginModal, StoryModal)
    ├── storefront\ (StorefrontApp, CmsContext, CmsProvider)
    ├── cms\
    │ ├── CmsApp.jsx (role-based menu, multi-role, sessionStorage page)
    │ ├── CmsPages.jsx (UsersPage, CustomersPage, DealEditor, SaleEditor, MediaPage with delete, HomeEditor with heroSlides2)
    │ ├── cms.css
    │ └── operations.css
    ├── authFetch.js
    ├── cmsApi.js
    ├── data.js
    ├── App.jsx, main.jsx
    ├── styles.css, theme.css
    └── home-v2.css (HeroCarousel, DealRailV2 border, CategoryTiles, Mega Menu, Shop scroll)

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

# worker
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

### ساختار نقش‌ها (بعد از migrate)
```python
# در python manage.py shell:
from django.contrib.auth import get_user_model
from django.contrib.auth.models import Group
User = get_user_model()
admin = User.objects.get(username="YOUR_ADMIN")
admin.groups.add(Group.objects.get(name="super_admin"))
```

**نکته:** `is_superuser=True` نیازی به گروه ندارد — همه‌چیز کار می‌کند.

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
| ۶ | StoryModal fallback | ✅ |
| P1-A | paginated fetch | ✅ |
| P1-B | neutral fallback | ✅ |

---

## ۶. فاز ۱ (مقیاس) — در حال انجام

| # | آیتم | وضعیت | یادداشت |
|---|---|---|---|
| ۱ | Sentry + structlog + X-Request-ID | ✅ | |
| ۲ | Celery + Redis broker | ✅ | |
| ۳ | Cursor pagination | ✅ | |
| ۴ | HomePage v2 + بخش حراج | ✅ | جزئیات در بخش ۱۲ |
| ۵ | CDN | ⏭️ skip توسط کاربر | |
| ۶ | **PgBouncer/ProxySQL** | ⬜ بعدی | connection pooling |
| ۷ | Elasticsearch/Meilisearch | ⬜ | Search/Discovery |

### کارهای اضافی این جلسه:

- **CMS:** Tab‌های جدا (بنر ۱ / بنر ۲ / پیشنهاد شگفت‌انگیز / حراج)، تخفیف داینامیک + preview، Jalali DatePicker با portal، فیلد stock_quantity، برچسب‌های واضح‌تر، parent دسته‌بندی، **مدیریت کاربران با نقش (multi-role)**، **صفحهٔ مشتریان**
- **رسانه:** حذف تک + حذف گروهی با checkbox
- **Navbar:** Mega Menu Digikala-style، هم‌عرض container، زیردسته‌ها + محصولات
- **HeroCarousel v2:** transform-based (نه scroll — باگ RTL)، ۳ اسلاید، وسط بزرگ‌تر، حلقه بی‌پایان، درگ موس/تاچ، دایره‌ها داخل اسلاید وسط، موبایل ۴/۳
- **DealRailV2:** drag + auto-scroll (بدون اسکرول افقی)، border 1px، تایمر قرمز pulse
- **ProductCard/Modal:** تک‌قیمتی برای بدون تخفیف، هم‌قد
- **ثبت‌نام مشتری:** ایمیل + رمز + شماره موبایل، LoginModal بازنویسی

---

## ۷. قواعد طلایی (نقض نکن)

1. **UI و CSS بقیه صفحات دست نمی‌خورد.** فقط HomePage بازطراحی شد.
2. **هیچ کد production بدون تست.** هر اپ حداقل ۳ تست happy + ۱ خطا.
3. **هیچ view در DRF منطق کسب‌وکار ندارد.** (services.py یا متد ViewSet)
4. **هیچ N+1 مجاز نیست.** select_related/prefetch_related.
5. **هیچ endpoint بدون rate-limit یا permission.**
6. **هر اپ فقط از طریق service layer با اپ دیگر حرف می‌زند.**
7. **کامنت و پیام خطا فارسی، نام‌های کد انگلیسی.**
8. **تست همیشه با `--settings=config.test_settings`.**
9. **بعد از هر تغییر، `__pycache__` را پاک کن.**
10. **بعد از هر آیتم، commit بزن.**

---

## ۸. نکات فنی مهم

### بک‌اند:

**نقش‌ها و مجوزها:**
- `apps/core/roles.py`: `ROLE_SUPER_ADMIN`, `ROLE_CONTENT`, `ROLE_ORDER`, `ROLE_INVENTORY`, `ROLE_ACCOUNTANT` + `ALL_ROLES`, `ROLE_LABELS`
- `HasRole` (DEFAULT_PERMISSION_CLASSES): خواندن آزاد، نوشتن → staff + عضو در `view.required_roles` (یا superuser)
- `has_any_role(*roles)`: factory — لیست برمی‌گرداند؛ هر دو فرمت `has_any_role("a", "b")` و `has_any_role(["a", "b"])` را قبول می‌کند
- `IsSuperAdmin`: فقط superuser یا عضو `super_admin`
- `IsOrderManagerOrSuper`: superuser یا `order_manager` یا `super_admin`
- `ViewSet.required_roles = [...]` → در `HasRole` چک می‌شود
- `@permission_classes(has_any_role("content_manager", "super_admin"))` → برای function views
- `DEFAULT_PERMISSION_CLASSES = ["apps.core.permissions.HasRole"]`
- Throttle rates: `customer_login: 10/min`, `customer_register: 3/min`

**مدیریت کاربران:**
- `CmsUserViewSet`: `queryset = User.objects.filter(is_staff=True)`, فقط super_admin، `http_method_names = ["get", "post", "patch", "head", "options"]` (بدون delete — فقط غیرفعال‌سازی)
- `CmsUserSerializer`: `roles` (لیست write_only) + `role_names` (لیست read) + `roles_display` (لیست ترجمه‌شده). `_apply_roles` فقط گروه‌های سیستمی را عوض می‌کند. `username = serializers.CharField(max_length=150, validators=[])` — override برای اجازهٔ فاصله/فارسی
- `CustomerViewSet`: `queryset = User.objects.filter(is_staff=False)`, فقط `IsOrderManagerOrSuper`, `http_method_names = ["get", "patch", "head", "options"]`
- `me` endpoint: `roles` (لیست) + `roles_display` (لیست) + `phone_number` (از profile)
- Django admin: `apps/core/admin.py` — `CustomUserAdmin` که `UnicodeUsernameValidator` را از `User._meta.get_field("username").validators` حذف می‌کند → اجازهٔ فاصله/فارسی در admin (بدون این، admin خطای «نام کاربری معتبر وارد کنید» می‌دهد)

**ثبت‌نام/ورود مشتری:**
- `POST /api/v1/auth/register/` — `{email, password, first_name, last_name, phone_number}` → User + CustomerProfile (اگر phone داده شد)
- `POST /api/v1/auth/login/` — `{email, password}` → `{access, refresh, user: {id, email, username, first_name, last_name, phone_number}}`
- `GET /api/v1/auth/me/` — نیاز به auth → همان ساختار + `is_staff, is_superuser, roles, roles_display`
- `CustomerProfile`: OneToOne با User، `related_name="profile"`, `phone_number` (max 20)
- `CustomerSerializer`: `phone_number = SerializerMethodField` → `obj.profile.phone_number`
- `username = email` برای مشتریان (یکتا در User)

**سایر:**
- `@action` در DRF داخل کلاس.
- `patch.object(ThrottleClass, "get_rate")` در تست‌ها.
- `update_stock_quantity`: `if quantity in (None, ""):` (fix اخیر) — `int("")` نمی‌دهد
- `CategoryViewSet.perform_create`: اگر `parent` falsy باشد، حذف می‌شود
- `ProductViewSet.filterset_fields = ["category", "is_featured", "brand"]`
- `ContentBlockFilter`: `content_page`, `placement`
- `cms_media_delete(name)`: حذف یک فایل؛ path traversal را چک می‌کند (`"/" in name` → 400)
- `cms_media_bulk_delete(names)`: حذف گروهی، `{deleted: [], failed: []}`
- `makemigrations` — همیشه فقط اپ‌های خودت: `python manage.py makemigrations catalog content identity commerce inventory fulfillment accounting core` (از `auth` نام نبر — چون admin.py validator را تغییر داده)

### فرانت:

**HeroCarousel v2 (`HomePage.jsx`):**
- **کاملاً self-contained inline styles** — بدون CSS کلاس (`.hero-carousel*` در `home-v2.css` legacy = cleanup candidate)
- `containerWidth` با `ResizeObserver` (`getBoundingClientRect().width`)
- `slideW = containerWidth * (isMobile ? 0.85 : 0.5)`, `gap = 16`, `step = slideW + gap`
- `transform: translateX(-shift)` + `transition: transform 0.5s cubic-bezier(0.22, 1, 0.36, 1)`
- ۲ clone در هر سر (`[...slides.slice(-2), ...slides, ...slides.slice(0, 2)]`) — حلقه بی‌پایان
- Wrap: `noTransition=true` + `index = index - count` (یا `+ count`)
- Pointer drag: `pointerdown/move/up` روی window، threshold = `Math.max(50, containerWidth * 0.08)`
- Dots داخل active slide (`isActive && isMulti`). موبایل: 4px، دسکتاپ: 6px؛ active: 10/16px
- موبایل: `aspectRatio: "4 / 3"`, `slideW = containerWidth * 0.85`, dots پایین‌تر (8px)
- Debug log یک‌بار در mount: `[HeroCarousel] mounted: { containerWidth, slideW, count, isMulti }`

**HomePage v2 ساختار:**
1. Hero #1 (از `config.heroSlides`)
2. DealRailV2 (`variant="deal"`, `dealProductIds`, `railSeconds`, id="offers")
3. CategoryTilesRow (`categories` — همه root + child)
4. Hero #2 (از `config.heroSlides2` — اگر خالی، fallback به `heroSlides`)
5. DealRailV2 (`variant="sale"`, `saleProductIds`, `saleSeconds`)

**HomePage props:** `changeCart, cart, setSelectedProduct, setQuickViewProduct` (فقط).

**`normalizeSlides(raw)`:** فیلتر `image.trim().length > 0`. Fallback → `fallbackHeroSlides` (در `data.js`).

**DealRailV2 — drag + auto-scroll (بدون اسکرول افقی، حلقهٔ بی‌پایان):**
- ۳ لایه: `.deal-rail-v2__viewport` (overflow:hidden) → `.deal-rail-v2__track` (translateX) → `.deal-rail-v2__item`
- **`direction: ltr` روی viewport الزامی است** — بدون آن در صفحهٔ RTL ترکِ `width: max-content` به لبهٔ راست anchor می‌شود و با هر `translateX` منفی سمت راست خالی می‌ماند (باگ «محصولات غیب می‌شوند»). این خط را حذف نکن.
- **کپی داینامیک:** `copies` state (اولیه ۸، clamp 4–12) — با `ResizeObserver` روی viewport + `MutationObserver` روی track محاسبه می‌شود: `needed = clamp(4, 12, ceil(vw/unit) + 2)`. تضمین می‌کند در هر لحظه سمت راست viewport پر باشد.
- **اندازه‌گیری `unit`:** `kids[count].getBoundingClientRect().left - kids[0].getBoundingClientRect().left` (فیزیکی، مستقل از RTL).
- **wrap:** `while (x <= -unit) x += unit; while (x > 0) x -= unit;` — همیشه `x ∈ (-unit, 0]`، مقاوم در برابر drag بزرگ و drift.
- **rAF loop:** `xRef.current -= (dt/1000) * 40` (۴۰px/s، وقتی `!paused && !dragging`)؛ `lastTimeRef` بعد از cleanup صفر می‌شود.
- `count < 2` → رندر استاتیک بدون انیمیشن.
- `paused` با `onMouseEnter`/`onMouseLeave` — هاور متوقف می‌کند.
- Drag: `pointerdown/move/up` روی viewport — `dragRef = {startX, x0}`.
- CSS: `.deal-rail-v2 { border: 1px solid var(--line); border-radius: 14px; padding: 16px; background: var(--paper) }` و `--sale` پس‌زمینه نارنجی کم‌رنگ + border نارنجی؛ `touch-action: pan-y` روی viewport.

**CategoryTilesRow:**
- `flex-wrap` (نه اسکرول افقی)، همه `categories`
- هر کارت: `category.image` → img، وگرنه `MaterialIcon(category.iconName)`
- **دسکتاپ:** آیتم ۱۹۶px، تصویر ۱۴۰px (border-radius ۱۸px)، نام ۱۴px، gap ۱۸px، padding ۱۴/۱۰
- **موبایل (`max-width: 640px`):** **۲ در ردیف** (`calc(50% - 5px)`)، تصویر `max-width: 140px`، نام ۱۳px، gap ۱۰px
- کلیک → `/shop?category=<name>`

**Navbar Mega Menu (`SiteNavbar.jsx`):**
- فقط روی آیتم `label === "محصولات"` (اگر CMS label را عوض کند، mega menu اعمال نمی‌شود → **TODO: شناسایی با `route === "shop"` یا `icon === "category"`**)
- `.nav-dropdown.mega-menu-wrapper { position: static }` + `.nav-inner { position: relative }` → `.mega-menu` هم‌عرض container
- **همهٔ root ها + زیردسته‌ها همزمان** (بدون نیاز به hover روی زیرمنو)
- ستون راست: roots با `onMouseEnter` → `setActiveRootId`
- پنل چپ: اگر `subs.length > 0` → گرید زیردسته‌ها با ۶ محصول هرکدام؛ اگر `subs.length === 0` → گرید محصولات مستقیم (تا ۱۲)
- `productsIn(cat)` = `products.filter(p => p.category === cat.name || p.categoryId === cat.id)`
- `useNavigate` + `goShop(params)` = `navigate("/shop?" + qs)`

**ProductCard / ProductDetailModal:**
- `old-price` فقط اگر `product.oldPrice > product.price`
- badge فقط اگر `product.discount > 0`
- CSS: `.product-card { height: 100%; display: flex; flex-direction: column }`, `.product-info { flex: 1; ... }`, `.product-card-actions { margin-top: auto }`, `.product-prices { min-height: 42px }` — همه هم‌قد

**CMS (`CmsPages.jsx`):**
- `heroSlides` tab: `{image, alt, brand}` — کلیک → `/shop?brand=<brand>` (خالی → `/shop`)
- `heroSlides2` tab: مستقل — اگر خالی، HomePage از `heroSlides` استفاده می‌کند
- **DealEditor** (تب «پیشنهاد شگفت‌انگیز»): `dealProductIds` checkbox + `railSeconds`
- **SaleEditor** (تب «حراج»): `saleProductIds` checkbox + `saleSeconds`
- **OfferEditor قبلی حذف شد** (`flashProductId, dealSeconds, flashSeconds, featuredSeconds` حذف)
- `schemas.products.fields`: `discount_mode` (none/percent/manual), `discount_starts_at/ends_at` نوع `jalali_datetime`, `stock_quantity` اضافه
- `discount_mode` dynamic fields:
  - `percent`: `price * (100 - discount_percent) / 100` → price، `compare_at_price = price اصلی`
  - `manual`: `sale_price` (< price اصلی) → price = sale_price، `compare_at_price = price اصلی`
  - `none`: price = قیمت اصلی، `compare_at_price = null`
- `EditModal` filter: فقط فیلدهای مربوطه به `discount_mode` نمایش. backdrop-click: `e.target === e.currentTarget` (بدون stopPropagation روی form) — تا DatePicker portal کار کند.
- `EditorField` Jalali: `<DatePicker portal editable={false} calendar={persian} locale={persian_fa} format="YYYY/MM/DD" ...>`
- `CategoriesPage`: باید `categories` prop پاس بگیرد
- جدول Categories: ستون دوم = نام parent (جستجو در `safeCategories` بر اساس `item.parent` id) یا `—`
- `EditorField` برای `category`: `categoryOptions.filter(c => !record?.id || c.id !== record.id)` — self-parent ممنوع
- برچسب‌ها: `unit` = «مقدار / وزن / حجم هر بسته»، `sku` = «کد محصول (SKU)»، `price` = «قیمت اصلی (قبل از تخفیف)»، `cost_price` = «قیمت خرید (اختیاری)»
- **UsersPage** (فقط super_admin): جدول کاربران، `UserEditModal` با multi-role checkbox chips، دکمه‌های غیرفعال/فعال‌سازی
- **CustomersPage** (super_admin + order_manager): جدول مشتریان با ستون موبایل (`dir="ltr" style={{ textAlign: "right" }}`)، جستجو با ایمیل/موبایل/نام، فعال/غیرفعال
- **MediaPage:** checkbox انتخاب + دکمهٔ حذف تک (X) + حذف گروهی + «انتخاب همه»
- **ROLE_OPTIONS:** ۵ نقش: `super_admin`, `content_manager`, `order_manager`, `inventory_manager`, `accountant`
- `toggleRole(roles, role)` helper

**CmsApp (`CmsApp.jsx`):**
- `MENU` = آرایهٔ ۴-عضوی `[id, title, icon, roles]`
- `page` در `sessionStorage` (`hypereto_cms_page`) — روی refresh حفظ می‌شود
- `me` state — از `auth/me/` در `useEffect` می‌آید
- **ترتیب effectها مهم:**
  1. `logout = useCallback([], [])`
  2. `load = useCallback([token, logout])`
  3. `useEffect` (session timeout) — `[token, logout]`
  4. `useEffect` (auth/me) — `[token, logout]`
  5. `useEffect` (load) — `[token, me, load]` ← **باید بعد از load باشد**
  6. `useEffect` (role guard) — `[me, page]`
- `if (!me) return <div className="cms-loading">در حال بارگذاری…</div>` — قبل از render
- `isSuper = me.is_superuser || (me.roles || []).includes("super_admin")`
- `allowed(roles) = isSuper || (me.roles || []).some(r => roles.includes(r))`
- `visibleMenu = MENU.filter(([, , , roles]) => allowed(roles))`
- `canSee(id)` — گیت route‌ها: `page === "users" && canSee("users") && <UsersPage ... />`
- `fetchSafe` در `load()` — 403 → fallback (`[]` یا `{}`)، بقیه خطاها propagate
- `api()` — `err.status = response.status` ست می‌کند (برای `fetchSafe`)
- Logout پاک‌سازی: `hypereto_cms_access`, `hypereto_cms_name`, `hypereto_cms_login_at`, `hypereto_cms_page`

**LoginModal:**
- `mode`: `login | register`
- register: `email, password, first_name, last_name, phone_number` → POST `auth/register/` → سپس POST `auth/login/`
- login: `email, password` → POST `auth/login/` → `onAuthenticated({access, refresh, user, identifier, channel: "password"})`
- **OTP flow حذف شد** — کاملاً ایمیل+رمز

**StorefrontApp:**
- `<HomePage changeCart cart setSelectedProduct setQuickViewProduct />` (بدون `openPage`, `setActiveStoryIndex`)
- `StoryModal` هنوز mount (با `resolveStories`) — ولی HomePage دیگر دکمه‌اش را نمی‌سازد

---

## ۹. باگ‌های باقی‌مانده

### P2
- CMS ۱۴ endpoint بدون فیلتر در هر load (allRows تا page=100) — performance (فاز ۲: lazy load)
- localStorage همچنان برای سبد خرید (فاز ۲)
- ProductRoute ممکن است flash بزند
- **Legacy hero slides:** اسلایدهای قدیمی با `{ title, desc, tag, button, bg, image }` → `normalizeSlides` به `{ image, alt: title, brand: "" }` → کلیک به `/shop`. برای فعال شدن brand، در CMS re-edit شود.
- **hero carousel CSS legacy:** کلاس‌های `.hero-carousel*` در `home-v2.css` هنوز هستند ولی استفاده نمی‌شوند. cleanup candidate.
- **`home-v2.css` legacy:** استایل‌های `.hero-grid`, `.hero-slide`, `.flash-card`, `.stories-*`, `.featured-*`, `.deal-rail*` (نه `.deal-rail-v2*`) هنوز در CSS هستند. دست‌نخورده (طبق قاعده ۱).
- **Mega menu وابسته به label «محصولات»** در `navItems` — fix آینده: شناسایی با `route === "shop"` یا `icon === "category"`.
- **`media` در production:** الان لوکال است، در `DEBUG=False` باید nginx/serving جایگزین شود.
- **CMS refactor:** `CmsPages.jsx` ~۹۰۰ خط — سنگین. گزینه‌های refactor:
  - B: شکستن فایل‌ها (بدون routing) — ۱-۲ ساعت
  - C: React Router برای CMS (`/cms/products` و...) — ۳-۴ ساعت، حذف کامل باگ page reset

### P1 / P0
هیچ. همه حل شدند.

---

## ۱۰. تست‌ها

- `apps/commerce/tests.py`: ۷ تست
- `apps/identity/tests.py`: ۷ تست
- `apps/catalog/tests.py`: ۱۰ تست
- `apps/accounting/tests.py`: ۲ تست
- `apps/core/tests_celery.py`: ۳ تست
- **مجموع: ۲۹ تست — همه pass**

فرانت: تست خودکار ندارد. فاز ۲: Vitest.

---

## ۱۱. دستور ادامه در چت جدید

> «این handoff است. تا اینجا تمام شده: فاز ۱ آیتم ۴ (HomePage v2 + بخش حراج) + CMS کامل + Navbar Mega Menu + مدیریت کاربران با نقش (multi-role) + مدیریت مشتریان + ثبت‌نام با ایمیل+رمز+موبایل + رسانه با حذف تک/گروهی + DealRailV2 با drag+auto-scroll + border 1px.
>
> **CDN به تصمیم کاربر skip شد.**
>
> قدم بعدی یکی از این‌ها (بسته به تصمیم کاربر):
> - فاز ۱ آیتم ۶: PgBouncer/ProxySQL (connection pooling)
> - فاز ۱ آیتم ۷: Search (Meilisearch)
> - Refactor CMS (شکستن CmsPages.jsx به فایل‌های کوچک‌تر یا React Router)
> - هر باگ/فیچر جدید که کاربر گفت
>
> قواعد طلایی بخش ۷ را رعایت کن. قبل از هر کد، تحلیل کوتاه بده و صبر کن تأیید کنم.»

---

## ۱۲. چیزهایی که در این جلسه (۲۱ دسامبر) اضافه شد

### بک‌اند:
- `apps/core/roles.py` (جدید)
- `apps/core/permissions.py` (HasRole, IsSuperAdmin, IsOrderManagerOrSuper, has_any_role)
- `apps/core/admin.py` (جدید — CustomUserAdmin)
- `apps/core/migrations/0001_roles.py` (جدید)
- `apps/identity/models.py` (CustomerProfile)
- `apps/identity/serializers.py` (CmsUserSerializer multi-role, CustomerSerializer)
- `apps/identity/views.py` (customer_register, customer_login, me, CmsUserViewSet, CustomerViewSet)
- `apps/catalog/views.py` (required_roles, update_stock_quantity fix)
- `apps/content/views.py` (cms_media_delete, cms_media_bulk_delete, required_roles)
- `apps/accounting/views.py` (required_roles)
- `config/urls.py` (routes جدید)
- `config/settings.py` (HasRole default, throttle rates, customer_login/customer_register)

### فرانت:
- `cms/CmsApp.jsx` (بازنویسی کامل — role-based menu, multi-role, sessionStorage page, effect order fix)
- `cms/CmsPages.jsx` (UsersPage, CustomersPage, DealEditor, SaleEditor, MediaPage rewrite, heroSlides2, multi-role chips, راست‌چین ایمیل/موبایل)
- `cms/cms.css` (multi-role chips, media delete, etc.)
- `pages/HomePage.jsx` (DealRailV2 drag+auto-scroll، HeroCarousel نهایی)
- `home-v2.css` (border 1px deal rails، Mega Menu، Shop scroll، Navbar tree)
- `components/SiteNavbar.jsx` (Mega Menu هم‌عرض container)
- `components/ProductCard.jsx` (single price)
- `components/ProductDetailModal.jsx` (single price)
- `components/LoginModal.jsx` (بازنویسی — email+password+phone)
```
### جلسهٔ دوم (همان تاریخ) — رفع باگ rail + بزرگ‌تر شدن دسته‌بندی‌ها

- **`HomePage.jsx` / `DealRailV2`:** بازنویسی کامل — `copies` داینامیک (۸ اولیه، clamp 4–12) با ResizeObserver+MutationObserver، `unit` از `getBoundingClientRect().left`، wrap با `while` در `(-unit, 0]`، `count < 2` استاتیک. (کد قدیمی `N×2` و `half = scrollWidth/2` حذف شد.)
- **`home-v2.css` / `.deal-rail-v2__viewport`:** **`direction: ltr` اضافه شد** — ریشهٔ باگ «خالی‌شدن سمت راست rail» در صفحهٔ RTL بود؛ ترک به لبهٔ راست anchor می‌شد. **این خط را حذف نکن.**
- **`home-v2.css` / `.category-tiles-row*`:** دسکتاپ بزرگ‌تر (آیتم ۱۴۸→۱۹۶، تصویر ۱۰۸→۱۴۰، نام ۱۳→۱۴)، موبایل ۴→**۲ در ردیف**، تصویر تا ۱۴۰px.
- بک‌اند: بدون تغییر. تست‌ها: بدون تغییر (۲۹ pass).

**قاعدهٔ جدید (به بخش ۷ اضافه کن):**
11. **در هر ترک `width: max-content` که داخل صفحهٔ RTL با `translateX` جابه‌جا می‌شود، viewport باید `direction: ltr` داشته باشد** — وگرنه anchor به راست، لبهٔ راست خالی می‌شود.