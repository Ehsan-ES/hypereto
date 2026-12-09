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
