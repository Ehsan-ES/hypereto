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
        fields = ["id", "product", "product_name", "quantity", "unit_price", "unit_cost", "line_total"]


class OrderSerializer(serializers.ModelSerializer):
    customer = serializers.CharField(source="customer.username", read_only=True)
    items = OrderItemSerializer(many=True, read_only=True)

    class Meta:
        model = Order
        fields = [
            "id", "customer", "status", "subtotal", "shipping_fee", "discount_total", "total",
            "currency", "address_snapshot", "items", "created_at", "updated_at",
        ]


class OrderItemCreateSerializer(serializers.Serializer):
    product = serializers.IntegerField(min_value=1)
    quantity = serializers.IntegerField(min_value=1)


class OrderCreateSerializer(serializers.Serializer):
    items = OrderItemCreateSerializer(many=True, allow_empty=False)
    address_snapshot = serializers.JSONField()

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

        shipping_fee = 0 if subtotal >= 700000 else 45000
        order = Order.objects.create(
            customer=request.user,
            subtotal=subtotal,
            shipping_fee=shipping_fee,
            total=subtotal + shipping_fee,
            address_snapshot=validated_data["address_snapshot"],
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
                unit_cost=product.cost_price,
                line_total=product.effective_price * quantity,
            )
        return order
