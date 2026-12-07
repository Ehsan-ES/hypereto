from django.contrib import admin
from .models import StockLevel, StockMovement


@admin.register(StockLevel)
class StockLevelAdmin(admin.ModelAdmin):
    list_display = ["product", "location_code", "on_hand", "reserved", "reorder_point", "updated_at"]
    list_filter = ["location_code"]
    search_fields = ["product__name", "product__sku"]


@admin.register(StockMovement)
class StockMovementAdmin(admin.ModelAdmin):
    list_display = ["product", "kind", "quantity_delta", "reference", "created_at"]
    list_filter = ["kind", "created_at"]
    search_fields = ["product__name", "reference"]
