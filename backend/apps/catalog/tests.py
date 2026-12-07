from django.contrib.auth import get_user_model
from django.test import TestCase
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
        payload = {"category": 1, "name": "محصول جدید", "sku": "NEW-01", "price": 1000}
        self.assertIn(self.client.post("/api/v1/products/", payload).status_code, (401, 403))
        staff = get_user_model().objects.create_user(username="store-manager", password="local-test", is_staff=True)
        self.client.force_authenticate(staff)
        self.assertEqual(self.client.post("/api/v1/products/", payload).status_code, 201)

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
