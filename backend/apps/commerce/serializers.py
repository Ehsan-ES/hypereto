import random
import re
from django.db import transaction
from rest_framework import serializers
from apps.catalog.models import Product
from apps.inventory.models import StockLevel
from .models import Order, OrderItem


class OrderItemSerializer(serializers.ModelSerializer):
    def get_fields(self):
        fields = super().get_fields()
        request = self.context.get("request")
        if not request or not request.user.is_staff:
            fields.pop("unit_cost", None)
        return fields

    class Meta:
        model = OrderItem
        fields = ["id", "product", "product_name", "quantity", "unit_price", "unit_compare_price", "unit_cost", "line_total"]


class OrderSerializer(serializers.ModelSerializer):
    customer = serializers.CharField(source="customer.username", read_only=True)
    items = OrderItemSerializer(many=True, read_only=True)

    class Meta:
        model = Order
        fields = [
            "id", "invoice_number", "customer", "status", "subtotal", "shipping_fee", "discount_total", "total",
            "currency", "address_snapshot", "items", "created_at", "updated_at",
        ]

    
def _generate_invoice_number():
    """تولید شماره فاکتور ۴ رقمی یکتا. در صورت پر شدن ظرفیت، ValidationError."""
    from .models import Order
    used = set(Order.objects.values_list("invoice_number", flat=True))
    available = [str(n) for n in range(1000, 10000) if str(n) not in used]
    if not available:
        raise serializers.ValidationError(
            {"invoice_number": "ظرفیت شماره فاکتور (۱۰۰۰ تا ۹۹۹۹) پر شده است."}
        )
    return random.choice(available)

class OrderItemCreateSerializer(serializers.Serializer):
    product = serializers.IntegerField(min_value=1)
    quantity = serializers.IntegerField(min_value=1)


class OrderCreateSerializer(serializers.Serializer):
    items = OrderItemCreateSerializer(many=True, allow_empty=False)
    address_snapshot = serializers.JSONField()
    phone = serializers.CharField(required=False, allow_blank=True)

    def validate(self, attrs):
        snap = attrs.get("address_snapshot") or {}
        top_phone = (attrs.get("phone") or "").strip()
        snap_phone = (snap.get("phone") or "").strip()
        phone = top_phone or snap_phone
        if not re.fullmatch(r"^09\d{9}$", phone):
            raise serializers.ValidationError(
                {"phone": "شماره موبایل باید ۱۱ رقم و با ۰۹ شروع شود."}
            )
        attrs["phone"] = phone
        return attrs

    @transaction.atomic
    def create(self, validated_data):
        request = self.context["request"]
        requested = {}
        for item in validated_data["items"]:
            requested[item["product"]] = requested.get(item["product"], 0) + item["quantity"]

        products = Product.objects.filter(id__in=requested, is_active=True).in_bulk()
        if len(products) != len(requested):
            raise serializers.ValidationError({"items": "یک یا چند محصول معتبر یا فعال نیست."})

        levels = {}
        subtotal = 0
        for product_id, quantity in requested.items():
            product = products[product_id]
            if not product.is_available:
                raise serializers.ValidationError({"items": f"محصول «{product.name}» در حال حاضر ناموجود است."})
            level = StockLevel.objects.select_for_update().filter(product=product, location_code="main").first()
            if not level or level.on_hand - level.reserved < quantity:
                raise serializers.ValidationError({"items": f"موجودی کافی برای «{product.name}» وجود ندارد."})
            levels[product_id] = level
            subtotal += int(product.effective_price) * quantity

        subtotal_before_discount = 0
        for product_id, quantity in requested.items():
            product = products[product_id]
            effective_compare = product.effective_compare_at_price
            base = int(effective_compare) if effective_compare else int(product.effective_price)
            subtotal_before_discount += base * quantity
        discount_total = max(0, subtotal_before_discount - subtotal)

        shipping_fee = 0 if subtotal >= 700000 else 45000
        invoice_number = _generate_invoice_number()

        snap = dict(validated_data["address_snapshot"] or {})
        snap["phone"] = validated_data["phone"]  # اطمینان از هم‌خوانی

        order = Order.objects.create(
            customer=request.user,
            subtotal=subtotal,
            shipping_fee=shipping_fee,
            discount_total=discount_total,
            total=subtotal + shipping_fee,
            address_snapshot=snap,
            customer_phone=validated_data["phone"],
            invoice_number=invoice_number,
        )
        for product_id, quantity in requested.items():
            product = products[product_id]
            level = levels[product_id]
            level.reserved += quantity
            level.save(update_fields=["reserved", "updated_at"])
            OrderItem.objects.create(
                order=order,
                product=product,
                product_name=product.name,
                quantity=quantity,
                unit_price=product.effective_price,
                unit_compare_price=product.effective_compare_at_price,
                unit_cost=product.cost_price,
                line_total=product.effective_price * quantity,
            )
        return order