from django.contrib import admin
from .models import DeliverySlot, Shipment


@admin.register(Shipment)
class ShipmentAdmin(admin.ModelAdmin):
    list_display = ["order", "carrier", "tracking_code", "status", "shipped_at", "delivered_at"]
    list_filter = ["status", "carrier"]
    search_fields = ["tracking_code", "order__id"]


@admin.register(DeliverySlot)
class DeliverySlotAdmin(admin.ModelAdmin):
    list_display = ["label", "starts_at", "ends_at", "capacity", "is_active"]
    list_filter = ["is_active"]
