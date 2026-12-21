import io
from itertools import product  # (فعلی)

from django.db import transaction
from django.http import HttpResponse
from rest_framework import filters, status, viewsets
from rest_framework.decorators import action
from django_filters.rest_framework import DjangoFilterBackend
from rest_framework.exceptions import ValidationError
from rest_framework.pagination import CursorPagination, PageNumberPagination
from rest_framework.response import Response
from apps.inventory.models import StockLevel, StockMovement
from .models import Category, Product
from .serializers import CategorySerializer, ProductSerializer
from .services import import_products_from_zip, build_import_template
from .throttles import ProductImportThrottle


class ProductCursorPagination(CursorPagination):
    """Cursor pagination برای لیست محصولات storefront (غیر staff).

    ordering = "-id" → جدیدترین محصول اول.
    مزیت نسبت به PageNumber: بدون OFFSET روی DBهای بزرگ، ثبات نتیجه هنگام
    اضافه/حذف محصول در میانهٔ صفحه‌بندی.

    Staff (CMS admin) از PageNumberPagination استفاده می‌کند — ?page=N و count
    آن دست‌نخورده می‌ماند (بخش get_paginator در ProductViewSet).
    """
    page_size = 24
    ordering = "-id"


class CategoryViewSet(viewsets.ModelViewSet):
    queryset = Category.objects.select_related("parent")
    serializer_class = CategorySerializer
    filter_backends = [filters.SearchFilter, filters.OrderingFilter]
    search_fields = ["name"]
    ordering_fields = ["name", "sort_order"]
    required_roles = ["content_manager", "super_admin"]    


    def get_queryset(self):
        queryset = super().get_queryset()
        if self.request.user and self.request.user.is_staff:
            return queryset
        return queryset.filter(is_active=True)

    def perform_create(self, serializer):
        data = dict(serializer.validated_data)
        if not data.get("parent"):
            data.pop("parent", None)
        serializer.save(**data)


class ProductViewSet(viewsets.ModelViewSet):
    queryset = Product.objects.select_related("category").prefetch_related("stock_levels")
    serializer_class = ProductSerializer
    filter_backends = [DjangoFilterBackend, filters.SearchFilter, filters.OrderingFilter]
    search_fields = ["name", "description", "sku", "category__name", "brand"]
    ordering_fields = ["price", "created_at", "name"]
    filterset_fields = ["category", "is_featured", "brand"]
    pagination_class = ProductCursorPagination
    required_roles = ["content_manager", "super_admin"]

    @property
    def paginator(self):
        """staff → PageNumberPagination (CMS admin، دارای count).
        غیر staff → ProductCursorPagination (storefront، سریع، بدون count)."""
        if not hasattr(self, "_paginator"):
            if self.request.user and self.request.user.is_staff:
                self._paginator = PageNumberPagination()
            else:
                self._paginator = ProductCursorPagination()
        return self._paginator

    def get_queryset(self):
        queryset = super().get_queryset()
        if self.request.user and self.request.user.is_staff:
            return queryset
        return queryset.filter(is_active=True)

    def update_stock_quantity(self, product, quantity):
        if quantity in (None, ""):
            StockLevel.objects.get_or_create(product=product, location_code="main")
            return
        target = int(quantity)
        if target < 0:
            raise ValidationError({"stock_quantity": "موجودی نمی‌تواند منفی باشد."})
        level, _ = StockLevel.objects.select_for_update().get_or_create(product=product, location_code="main")
        delta = target - level.on_hand
        if target < level.reserved:
            raise ValidationError({"stock_quantity": "موجودی نمی‌تواند از مقدار رزروشده کمتر باشد."})
        if delta:
            level.on_hand = target
            level.save(update_fields=["on_hand", "updated_at"])
            StockMovement.objects.create(product=product, kind=StockMovement.Kind.ADJUSTMENT, quantity_delta=delta, note="اصلاح موجودی از فرم محصول")

    @transaction.atomic
    def perform_create(self, serializer):
        quantity = getattr(self.request, "data", {}).get("stock_quantity")
        product = serializer.save()
        self.update_stock_quantity(product, quantity)

    @transaction.atomic
    def perform_update(self, serializer):
        quantity = getattr(self.request, "data", {}).get("stock_quantity")
        product = serializer.save()
        self.update_stock_quantity(product, quantity)

    @action(detail=False,methods=["post"],url_path="import",throttle_classes=[ProductImportThrottle],)
    def import_products(self, request):
        upload = request.FILES.get("file")
        if not upload:
            return Response(
                {"detail": "فایل ZIP ارسال نشده است."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        try:
            report = import_products_from_zip(upload, request)
        except ValidationError as e:
            detail = e.detail if hasattr(e, "detail") else str(e)
            if isinstance(detail, dict):
                return Response(detail, status=status.HTTP_400_BAD_REQUEST)
            return Response({"detail": str(detail)}, status=status.HTTP_400_BAD_REQUEST)
        return Response(report)

    @action(detail=False, methods=["get"], url_path="import-template")
    def import_template(self, request):
        wb = build_import_template()
        buf = io.BytesIO()
        wb.save(buf)
        response = HttpResponse(
            buf.getvalue(),
            content_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        )
        response["Content-Disposition"] = 'attachment; filename="products-template.xlsx"'
        return response