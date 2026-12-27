from django.contrib.auth import get_user_model
from django.test import TestCase
from django.utils import timezone
from datetime import timedelta
from rest_framework.test import APIClient
from .models import Category, Product, ProductImage
from apps.inventory.models import StockMovement, StockLevel


class CatalogApiTests(TestCase):
    def setUp(self):
        self.category = Category.objects.create(name="لبنیات", slug="dairy")
        Product.objects.create(
            category=self.category,
            name="شیر تازه",
            slug="fresh-milk",
            sku="MILK-01",
            price=35000,
            compare_at_price=50000,
        )
        self.client = APIClient()

    def test_products_are_public_and_include_discount(self):
        response = self.client.get("/api/v1/products/")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["results"][0]["discount_percent"], 30)

    def test_product_writes_require_staff(self):
        payload = {"category": self.category.id, "name": "محصول جدید", "sku": "NEW-01", "price": 1000}
        self.assertIn(self.client.post("/api/v1/products/", payload).status_code, (401, 403))
        staff = get_user_model().objects.create_user(username="store-manager", password="local-test", is_staff=True, is_superuser=True)
        self.client.force_authenticate(staff)
        response = self.client.post("/api/v1/products/", payload)
        self.assertEqual(response.status_code, 201, response.data)

    def test_staff_can_see_inactive_products(self):
        Product.objects.create(
            category=self.category,
            name="محصول غیرفعال",
            slug="inactive-product",
            sku="INACTIVE-01",
            price=1000,
            is_active=False,
        )
        staff = get_user_model().objects.create_user(username="catalog-staff", password="local-test", is_staff=True)
        self.client.force_authenticate(staff)
        response = self.client.get("/api/v1/products/")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["count"], 2)

    def test_scheduled_discount_is_not_public_before_its_start(self):
        product = Product.objects.create(
            category=self.category,
            name="تخفیف آینده",
            slug="future-sale",
            sku="FUTURE-SALE",
            price=700,
            compare_at_price=1000,
            discount_starts_at=timezone.now() + timedelta(days=1),
        )
        response = self.client.get(f"/api/v1/products/{product.id}/")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["price"], 1000)
        self.assertIsNone(response.data["compare_at_price"])
        self.assertEqual(response.data["discount_percent"], 0)

    def test_scheduled_discount_applies_during_its_window(self):
        now = timezone.now()
        product = Product.objects.create(
            category=self.category,
            name="تخفیف فعال زمان‌دار",
            slug="active-sale-window",
            sku="ACTIVE-SALE",
            price=700,
            compare_at_price=1000,
            discount_starts_at=now - timedelta(hours=1),
            discount_ends_at=now + timedelta(hours=1),
        )
        response = self.client.get(f"/api/v1/products/{product.id}/")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["price"], 700)
        self.assertEqual(response.data["compare_at_price"], 1000)
        self.assertEqual(response.data["discount_percent"], 30)

    def test_product_availability_is_publicly_visible(self):
        product = Product.objects.create(
            category=self.category,
            name="ناموجود اما قابل نمایش",
            slug="visible-unavailable",
            sku="UNAVAILABLE-01",
            price=1000,
            is_available=False,
        )
        response = self.client.get(f"/api/v1/products/{product.id}/")
        self.assertEqual(response.status_code, 200)
        self.assertFalse(response.data["is_available"])


class ProductCursorPaginationTests(TestCase):
    """Cursor pagination برای anonymous — staff همچنان PageNumber دارد."""

    def setUp(self):
        self.category = Category.objects.create(name="لبنیات", slug="dairy")
        self.client = APIClient()

    def _make_products(self, count, prefix="prod"):
        return [
            Product.objects.create(
                category=self.category,
                name=f"محصول {prefix} {i}",
                slug=f"{prefix}-{i}",
                sku=f"{prefix.upper()}-{i:03d}",
                price=1000 + i,
            )
            for i in range(count)
        ]

    def test_anonymous_list_uses_cursor_pagination(self):
        """anonymous → CursorPagination: بدون count، دارای next/previous/results."""
        self._make_products(3)
        response = self.client.get("/api/v1/products/")
        self.assertEqual(response.status_code, 200)
        self.assertNotIn("count", response.data)
        self.assertIn("next", response.data)
        self.assertIn("previous", response.data)
        self.assertIn("results", response.data)
        self.assertEqual(len(response.data["results"]), 3)

    def test_staff_list_uses_page_number_pagination(self):
        """staff → PageNumberPagination: دارای count (CMS admin سالم)."""
        self._make_products(3)
        staff = get_user_model().objects.create_user(
            username="pg-staff", password="local-test", is_staff=True,
        )
        self.client.force_authenticate(staff)
        response = self.client.get("/api/v1/products/")
        self.assertEqual(response.status_code, 200)
        self.assertIn("count", response.data)
        self.assertEqual(response.data["count"], 3)

    def test_anonymous_can_follow_cursor_next(self):
        """با ۲۵ محصول (page_size=24)، next وجود دارد و صفحهٔ دوم یک آیتم دارد."""
        self._make_products(25)
        first = self.client.get("/api/v1/products/")
        self.assertEqual(first.status_code, 200)
        self.assertEqual(len(first.data["results"]), 24)
        self.assertIsNotNone(first.data["next"])
        self.assertIn("cursor=", first.data["next"])

        second = self.client.get(first.data["next"])
        self.assertEqual(second.status_code, 200)
        self.assertEqual(len(second.data["results"]), 1)
        self.assertIsNone(second.data["next"])

        first_ids = {item["id"] for item in first.data["results"]}
        second_ids = {item["id"] for item in second.data["results"]}
        self.assertEqual(first_ids & second_ids, set())

    def test_cursor_ordering_is_newest_first(self):
        """با ordering='-id'، جدیدترین محصول اول لیست بیاید."""
        items = self._make_products(3)
        response = self.client.get("/api/v1/products/")
        self.assertEqual(response.status_code, 200)
        result_ids = [item["id"] for item in response.data["results"]]
        self.assertEqual(result_ids, sorted(result_ids, reverse=True))
        self.assertEqual(result_ids[0], max(items, key=lambda p: p.id).id)



class ProductBrandFilterTests(TestCase):
    """فیلتر محصولات بر اساس برند — برای لینک Hero carousel به /shop?brand=X."""

    def setUp(self):
        self.category = Category.objects.create(name="لبنیات", slug="dairy")
        self.client = APIClient()
        Product.objects.create(category=self.category, name="شیر پاک", slug="milk", sku="MILK-1", price=1000, brand="پاک")
        Product.objects.create(category=self.category, name="ماست میهن", slug="yogurt", sku="YOG-1", price=2000, brand="میهن")
        Product.objects.create(category=self.category, name="بدون برند", slug="nobrand", sku="NOB-1", price=3000, brand="")

    def test_filter_by_brand_returns_only_that_brand(self):
        response = self.client.get("/api/v1/products/?brand=پاک")
        self.assertEqual(response.status_code, 200)
        names = [item["name"] for item in response.data["results"]]
        self.assertEqual(names, ["شیر پاک"])

    def test_filter_by_brand_empty_when_no_match(self):
        response = self.client.get("/api/v1/products/?brand=برند-ناموجود")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["results"], [])

    def test_search_includes_brand_field(self):
        response = self.client.get("/api/v1/products/?search=پاک")
        self.assertEqual(response.status_code, 200)
        names = [item["name"] for item in response.data["results"]]
        self.assertIn("شیر پاک", names)

class ProductImportTests(TestCase):
    """تست‌های import محصول از ZIP."""

    def setUp(self):
        self.client = APIClient()
        self.staff = get_user_model().objects.create_user(
            username="importer", password="x", is_staff=True, is_superuser=True,
        )
        self.client.force_authenticate(self.staff)

    def _make_zip(self, rows, images=None):
        import io, zipfile
        from openpyxl import Workbook
        images = images or {}
        wb = Workbook()
        ws = wb.active
        if rows:
            headers = list(rows[0].keys())
            ws.append(headers)
            for row in rows:
                ws.append([row.get(h, "") for h in headers])
        else:
            ws.append(["name", "category", "price"])
        xlsx_buf = io.BytesIO()
        wb.save(xlsx_buf)
        zip_buf = io.BytesIO()
        with zipfile.ZipFile(zip_buf, "w") as zf:
            zf.writestr("products.xlsx", xlsx_buf.getvalue())
            for name, data in images.items():
                zf.writestr(name, data)
        return zip_buf.getvalue()

    def _upload(self, zip_bytes):
        from django.core.files.uploadedfile import SimpleUploadedFile
        f = SimpleUploadedFile("products.zip", zip_bytes, content_type="application/zip")
        return self.client.post("/api/v1/products/import/", {"file": f}, format="multipart")

    def test_import_creates_with_auto_sku(self):
        zip_bytes = self._make_zip([
            {"name": "محصول ۱", "category": "لبنیات", "price": 1000},
            {"name": "محصول ۲", "category": "لبنیات", "price": 2000},
        ])
        response = self._upload(zip_bytes)
        self.assertEqual(response.status_code, 200, response.data)
        self.assertEqual(len(response.data["created"]), 2)
        self.assertEqual(
            [p["sku"] for p in response.data["created"]],
            ["HTO-100000", "HTO-100001"],
        )

    def test_import_uses_sku_from_excel(self):
        zip_bytes = self._make_zip([
            {"sku": "CUSTOM-1", "name": "محصول", "category": "لبنیات", "price": 1000},
        ])
        response = self._upload(zip_bytes)
        self.assertEqual(len(response.data["created"]), 1)
        self.assertEqual(response.data["created"][0]["sku"], "CUSTOM-1")

    def test_import_skips_empty_rows(self):
        zip_bytes = self._make_zip([
            {"name": "محصول ۱", "category": "لبنیات", "price": 1000},
            {"name": "", "category": "", "price": ""},
            {"name": "محصول ۲", "category": "لبنیات", "price": 2000},
        ])
        response = self._upload(zip_bytes)
        self.assertEqual(len(response.data["created"]), 2)
        self.assertEqual(response.data["skipped"], 1)

    def test_import_partial_failure(self):
        zip_bytes = self._make_zip([
            {"name": "خوب", "category": "لبنیات", "price": 1000},
            {"name": "بد", "category": "لبنیات", "price": ""},
        ])
        response = self._upload(zip_bytes)
        self.assertEqual(len(response.data["created"]), 1)
        self.assertEqual(len(response.data["failed"]), 1)
        self.assertEqual(response.data["failed"][0]["row"], 3)

    def test_import_auto_creates_category(self):
        zip_bytes = self._make_zip([
            {"name": "محصول", "category": "دستهٔ تازه", "price": 1000},
        ])
        response = self._upload(zip_bytes)
        self.assertEqual(len(response.data["created"]), 1)
        self.assertTrue(Category.objects.filter(name="دستهٔ تازه").exists())

    def test_import_with_image(self):
        png = b"\x89PNG\r\n\x1a\n" + b"\x00" * 20
        zip_bytes = self._make_zip(
            [{"name": "محصول", "category": "لبنیات", "price": 1000, "image_filename": "pic.png"}],
            images={"images/pic.png": png},
        )
        response = self._upload(zip_bytes)
        self.assertEqual(len(response.data["created"]), 1)
        product = Product.objects.get(name="محصول")
        self.assertTrue(product.image_url)
        self.assertIn("uploads/", product.image_url)

    def test_import_discount_percent(self):
        zip_bytes = self._make_zip([
            {"name": "محصول", "category": "لبنیات", "price": 1000,
             "discount_mode": "percent", "discount_percent": 20},
        ])
        self._upload(zip_bytes)
        product = Product.objects.get(name="محصول")
        self.assertEqual(product.price, 800)
        self.assertEqual(product.compare_at_price, 1000)

    def test_import_discount_manual(self):
        zip_bytes = self._make_zip([
            {"name": "محصول", "category": "لبنیات", "price": 1000,
             "discount_mode": "manual", "sale_price": 700},
        ])
        self._upload(zip_bytes)
        product = Product.objects.get(name="محصول")
        self.assertEqual(product.price, 700)
        self.assertEqual(product.compare_at_price, 1000)

    def test_import_jalali_date(self):
        zip_bytes = self._make_zip([
            {"name": "محصول", "category": "لبنیات", "price": 1000,
             "discount_mode": "percent", "discount_percent": 10,
             "discount_starts_at": "1403/09/30"},
        ])
        self._upload(zip_bytes)
        product = Product.objects.get(name="محصول")
        self.assertIsNotNone(product.discount_starts_at)

    def test_import_iso_date(self):
        zip_bytes = self._make_zip([
            {"name": "محصول", "category": "لبنیات", "price": 1000,
             "discount_mode": "percent", "discount_percent": 10,
             "discount_starts_at": "2026-12-20T10:00:00Z"},
        ])
        self._upload(zip_bytes)
        product = Product.objects.get(name="محصول")
        self.assertIsNotNone(product.discount_starts_at)

    def test_import_sets_stock(self):
        zip_bytes = self._make_zip([
            {"name": "محصول", "category": "لبنیات", "price": 1000, "stock_quantity": 15},
        ])
        self._upload(zip_bytes)
        from apps.inventory.models import StockLevel, StockMovement
        product = Product.objects.get(name="محصول")
        level = StockLevel.objects.get(product=product, location_code="main")
        self.assertEqual(level.on_hand, 15)
        self.assertTrue(
            StockMovement.objects.filter(product=product, quantity_delta=15).exists()
        )

    def test_import_requires_staff(self):
        regular = get_user_model().objects.create_user(username="regular", password="x")
        self.client.force_authenticate(regular)
        response = self._upload(self._make_zip([{"name": "x", "category": "y", "price": 1}]))
        self.assertEqual(response.status_code, 403)

    def test_import_duplicate_sku_fails(self):
        cat = Category.objects.create(name="لبنیات")
        Product.objects.create(category=cat, name="قبلی", sku="HTO-100000",
                              price=1000, slug="old")
        zip_bytes = self._make_zip([
            {"sku": "HTO-100000", "name": "جدید", "category": "لبنیات", "price": 1000},
        ])
        response = self._upload(zip_bytes)
        self.assertEqual(len(response.data["failed"]), 1)
        self.assertIn("تکراری", " ".join(response.data["failed"][0]["errors"]))

    def test_template_download(self):
        response = self.client.get("/api/v1/products/import-template/")
        self.assertEqual(response.status_code, 200)
        self.assertIn("spreadsheetml", response["Content-Type"])
        from openpyxl import load_workbook
        import io
        wb = load_workbook(io.BytesIO(response.content))
        ws = wb["products"]
        self.assertEqual(ws["A1"].value, "sku")
        self.assertEqual(ws["A2"].value, "HTO-100000")

    def test_template_starts_from_max(self):
        cat = Category.objects.create(name="لبنیات")
        Product.objects.create(category=cat, name="a", sku="HTO-100005", price=1, slug="a")
        response = self.client.get("/api/v1/products/import-template/")
        from openpyxl import load_workbook
        import io
        wb = load_workbook(io.BytesIO(response.content))
        self.assertEqual(wb["products"]["A2"].value, "HTO-100006")

    def test_import_with_multiple_images(self):
        png = b"\x89PNG\r\n\x1a\n" + b"\x00" * 20
        zip_bytes = self._make_zip(
            [{
                "name": "محصول چند عکس",
                "category": "لبنیات",
                "price": 1000,
                "image_filenames": "a.png, b.png",
            }],
            images={"a.png": png, "b.png": png},
        )
        response = self._upload(zip_bytes)
        self.assertEqual(len(response.data["created"]), 1)
        product = Product.objects.get(name="محصول چند عکس")
        self.assertTrue(product.image_url)
        self.assertEqual(product.images.count(), 1)
        extra = product.images.first()
        self.assertIn("uploads/", extra.image_url)

    def test_template_includes_image_filenames_and_category_dropdown(self):
        Category.objects.create(name="دستهٔ الف")
        Category.objects.create(name="دستهٔ ب")
        response = self.client.get("/api/v1/products/import-template/")
        self.assertEqual(response.status_code, 200)
        from openpyxl import load_workbook
        import io
        wb = load_workbook(io.BytesIO(response.content))
        ws = wb["products"]
        headers = [c.value for c in ws[1]]
        self.assertIn("image_filenames", headers)
        self.assertNotIn("image_filename", headers)
        self.assertIn("categories_list", wb.sheetnames)
        cat_ws = wb["categories_list"]
        names = [cat_ws.cell(row=r, column=1).value for r in range(2, cat_ws.max_row + 1)]
        self.assertIn("دستهٔ الف", names)
        self.assertIn("دستهٔ ب", names)
        dvs = list(ws.data_validations.dataValidation)
        self.assertTrue(any("categories_list" in (dv.formula1 or "") for dv in dvs))

class CategoryDeleteProtectionTests(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.staff = get_user_model().objects.create_user(
            username="del-staff", password="x", is_staff=True, is_superuser=True,
        )
        self.client.force_authenticate(self.staff)

    def test_delete_category_with_products_returns_400(self):
        cat = Category.objects.create(name="دارای محصول", slug="has-products")
        Product.objects.create(category=cat, name="P", slug="p", sku="P-1", price=1)
        response = self.client.delete(f"/api/v1/categories/{cat.id}/")
        self.assertEqual(response.status_code, 400)
        self.assertIn("detail", response.data)

    def test_delete_category_with_children_returns_400(self):
        parent = Category.objects.create(name="والد", slug="parent-x")
        Category.objects.create(name="فرزند", slug="child-x", parent=parent)
        response = self.client.delete(f"/api/v1/categories/{parent.id}/")
        self.assertEqual(response.status_code, 400)

    def test_delete_empty_leaf_category_returns_204(self):
        cat = Category.objects.create(name="برگ خالی", slug="leaf-empty")
        response = self.client.delete(f"/api/v1/categories/{cat.id}/")
        self.assertEqual(response.status_code, 204)


class ProductReorderPointTests(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.staff = get_user_model().objects.create_user(
            username="rp-staff", password="x", is_staff=True, is_superuser=True,
        )
        self.client.force_authenticate(self.staff)
        self.category = Category.objects.create(name="دستهٔ تست")

    def test_create_with_reorder_point(self):
        response = self.client.post("/api/v1/products/", {
            "category": self.category.id,
            "name": "محصول تست",
            "sku": "RP-1",
            "price": 1000,
            "reorder_point": 7,
        }, format="json")
        self.assertEqual(response.status_code, 201, response.data)
        self.assertEqual(response.data["reorder_point"], 7)
        level = StockLevel.objects.get(product_id=response.data["id"], location_code="main")
        self.assertEqual(level.reorder_point, 7)

    def test_update_reorder_point_does_not_change_stock_when_quantity_unchanged(self):
        product = Product.objects.create(
            category=self.category, name="P", slug="rp-p", sku="RP-2", price=1000,
        )
        StockLevel.objects.create(product=product, location_code="main", on_hand=10, reserved=2)
        # مقدار نمایش‌داده‌شده در فرم CMS = on_hand - reserved = 8
        response = self.client.patch(f"/api/v1/products/{product.id}/", {
            "reorder_point": 5,
            "stock_quantity": 8,
        }, format="json")
        self.assertEqual(response.status_code, 200, response.data)
        level = StockLevel.objects.get(product=product, location_code="main")
        self.assertEqual(level.reorder_point, 5)
        self.assertEqual(level.on_hand, 10)  # دست‌نخورده
        self.assertEqual(level.reserved, 2)
        self.assertFalse(StockMovement.objects.filter(product=product).exists())

    def test_negative_reorder_point_rejected(self):
        response = self.client.post("/api/v1/products/", {
            "category": self.category.id,
            "name": "P", "sku": "RP-3", "price": 1000, "reorder_point": -1,
        }, format="json")
        self.assertEqual(response.status_code, 400)


class ExportExcelTests(TestCase):
    def setUp(self):
        self.staff = get_user_model().objects.create_user(
            username="export-catalog-staff", password="x", is_staff=True, is_superuser=True,
        )
        self.client = APIClient()
        self.client.force_authenticate(self.staff)
        self.category = Category.objects.create(name="دستهٔ صادرات", slug="export-cat")

    def test_products_export_xlsx(self):
        Product.objects.create(
            category=self.category, name="محصول صادرات", slug="ex-p",
            sku="EX-1", price=5000, brand="برند تست",
        )
        response = self.client.get("/api/v1/products/export/")
        self.assertEqual(response.status_code, 200)
        self.assertIn("spreadsheetml", response["Content-Type"])
        from openpyxl import load_workbook
        import io
        wb = load_workbook(io.BytesIO(response.content))
        ws = wb["Products"]
        self.assertEqual(ws.max_row, 2)  # هدر + ۱ محصول
        self.assertEqual(ws["A1"].value, "شناسه")
        self.assertEqual(ws.cell(row=2, column=2).value, "محصول صادرات")
        self.assertEqual(ws.cell(row=2, column=3).value, "EX-1")

    def test_categories_export_xlsx(self):
        response = self.client.get("/api/v1/categories/export/")
        self.assertEqual(response.status_code, 200)
        self.assertIn("spreadsheetml", response["Content-Type"])
        from openpyxl import load_workbook
        import io
        wb = load_workbook(io.BytesIO(response.content))
        ws = wb["Categories"]
        self.assertEqual(ws["A1"].value, "شناسه")
        self.assertEqual(ws.max_row, 2)  # هدر + ۱ دسته

class BulkDeactivateTests(TestCase):
    def setUp(self):
        self.staff = get_user_model().objects.create_user(
            username="bulk-staff", password="x", is_staff=True, is_superuser=True,
        )
        self.client = APIClient()
        self.client.force_authenticate(self.staff)
        self.category = Category.objects.create(name="دستهٔ گروهی", slug="bulk-cat")

    def test_bulk_deactivate_products(self):
        p1 = Product.objects.create(category=self.category, name="P1", slug="p1", sku="B-1", price=1)
        p2 = Product.objects.create(category=self.category, name="P2", slug="p2", sku="B-2", price=1)
        response = self.client.post(
            "/api/v1/products/bulk-deactivate/",
            {"ids": [p1.id, p2.id]},
            format="json",
        )
        self.assertEqual(response.status_code, 200, response.data)
        self.assertEqual(response.data["updated"], 2)
        p1.refresh_from_db()
        p2.refresh_from_db()
        self.assertFalse(p1.is_active)
        self.assertFalse(p2.is_active)

    def test_bulk_deactivate_categories(self):
        c1 = Category.objects.create(name="دسته ۱", slug="c1")
        c2 = Category.objects.create(name="دسته ۲", slug="c2")
        response = self.client.post(
            "/api/v1/categories/bulk-deactivate/",
            {"ids": [c1.id, c2.id]},
            format="json",
        )
        self.assertEqual(response.status_code, 200, response.data)
        self.assertEqual(response.data["updated"], 2)
        c1.refresh_from_db()
        c2.refresh_from_db()
        self.assertFalse(c1.is_active)
        self.assertFalse(c2.is_active)

    def test_bulk_deactivate_invalid_payload_returns_400(self):
        response = self.client.post(
            "/api/v1/products/bulk-deactivate/",
            {"ids": "not-a-list"},
            format="json",
        )
        self.assertEqual(response.status_code, 400)


class ProductImageTests(TestCase):
    def setUp(self):
        self.staff = get_user_model().objects.create_user(
            username="img-staff", password="x", is_staff=True, is_superuser=True,
        )
        self.client = APIClient()
        self.client.force_authenticate(self.staff)
        self.category = Category.objects.create(name="دستهٔ عکس")

    def test_create_product_with_images(self):
        response = self.client.post("/api/v1/products/", {
            "category": self.category.id,
            "name": "محصول چند عکس",
            "sku": "IMG-1",
            "price": 1000,
            "images": [
                {"image_url": "http://localhost:8000/media/1.jpg", "alt": "عکس اول", "sort_order": 0},
                {"image_url": "http://localhost:8000/media/2.jpg", "alt": "عکس دوم", "sort_order": 1},
            ],
        }, format="json")
        self.assertEqual(response.status_code, 201, response.data)
        self.assertEqual(len(response.data["images"]), 2)
        product = Product.objects.get(sku="IMG-1")
        self.assertEqual(product.images.count(), 2)
        self.assertEqual(product.images.first().alt, "عکس اول")
        self.assertEqual(product.images.first().sort_order, 0)

    def test_update_replaces_images(self):
        product = Product.objects.create(
            category=self.category, name="P", slug="p-img", sku="IMG-2", price=1000,
        )
        ProductImage.objects.create(product=product, image_url="http://localhost:8000/media/old.jpg")
        response = self.client.patch(f"/api/v1/products/{product.id}/", {
            "images": [
                {"image_url": "http://localhost:8000/media/new.jpg", "alt": "جدید"},
            ],
        }, format="json")
        self.assertEqual(response.status_code, 200, response.data)
        product.refresh_from_db()
        self.assertEqual(product.images.count(), 1)
        self.assertEqual(product.images.first().image_url, "http://localhost:8000/media/new.jpg")

    def test_create_product_without_images_preserves_compat(self):
        response = self.client.post("/api/v1/products/", {
            "category": self.category.id,
            "name": "بدون عکس اضافی",
            "sku": "IMG-3",
            "price": 1000,
        }, format="json")
        self.assertEqual(response.status_code, 201)
        self.assertEqual(response.data["images"], [])

    def test_invalid_images_payload_rejected(self):
        response = self.client.post("/api/v1/products/", {
            "category": self.category.id,
            "name": "بد عکس",
            "sku": "IMG-4",
            "price": 1000,
            "images": "not-a-list",
        }, format="json")
        self.assertEqual(response.status_code, 400)

    def test_invalid_image_url_rejected(self):
        response = self.client.post("/api/v1/products/", {
            "category": self.category.id,
            "name": "URL بد",
            "sku": "IMG-5",
            "price": 1000,
            "images": [
                {"image_url": "not-a-url"},
            ],
        }, format="json")
        self.assertEqual(response.status_code, 400)

    def test_cascade_delete_product_deletes_images(self):
        product = Product.objects.create(
            category=self.category, name="P", slug="p-img2", sku="IMG-6", price=1000,
        )
        ProductImage.objects.create(product=product, image_url="http://localhost:8000/media/x.jpg")
        self.assertEqual(ProductImage.objects.count(), 1)
        product.delete()
        self.assertEqual(ProductImage.objects.count(), 0)