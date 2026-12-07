from django.core.validators import MinValueValidator
from django.db import models
from apps.catalog.models import Product


class StockLevel(models.Model):
    product = models.ForeignKey(Product, on_delete=models.PROTECT, related_name="stock_levels")
    location_code = models.CharField(max_length=80, default="main")
    on_hand = models.IntegerField(default=0, validators=[MinValueValidator(0)])
    reserved = models.PositiveIntegerField(default=0)
    reorder_point = models.PositiveIntegerField(default=0)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        constraints = [models.UniqueConstraint(fields=["product", "location_code"], name="unique_product_stock_location")]


class StockMovement(models.Model):
    class Kind(models.TextChoices):
        RECEIPT = "receipt", "Receipt"
        SALE = "sale", "Sale"
        RETURN = "return", "Return"
        ADJUSTMENT = "adjustment", "Adjustment"
        TRANSFER = "transfer", "Transfer"

    product = models.ForeignKey(Product, on_delete=models.PROTECT, related_name="stock_movements")
    kind = models.CharField(max_length=16, choices=Kind.choices)
    quantity_delta = models.IntegerField()
    reference = models.CharField(max_length=120, blank=True)
    note = models.CharField(max_length=300, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]
