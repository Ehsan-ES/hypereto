from django.contrib.auth import get_user_model
from django.test import TestCase
from django.utils import timezone
from datetime import timedelta
from rest_framework.test import APIClient
from .models import Category, Product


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
        staff = get_user_model().objects.create_user(username="store-manager", password="local-test", is_staff=True)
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