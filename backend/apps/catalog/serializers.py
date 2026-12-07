from rest_framework import serializers
from .models import Category, Product


class CategorySerializer(serializers.ModelSerializer):
    class Meta:
        model = Category
        fields = ["id", "name", "slug", "parent", "image_url", "icon_name", "is_active", "sort_order"]


class ProductSerializer(serializers.ModelSerializer):
    category_name = serializers.CharField(source="category.name", read_only=True)
    discount_percent = serializers.IntegerField(read_only=True)
    stock_quantity = serializers.IntegerField(read_only=True)

    def get_fields(self):
        fields = super().get_fields()
        request = self.context.get("request")
        if not request or not request.user.is_staff:
            fields.pop("cost_price", None)
        return fields

    class Meta:
        model = Product
        fields = [
            "id", "category", "category_name", "name", "brand", "slug", "sku", "description", "icon_name",
            "image_url", "price", "cost_price", "compare_at_price", "specifications", "discount_percent", "stock_quantity", "unit",
            "is_active", "is_featured", "created_at", "updated_at",
        ]
