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


class StockLevelSummaryAndPaginationTests(TestCase):
    """تست‌های summary + pagination + PATCH reorder_point."""

    def setUp(self):
        self.staff = get_user_model().objects.create_user(
            username="inv-staff", password="x", is_staff=True, is_superuser=True,
        )
        self.client = APIClient()
        self.client.force_authenticate(self.staff)
        self.category = Category.objects.create(name="دستهٔ انبار")
        for i in range(30):
            product = Product.objects.create(
                category=self.category, name=f"محصول {i}", slug=f"inv-{i}",
                sku=f"INV-{i:03d}", price=1000, cost_price=500,
            )
            rp = 15 if i < 5 else 2
            StockLevel.objects.create(
                product=product, location_code="main",
                on_hand=10, reserved=0, reorder_point=rp,
            )

    def test_summary_returns_aggregates(self):
        response = self.client.get("/api/v1/stock-levels/summary/")
        self.assertEqual(response.status_code, 200, response.data)
        self.assertEqual(response.data["total_levels"], 30)
        self.assertEqual(response.data["total_value"], 30 * 10 * 500)
        self.assertEqual(response.data["low_stock_count"], 5)
        self.assertEqual(response.data["page_size"], 24)

    def test_stock_levels_pagination(self):
        response = self.client.get("/api/v1/stock-levels/")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(len(response.data["results"]), 24)
        self.assertEqual(response.data["count"], 30)
        self.assertIsNotNone(response.data["next"])
        page2 = self.client.get("/api/v1/stock-levels/?page=2")
        self.assertEqual(page2.status_code, 200)
        self.assertEqual(len(page2.data["results"]), 6)
        self.assertIsNone(page2.data["next"])

    def test_patch_reorder_point_only(self):
        level = StockLevel.objects.first()
        response = self.client.patch(
            f"/api/v1/stock-levels/{level.id}/",
            {"reorder_point": 99},
            format="json",
        )
        self.assertEqual(response.status_code, 200, response.data)
        level.refresh_from_db()
        self.assertEqual(level.reorder_point, 99)
        self.assertEqual(level.on_hand, 10)
        self.assertEqual(level.reserved, 0)