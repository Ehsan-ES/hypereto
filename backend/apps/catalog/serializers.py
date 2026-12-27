from rest_framework import serializers
from .models import Category, Product, ProductImage


class CategorySerializer(serializers.ModelSerializer):
    class Meta:
        model = Category
        fields = ["id", "name", "slug", "parent", "image_url", "icon_name", "is_active", "sort_order"]

class ProductImageSerializer(serializers.ModelSerializer):
    class Meta:
        model = ProductImage
        fields = ["id", "image_url", "alt", "sort_order"]


class ProductImageInputSerializer(serializers.Serializer):
    """اعتبارسنجی ورودی images در payload محصول (فقط برای sync در ViewSet)."""
    image_url = serializers.URLField(max_length=500)
    alt = serializers.CharField(max_length=200, required=False, allow_blank=True, default="")
    sort_order = serializers.IntegerField(min_value=0, required=False, default=0)

class ProductSerializer(serializers.ModelSerializer):
    category_name = serializers.CharField(source="category.name", read_only=True)
    discount_percent = serializers.IntegerField(read_only=True)
    stock_quantity = serializers.IntegerField(read_only=True)
    stock_quantity = serializers.IntegerField(read_only=True)
    reorder_point = serializers.IntegerField(read_only=True)
    images = ProductImageSerializer(many=True, read_only=True)

    def get_fields(self):
        fields = super().get_fields()
        request = self.context.get("request")
        if not request or not request.user.is_staff:
            fields.pop("cost_price", None)
        return fields

    def validate(self, attrs):
        starts_at = attrs.get("discount_starts_at", getattr(self.instance, "discount_starts_at", None))
        ends_at = attrs.get("discount_ends_at", getattr(self.instance, "discount_ends_at", None))
        if starts_at and ends_at and starts_at >= ends_at:
            raise serializers.ValidationError({"discount_ends_at": "پایان تخفیف باید بعد از شروع آن باشد."})
        return attrs

    def to_representation(self, instance):
        data = super().to_representation(instance)
        request = self.context.get("request")
        if not request or not request.user.is_staff:
            data["price"] = instance.effective_price
            data["compare_at_price"] = instance.effective_compare_at_price
            data["discount_percent"] = instance.discount_percent
        return data

    class Meta:
        model = Product
        fields = [
            "id", "category", "category_name", "name", "brand", "slug", "sku", "description", "icon_name",
            "image_url", "price", "cost_price", "compare_at_price", "discount_starts_at", "discount_ends_at",
            "specifications", "discount_percent", "reorder_point", "images", "stock_quantity", "unit", "is_active", "is_available",
            "is_featured", "created_at", "updated_at",
        ]
