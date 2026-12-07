from rest_framework import serializers
from .models import DeliverySlot, Shipment


class ShipmentSerializer(serializers.ModelSerializer):
    class Meta:
        model = Shipment
        fields = [
            "id", "order", "carrier", "tracking_code", "status",
            "shipping_address", "shipped_at", "delivered_at", "created_at",
        ]


class DeliverySlotSerializer(serializers.ModelSerializer):
    class Meta:
        model = DeliverySlot
        fields = ["id", "label", "starts_at", "ends_at", "capacity", "is_active"]
