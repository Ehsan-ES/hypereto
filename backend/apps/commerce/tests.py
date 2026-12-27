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


class OrderDocumentTests(TestCase):
    def setUp(self):
        self.staff = get_user_model().objects.create_user(
            username="doc-staff", password="x", is_staff=True, is_superuser=True,
        )
        self.client = APIClient()
        self.client.force_authenticate(self.staff)

        self.customer = get_user_model().objects.create_user(
            username="doc-customer", password="x",
            first_name="علی", last_name="رضایی",
        )
        from apps.identity.models import CustomerProfile
        CustomerProfile.objects.create(user=self.customer, phone_number="09123456789")

        self.category = Category.objects.create(name="دستهٔ فاکتور")
        self.product = Product.objects.create(
            category=self.category, name="محصول فاکتور",
            slug="doc-p", sku="DOC-1", price=50000,
        )
        self.order = Order.objects.create(
            customer=self.customer,
            status=Order.Status.PAID,
            subtotal=100000,
            shipping_fee=45000,
            total=145000,
            address_snapshot={
                "address": "خیابان آزادی، پلاک ۱۲",
                "phone": "09123456789",
                "receiver_name": "گیرندهٔ تست",
                "province": "تهران",
                "city": "تهران",
            },
        )
        OrderItem.objects.create(
            order=self.order,
            product=self.product,
            product_name=self.product.name,
            quantity=2,
            unit_price=50000,
            unit_cost=30000,
            line_total=100000,
        )

    def test_thermal_invoice_returns_html(self):
        response = self.client.get(f"/api/v1/orders/{self.order.id}/thermal-invoice/")
        self.assertEqual(response.status_code, 200)
        self.assertIn("text/html", response["Content-Type"])
        content = response.content.decode("utf-8")
        self.assertIn(f"#{self.order.id}", content)
        self.assertIn("محصول فاکتور", content)
        self.assertIn("گیرندهٔ تست", content)
        self.assertIn("خیابان آزادی", content)

    def test_thermal_invoice_autoprint(self):
        response = self.client.get(f"/api/v1/orders/{self.order.id}/thermal-invoice/?autoprint=1")
        self.assertEqual(response.status_code, 200)
        content = response.content.decode("utf-8")
        self.assertIn("window.print()", content)

    def test_shipping_label_returns_html(self):
        response = self.client.get(f"/api/v1/orders/{self.order.id}/shipping-label/")
        self.assertEqual(response.status_code, 200)
        self.assertIn("text/html", response["Content-Type"])
        content = response.content.decode("utf-8")
        self.assertIn(f"#{self.order.id}", content)
        self.assertIn("گیرندهٔ تست", content)
        self.assertIn("خیابان آزادی", content)

    def test_shipping_label_fallback_when_snapshot_empty(self):
        self.order.address_snapshot = {}
        self.order.save()
        response = self.client.get(f"/api/v1/orders/{self.order.id}/shipping-label/")
        self.assertEqual(response.status_code, 200)
        content = response.content.decode("utf-8")
        self.assertIn("علی رضایی", content)
        self.assertIn("۰۹۱۲۳۴۵۶۷۸۹", content)

    def test_documents_require_staff(self):
        regular = get_user_model().objects.create_user(username="doc-regular", password="x")
        self.client.force_authenticate(regular)
        response = self.client.get(f"/api/v1/orders/{self.order.id}/thermal-invoice/")
        self.assertEqual(response.status_code, 403)

class InvoiceNumberAndComparePriceTests(TestCase):
    def setUp(self):
        self.customer = get_user_model().objects.create_user(
            username="inv-test-cust", password="x",
        )
        self.category = Category.objects.create(name="دستهٔ فاکتور ۲")
        self.product = Product.objects.create(
            category=self.category,
            name="محصول تخفیف‌دار",
            slug="disc-p",
            sku="DISC-1",
            price=40000,
            compare_at_price=50000,
        )
        StockLevel.objects.create(
            product=self.product, location_code="main", on_hand=100, reserved=0,
        )
        self.client = APIClient()

    def test_order_gets_4_digit_unique_invoice_number(self):
        self.client.force_authenticate(self.customer)
        payload = {
            "address_snapshot": {"address": "تهران"},
            "phone": "09123456789",
            "items": [{"product": self.product.id, "quantity": 1}],
        }
        r1 = self.client.post("/api/v1/orders/", payload, format="json")
        self.assertEqual(r1.status_code, 201, r1.data)
        self.assertIsNotNone(r1.data["invoice_number"])
        self.assertEqual(len(str(r1.data["invoice_number"])), 4)

        r2 = self.client.post("/api/v1/orders/", payload, format="json")
        self.assertEqual(r2.status_code, 201)
        self.assertNotEqual(r1.data["invoice_number"], r2.data["invoice_number"])

    def test_order_item_snapshots_compare_price_and_discount_total(self):
        self.client.force_authenticate(self.customer)
        response = self.client.post("/api/v1/orders/", {
            "address_snapshot": {"address": "تهران"},
            "phone": "09123456789",
            "items": [{"product": self.product.id, "quantity": 2}],
        }, format="json")
        self.assertEqual(response.status_code, 201, response.data)
        order = Order.objects.get(pk=response.data["id"])
        item = order.items.first()
        self.assertEqual(item.unit_price, 40000)
        self.assertEqual(item.unit_compare_price, 50000)
        self.assertEqual(order.discount_total, 20000)  # (50000-40000)*2

    def test_invoice_html_shows_invoice_number_and_prices(self):
        staff = get_user_model().objects.create_user(
            username="inv-doc-staff", password="x", is_staff=True, is_superuser=True,
        )
        order = Order.objects.create(
            customer=self.customer,
            status=Order.Status.PAID,
            subtotal=40000,
            total=40000,
            invoice_number="4821",
        )
        OrderItem.objects.create(
            order=order,
            product=self.product,
            product_name=self.product.name,
            quantity=1,
            unit_price=40000,
            unit_compare_price=50000,
            line_total=40000,
        )
        self.client.force_authenticate(staff)
        response = self.client.get(f"/api/v1/orders/{order.id}/thermal-invoice/")
        self.assertEqual(response.status_code, 200)
        content = response.content.decode("utf-8")
        self.assertIn("فاکتور #4821", content)
        self.assertIn("۴۰,۰۰۰", content)  # unit price
        self.assertIn("۵۰,۰۰۰", content)  # compare price
        self.assertIn("<del", content)  # strikethrough markup

    def test_invoice_falls_back_to_order_id_when_no_invoice_number(self):
        staff = get_user_model().objects.create_user(
            username="inv-fallback-staff", password="x", is_staff=True, is_superuser=True,
        )
        order = Order.objects.create(
            customer=self.customer,
            status=Order.Status.PAID,
            subtotal=40000,
            total=40000,
            invoice_number=None,
        )
        self.client.force_authenticate(staff)
        response = self.client.get(f"/api/v1/orders/{order.id}/thermal-invoice/")
        self.assertEqual(response.status_code, 200)
        content = response.content.decode("utf-8")
        self.assertIn(f"فاکتور #{order.id}", content)

class CheckoutPhoneTests(TestCase):
    def setUp(self):
        self.customer = get_user_model().objects.create_user(
            username="chk@example.com", email="chk@example.com", password="x",
        )
        self.category = Category.objects.create(name="دسته چک", slug="chk-cat")
        self.product = Product.objects.create(
            category=self.category, name="محصول چک", slug="chk-prod",
            sku="CHK-1", price=10000,
        )
        StockLevel.objects.create(product=self.product, location_code="main", on_hand=10)
        self.client = APIClient()
        self.client.force_authenticate(self.customer)

    def test_checkout_requires_phone(self):
        r = self.client.post("/api/v1/orders/", {
            "address_snapshot": {"address": "تهران"},
            "items": [{"product": self.product.id, "quantity": 1}],
        }, format="json")
        self.assertEqual(r.status_code, 400)
        self.assertIn("phone", str(r.data))

    def test_checkout_rejects_email_as_phone(self):
        r = self.client.post("/api/v1/orders/", {
            "address_snapshot": {"address": "تهران", "phone": "chk@example.com"},
            "items": [{"product": self.product.id, "quantity": 1}],
        }, format="json")
        self.assertEqual(r.status_code, 400)

    def test_checkout_accepts_top_level_phone(self):
        r = self.client.post("/api/v1/orders/", {
            "address_snapshot": {"address": "تهران"},
            "phone": "09123456789",
            "items": [{"product": self.product.id, "quantity": 1}],
        }, format="json")
        self.assertEqual(r.status_code, 201, r.data)
        order = Order.objects.get(pk=r.data["id"])
        self.assertEqual(order.customer_phone, "09123456789")
        self.assertEqual(order.address_snapshot["phone"], "09123456789")

    def test_checkout_backward_compat_snapshot_phone(self):
        r = self.client.post("/api/v1/orders/", {
            "address_snapshot": {"address": "تهران", "phone": "09123456789"},
            "items": [{"product": self.product.id, "quantity": 1}],
        }, format="json")
        self.assertEqual(r.status_code, 201, r.data)
        order = Order.objects.get(pk=r.data["id"])
        self.assertEqual(order.customer_phone, "09123456789")


class InvoicePhoneNeverEmailTests(TestCase):
    def setUp(self):
        self.staff = get_user_model().objects.create_user(
            username="invp-staff", password="x", is_staff=True, is_superuser=True,
        )
        self.customer = get_user_model().objects.create_user(
            username="invp-cust@example.com", email="invp-cust@example.com", password="x",
        )
        from apps.identity.models import CustomerProfile
        CustomerProfile.objects.create(user=self.customer, phone_number="09123456789")
        self.category = Category.objects.create(name="دسته فاکتور تلفن")
        self.product = Product.objects.create(
            category=self.category, name="کالا", slug="invp-p",
            sku="INVP-1", price=10000,
        )
        self.order = Order.objects.create(
            customer=self.customer, status=Order.Status.PAID,
            subtotal=10000, total=10000,
            address_snapshot={
                "address": "تهران", "phone": "09123456789",
                "receiver_name": "گیرنده",
            },
            customer_phone="09123456789",
        )
        OrderItem.objects.create(
            order=self.order, product=self.product,
            product_name="کالا", quantity=1,
            unit_price=10000, line_total=10000,
        )
        self.client = APIClient()
        self.client.force_authenticate(self.staff)

    def test_invoice_shows_phone_never_email(self):
        r = self.client.get(f"/api/v1/orders/{self.order.id}/thermal-invoice/")
        content = r.content.decode("utf-8")
        self.assertIn("۰۹۱۲۳۴۵۶۷۸۹", content)
        self.assertNotIn("invp-cust@example.com", content)

    def test_label_shows_phone_never_email(self):
        r = self.client.get(f"/api/v1/orders/{self.order.id}/shipping-label/")
        content = r.content.decode("utf-8")
        self.assertIn("۰۹۱۲۳۴۵۶۷۸۹", content)
        self.assertNotIn("invp-cust@example.com", content)

    def test_customer_phone_beats_snapshot(self):
        self.order.customer_phone = "09000000000"
        self.order.address_snapshot["phone"] = "09111111111"
        self.order.save()
        r = self.client.get(f"/api/v1/orders/{self.order.id}/thermal-invoice/")
        content = r.content.decode("utf-8")
        self.assertIn("۰۹۰۰۰۰۰۰۰۰۰", content)
        self.assertNotIn("۰۹۱۱۱۱۱۱۱۱۱", content)

    def test_email_in_snapshot_is_ignored_and_falls_back_to_profile(self):
        self.order.customer_phone = ""
        self.order.address_snapshot["phone"] = "invp-cust@example.com"
        self.order.save()
        r = self.client.get(f"/api/v1/orders/{self.order.id}/thermal-invoice/")
        content = r.content.decode("utf-8")
        self.assertIn("۰۹۱۲۳۴۵۶۷۸۹", content)
        self.assertNotIn("invp-cust@example.com", content)