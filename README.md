# هایپرتو

نمونهٔ فروشگاه فارسی ساخته‌شده با React/Vite و Django REST Framework.

## ساختار پروژه

- `frontend/`: رابط فروشگاه و CMS اختصاصی.
- `backend/`: API، مدیریت محتوای Django، احراز هویت و داده‌های MariaDB/SQLite.
- `frontend/src/App.jsx`: entry سبک React و اتصال `CmsProvider` به فروشگاه.
- `frontend/src/storefront/`: orchestration فروشگاه، CMS context و routeهای فروشگاه.
- `frontend/src/pages/`: صفحات Home، Shop، Blog، Checkout، Profile و Info.
- `frontend/src/components/`: layout، کارت محصول، سبد، ورود OTP و مودال استوری.
- `frontend/src/cms/`: پنل CMS مستقل در route `/cms`.

این ساختار صفحه‌محور و component محور است؛ منطق موجود در هر صفحه از layout و provider جدا شده و فایل قدیمی monolith نگه‌داری نشده است.

## اجرای فروشگاه

```powershell
cd frontend
npm install
npm run dev
```

فروشگاه در `http://localhost:5173/` و CMS در `http://localhost:5173/cms` در دسترس است.

## اجرای بک‌اند

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
python manage.py migrate
python manage.py createsuperuser
python manage.py runserver
```

API در `http://localhost:8000/api/v1/` و Django Admin فنی در `http://localhost:8000/admin/` در دسترس است.

## تنظیم MariaDB

مقادیر اتصال را در `backend/.env` تعیین کنید:

```dotenv
DB_ENGINE=mariadb
DB_NAME=hypereto
DB_USER=hypereto_db_user
DB_PASSWORD=replace-with-real-password
DB_HOST=127.0.0.1
DB_PORT=3308
CORS_ALLOWED_ORIGINS=http://localhost:5173,http://127.0.0.1:5173
```

فرانت‌اند این متغیر را می‌خواند:

```dotenv
VITE_API_BASE_URL=http://localhost:8000/api/v1
```

## CMS

برای مدیریت روزمره وارد `http://localhost:5173/cms` شو و با حساب staff/superuser وارد پنل اختصاصی شو. محصولات، دسته‌ها، مقاله‌ها، رسانه‌ها، سفارش‌ها و تنظیمات صفحهٔ اصلی در این CMS مدیریت می‌شوند.

راهنمای کامل در `CMS_GUIDE.md` آمده است. Django Admin فقط پنل فنی پشتیبان باقی مانده و CMS جایگزین استفادهٔ روزمرهٔ JSON/Django Admin است.

## مسیرهای اصلی API

- `GET/POST /api/v1/products/` و `GET/PUT/PATCH/DELETE /api/v1/products/{id}/`
- `GET/POST /api/v1/categories/`
- `GET/POST /api/v1/articles/`
- `GET/POST /api/v1/content-blocks/`
- `POST /api/v1/auth/cms/login/`
- `POST /api/v1/auth/otp/request/` و `POST /api/v1/auth/otp/verify/`
- `GET /api/v1/cms/summary/`
- `GET/POST /api/v1/cms/media/`

پرداخت بانکی و ثبت سفارش واقعی در storefront فعلاً پیاده‌سازی نشده است. OTP تصادفی است و در حالت DEBUG کد آزمایشی در پاسخ API نمایش داده می‌شود.
