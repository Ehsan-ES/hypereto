from django.contrib.auth import get_user_model
from django.test import TestCase
from rest_framework.test import APIClient
from apps.catalog.models import Category, Product
from apps.inventory.models import StockLevel, StockMovement
from .models import Order, OrderItem


class OrderApiTests(TestCase):
    def test_customer_can_only_see_their_own_orders(self):
        user_model = get_user_model()
        customer = user_model.objects.create_user(username="customer")
        other_customer = user_model.objects.create_user(username="other-customer")
        Order.objects.create(customer=customer, total=1000)
        Order.objects.create(customer=other_customer, total=2000)

        client = APIClient()
        self.assertEqual(client.get("/api/v1/orders/").status_code, 401)
        client.force_authenticate(customer)
        response = client.get("/api/v1/orders/")

        self.assertEqual(response.status_code, 200)
        self.assertEqual(len(response.data["results"]), 1)
        self.assertEqual(response.data["results"][0]["total"], 1000)

    def test_customer_checkout_reserves_stock_and_snapshots_cost_privately(self):
        customer = get_user_model().objects.create_user(username="checkout-customer")
        category = Category.objects.create(name="خوراکی", slug="checkout-category")
        product = Product.objects.create(category=category, name="چای", slug="checkout-tea", sku="TEA-01", price=120000, cost_price=70000)
        level = StockLevel.objects.create(product=product, location_code="main", on_hand=5)
        client = APIClient()
        client.force_authenticate(customer)

        response = client.post("/api/v1/orders/", {
            "address_snapshot": {"address": "تهران", "phone": "09120000000"},
            "items": [{"product": product.id, "quantity": 2}],
        }, format="json")

        self.assertEqual(response.status_code, 201, response.data)
        self.assertEqual(response.data["subtotal"], 240000)
        self.assertNotIn("unit_cost", response.data["items"][0])
        self.assertEqual(OrderItem.objects.get().unit_cost, 70000)
        level.refresh_from_db()
        self.assertEqual(level.reserved, 2)

        staff = get_user_model().objects.create_user(username="finance-staff", is_staff=True, is_superuser=True)
        staff_client = APIClient()
        staff_client.force_authenticate(staff)
        status_response = staff_client.patch(f"/api/v1/orders/{response.data['id']}/status/", {"status": "paid"}, format="json")
        self.assertEqual(status_response.status_code, 200)
        report = staff_client.get("/api/v1/cms/reports/financial/")
        self.assertEqual(report.data["order_sales"], 240000)
        self.assertEqual(report.data["order_cost"], 140000)
        self.assertEqual(report.data["order_gross_profit"], 100000)

    def test_staff_shipment_reduces_on_hand_and_writes_stock_movement(self):
        staff = get_user_model().objects.create_user(username="shipment-admin", is_staff=True)
        customer = get_user_model().objects.create_user(username="shipment-customer")
        category = Category.objects.create(name="میوه", slug="shipment-category")
        product = Product.objects.create(category=category, name="سیب", slug="shipment-apple", sku="APPLE-01", price=50000)
        level = StockLevel.objects.create(product=product, location_code="main", on_hand=6, reserved=2)
        order = Order.objects.create(customer=customer, status=Order.Status.PROCESSING, subtotal=100000, total=145000)
        OrderItem.objects.create(order=order, product=product, product_name=product.name, quantity=2, unit_price=50000, unit_cost=20000, line_total=100000)
        client = APIClient()
        client.force_authenticate(staff)

        customer_client = APIClient()
        customer_client.force_authenticate(customer)
        direct_update = customer_client.patch(f"/api/v1/orders/{order.id}/", {"status": "shipped"}, format="json")
        self.assertEqual(direct_update.status_code, 405)

        response = client.patch(f"/api/v1/orders/{order.id}/status/", {"status": "shipped"}, format="json")

        self.assertEqual(response.status_code, 200, response.data)
        level.refresh_from_db()
        self.assertEqual(level.on_hand, 4)
        self.assertEqual(level.reserved, 0)
        self.assertEqual(StockMovement.objects.get().quantity_delta, -2)

    def test_unavailable_product_cannot_be_ordered(self):
        customer = get_user_model().objects.create_user(username="unavailable-customer")
        category = Category.objects.create(name="لوازم", slug="unavailable-category")
        product = Product.objects.create(
            category=category, name="ناموجود", slug="unavailable-product",
            sku="UNAVAILABLE-02", price=1000, is_available=False,
        )
        StockLevel.objects.create(product=product, location_code="main", on_hand=10)
        client = APIClient()
        client.force_authenticate(customer)

        response = client.post("/api/v1/orders/", {
            "address_snapshot": {"address": "تهران"},
            "items": [{"product": product.id, "quantity": 1}],
        }, format="json")

        self.assertEqual(response.status_code, 400)
        self.assertFalse(Order.objects.exists())

    def test_refund_from_shipped_restores_inventory(self):
        staff = get_user_model().objects.create_user(username="refund-shipped-admin", is_staff=True)
        customer = get_user_model().objects.create_user(username="refund-shipped-customer")
        category = Category.objects.create(name="مرجوعی ارسال", slug="refund-shipped-cat")
        product = Product.objects.create(
            category=category, name="کالای مرجوعی", slug="refund-shipped-prod",
            sku="REFUND-SHIPPED-01", price=50000,
        )
        # در حالت SHIPPED، on_hand قبلاً کم شده و reserved صفر است
        level = StockLevel.objects.create(product=product, location_code="main", on_hand=6, reserved=0)
        order = Order.objects.create(customer=customer, status=Order.Status.SHIPPED, subtotal=100000, total=145000)
        OrderItem.objects.create(
            order=order, product=product, product_name=product.name,
            quantity=2, unit_price=50000, unit_cost=20000, line_total=100000,
        )
        client = APIClient()
        client.force_authenticate(staff)

        response = client.patch(f"/api/v1/orders/{order.id}/status/", {"status": "refunded"}, format="json")

        self.assertEqual(response.status_code, 200, response.data)
        self.assertEqual(response.data["status"], "refunded")
        level.refresh_from_db()
        self.assertEqual(level.on_hand, 8)      # ۶ + ۲ برگشتی
        self.assertEqual(level.reserved, 0)
        movement = StockMovement.objects.get(kind=StockMovement.Kind.RETURN)
        self.assertEqual(movement.quantity_delta, 2)
        self.assertEqual(movement.reference, f"ORDER-{order.id}")

    def test_refund_from_delivered_restores_inventory(self):
        staff = get_user_model().objects.create_user(username="refund-delivered-admin", is_staff=True)
        customer = get_user_model().objects.create_user(username="refund-delivered-customer")
        category = Category.objects.create(name="مرجوعی تحویل", slug="refund-delivered-cat")
        product = Product.objects.create(
            category=category, name="کالای تحویل‌شده", slug="refund-delivered-prod",
            sku="REFUND-DELIVERED-01", price=30000,
        )
        level = StockLevel.objects.create(product=product, location_code="main", on_hand=4, reserved=0)
        order = Order.objects.create(customer=customer, status=Order.Status.DELIVERED, subtotal=90000, total=135000)
        OrderItem.objects.create(
            order=order, product=product, product_name=product.name,
            quantity=3, unit_price=30000, unit_cost=15000, line_total=90000,
        )
        client = APIClient()
        client.force_authenticate(staff)

        response = client.patch(f"/api/v1/orders/{order.id}/status/", {"status": "refunded"}, format="json")

        self.assertEqual(response.status_code, 200, response.data)
        level.refresh_from_db()
        self.assertEqual(level.on_hand, 7)      # ۴ + ۳ برگشتی
        self.assertEqual(StockMovement.objects.get(kind=StockMovement.Kind.RETURN).quantity_delta, 3)

    def test_refund_from_paid_releases_reservation_without_touching_on_hand(self):
        # تست رگرسیون: مرجوعی قبل از ارسال، فقط رزرو را آزاد می‌کند، نه on_hand را.
        staff = get_user_model().objects.create_user(username="refund-paid-admin", is_staff=True)
        customer = get_user_model().objects.create_user(username="refund-paid-customer")
        category = Category.objects.create(name="مرجوعی پرداخت", slug="refund-paid-cat")
        product = Product.objects.create(
            category=category, name="کالای پرداخت‌شده", slug="refund-paid-prod",
            sku="REFUND-PAID-01", price=50000,
        )
        level = StockLevel.objects.create(product=product, location_code="main", on_hand=10, reserved=3)
        order = Order.objects.create(customer=customer, status=Order.Status.PAID, subtotal=150000, total=150000)
        OrderItem.objects.create(
            order=order, product=product, product_name=product.name,
            quantity=3, unit_price=50000, unit_cost=20000, line_total=150000,
        )
        client = APIClient()
        client.force_authenticate(staff)

        response = client.patch(f"/api/v1/orders/{order.id}/status/", {"status": "refunded"}, format="json")

        self.assertEqual(response.status_code, 200, response.data)
        level.refresh_from_db()
        self.assertEqual(level.on_hand, 10)     # دست‌نخورده
        self.assertEqual(level.reserved, 0)     # آزاد شده
        self.assertFalse(StockMovement.objects.filter(kind=StockMovement.Kind.RETURN).exists())

class OrderExportTests(TestCase):
    def setUp(self):
        self.staff = get_user_model().objects.create_user(
            username="export-order-staff", password="x", is_staff=True, is_superuser=True,
        )
        self.client = APIClient()
        self.client.force_authenticate(self.staff)

    def test_orders_export_xlsx_and_status_filter(self):
        customer = get_user_model().objects.create_user(username="export-customer")
        Order.objects.create(customer=customer, status=Order.Status.PAID, subtotal=1000, total=1000)
        Order.objects.create(customer=customer, status=Order.Status.SHIPPED, subtotal=2000, total=2000)

        response = self.client.get("/api/v1/orders/export/")
        self.assertEqual(response.status_code, 200)
        self.assertIn("spreadsheetml", response["Content-Type"])
        from openpyxl import load_workbook
        import io
        wb = load_workbook(io.BytesIO(response.content))
        ws = wb["Orders"]
        self.assertEqual(ws.max_row, 3)  # هدر + ۲ سفارش

        filtered = self.client.get("/api/v1/orders/export/?status=paid")
        self.assertEqual(filtered.status_code, 200)
        wb = load_workbook(io.BytesIO(filtered.content))
        ws = wb["Orders"]
        self.assertEqual(ws.max_row, 2)  # هدر + ۱ سفارش