from django.contrib.auth import get_user_model
from django.test import TestCase
from rest_framework.test import APIClient
from apps.catalog.models import Category, Product
from .models import StockLevel, StockMovement


class InventoryApiTests(TestCase):
    def setUp(self):
        self.client = APIClient()
        staff = get_user_model().objects.create_user(username="inventory-admin", password="test", is_staff=True)
        self.client.force_authenticate(staff)
        category = Category.objects.create(name="انبار", slug="inventory-test")
        self.product = Product.objects.create(category=category, name="کالای آزمایشی", slug="stock-test", sku="STOCK-TEST", price=1000)
        self.level = StockLevel.objects.create(product=self.product, location_code="main", on_hand=8, reserved=2)

    def test_adjustment_updates_stock_and_records_a_movement(self):
        response = self.client.post("/api/v1/stock-levels/adjust/", {
            "product": self.product.id,
            "quantity_delta": 5,
            "kind": "receipt",
            "reference": "PO-12",
        }, format="json")
        self.assertEqual(response.status_code, 201)
        self.level.refresh_from_db()
        self.assertEqual(self.level.on_hand, 13)
        movement = StockMovement.objects.get()
        self.assertEqual(movement.quantity_delta, 5)
        self.assertEqual(movement.reference, "PO-12")

    def test_adjustment_cannot_reduce_stock_below_reserved_quantity(self):
        response = self.client.post("/api/v1/stock-levels/adjust/", {
            "product": self.product.id,
            "quantity_delta": -7,
            "kind": "adjustment",
        }, format="json")
        self.assertEqual(response.status_code, 400)
        self.level.refresh_from_db()
        self.assertEqual(self.level.on_hand, 8)
        self.assertFalse(StockMovement.objects.exists())
