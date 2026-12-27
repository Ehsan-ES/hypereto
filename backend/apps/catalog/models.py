from django.core.validators import MinValueValidator
from django.db import models
from django.utils.text import slugify


class Category(models.Model):
    name = models.CharField(max_length=120)
    icon_name = models.CharField(max_length=60, default="category", blank=True)
    slug = models.SlugField(max_length=140, unique=True, blank=True)
    parent = models.ForeignKey("self", on_delete=models.PROTECT, null=True, blank=True, related_name="children")
    image_url = models.URLField(blank=True)
    is_active = models.BooleanField(default=True)
    sort_order = models.PositiveIntegerField(default=0)

    class Meta:
        ordering = ["sort_order", "name"]
        verbose_name_plural = "categories"

    def save(self, *args, **kwargs):
        if not self.slug:
            self.slug = slugify(self.name, allow_unicode=True)
        super().save(*args, **kwargs)

    def __str__(self):
        return self.name


class Product(models.Model):
    category = models.ForeignKey(Category, on_delete=models.PROTECT, related_name="products")
    name = models.CharField(max_length=220)
    brand = models.CharField(max_length=120, blank=True)
    icon_name = models.CharField(max_length=60, default="inventory_2", blank=True)
    slug = models.SlugField(max_length=240, unique=True, blank=True)
    sku = models.CharField(max_length=80, unique=True)
    description = models.TextField(blank=True)
    image_url = models.URLField(blank=True)
    price = models.PositiveBigIntegerField(validators=[MinValueValidator(0)])
    cost_price = models.PositiveBigIntegerField(default=0, validators=[MinValueValidator(0)])
    compare_at_price = models.PositiveBigIntegerField(null=True, blank=True)
    discount_starts_at = models.DateTimeField(null=True, blank=True)
    discount_ends_at = models.DateTimeField(null=True, blank=True)
    specifications = models.JSONField(default=dict, blank=True)
    unit = models.CharField(max_length=80, blank=True)
    is_active = models.BooleanField(default=True)
    is_available = models.BooleanField(default=True)
    is_featured = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-created_at"]

    def save(self, *args, **kwargs):
        if not self.slug:
            self.slug = slugify(self.name, allow_unicode=True)
        super().save(*args, **kwargs)

    @property
    def stock_quantity(self):
        return sum(level.on_hand - level.reserved for level in self.stock_levels.all())

    @property
    def reorder_point(self):
        """نقطهٔ سفارش انبار اصلی (location_code='main'). اگر StockLevel نبود، 0."""
        for level in self.stock_levels.all():
            if level.location_code == "main":
                return level.reorder_point
        return 0

    @property
    def discount_percent(self):
        if not self.discount_is_active:
            return 0
        return round((self.compare_at_price - self.price) * 100 / self.compare_at_price)

    @property
    def discount_is_active(self):
        if not self.compare_at_price or self.compare_at_price <= self.price:
            return False
        from django.utils import timezone
        now = timezone.now()
        return not (
            (self.discount_starts_at and now < self.discount_starts_at)
            or (self.discount_ends_at and now >= self.discount_ends_at)
        )

    @property
    def effective_price(self):
        if self.compare_at_price and not self.discount_is_active:
            return self.compare_at_price
        return self.price

    @property
    def effective_compare_at_price(self):
        return self.compare_at_price if self.discount_is_active else None

    def __str__(self):
        return self.name

class ProductImage(models.Model):
    """عکس‌های گالری اضافی محصول. تصویر اصلی در Product.image_url نگهداری می‌شود."""
    product = models.ForeignKey(Product, on_delete=models.CASCADE, related_name="images")
    image_url = models.URLField(max_length=500)
    alt = models.CharField(max_length=200, blank=True)
    sort_order = models.PositiveSmallIntegerField(default=0)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["sort_order", "id"]

    def __str__(self):
        return f"{self.product.name} — {self.image_url[:50]}"
