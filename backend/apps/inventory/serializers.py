from rest_framework import serializers
from .models import StockLevel, StockMovement


class StockLevelSerializer(serializers.ModelSerializer):
    product_name = serializers.CharField(source="product.name", read_only=True)

    class Meta:
        model = StockLevel
        fields = ["id", "product", "product_name", "location_code", "on_hand", "reserved", "reorder_point", "updated_at"]


class StockMovementSerializer(serializers.ModelSerializer):
    product_name = serializers.CharField(source="product.name", read_only=True)

    class Meta:
        model = StockMovement
        fields = ["id", "product", "product_name", "kind", "quantity_delta", "reference", "note", "created_at"]
