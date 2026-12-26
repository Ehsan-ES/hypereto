from django.db import transaction
from rest_framework import status, viewsets
from rest_framework.decorators import action
from rest_framework.permissions import IsAdminUser
from rest_framework.response import Response
from apps.catalog.models import Product
from .models import StockLevel, StockMovement
from .serializers import StockLevelSerializer, StockMovementSerializer
from django.db.models import Count, F, Sum
from rest_framework.settings import api_settings as drf_settings
from apps.core.export import build_workbook, workbook_http_response

class StockLevelViewSet(viewsets.ModelViewSet):
    queryset = StockLevel.objects.select_related("product")
    serializer_class = StockLevelSerializer
    permission_classes = [IsAdminUser]
    filterset_fields = ["location_code", "product"]
    required_roles = ["inventory_manager", "super_admin"]

    def get_queryset(self):
        queryset = super().get_queryset()
        if self.request.query_params.get("below_reorder") in ("1", "true", "True"):
            queryset = queryset.annotate(
                available=F("on_hand") - F("reserved"),
            ).filter(available__lte=F("reorder_point"))
        return queryset    

    @action(detail=False, methods=["get"], url_path="summary")
    def summary(self, request):
        """خلاصهٔ آماری سبک برای کارت‌های صفحهٔ انبار — بدون گرفتن همهٔ رکوردها."""
        base = StockLevel.objects.all()
        agg = base.aggregate(
            total_levels=Count("id"),
            total_value=Sum(F("on_hand") * F("product__cost_price")),
        )
        low_stock_count = (
            base.annotate(available=F("on_hand") - F("reserved"))
            .filter(available__lte=F("reorder_point"))
            .count()
        )
        return Response({
            "total_levels": agg["total_levels"] or 0,
            "total_value": agg["total_value"] or 0,
            "low_stock_count": low_stock_count,
            "page_size": drf_settings.PAGE_SIZE,
        })    

    def _below_reorder_queryset(self):
        return (
            StockLevel.objects.select_related("product")
            .annotate(available=F("on_hand") - F("reserved"))
            .filter(available__lte=F("reorder_point"))
            .order_by("available", "product__name")
        )

    @action(detail=False, methods=["get"], url_path="low-stock")
    def low_stock(self, request):
        """لیست اقلام زیر نقطه سفارش با pagination استاندارد."""
        queryset = self._below_reorder_queryset()
        page = self.paginate_queryset(queryset)
        if page is not None:
            serializer = self.get_serializer(page, many=True)
            return self.get_paginated_response(serializer.data)
        serializer = self.get_serializer(queryset, many=True)
        return Response(serializer.data)

    @action(detail=False, methods=["get"], url_path="low-stock/export")
    def low_stock_export(self, request):
        """خروجی Excel از اقلام زیر نقطه سفارش."""
        queryset = self._below_reorder_queryset()
        headers = [
            "شناسه انبار", "محصول", "کد محصول (SKU)", "انبار",
            "موجودی", "رزرو", "قابل فروش", "نقطه سفارش", "کمبود",
        ]
        rows = []
        for level in queryset:
            available = level.on_hand - level.reserved
            diff = level.reorder_point - available
            rows.append([
                level.id,
                level.product.name,
                level.product.sku,
                level.location_code,
                level.on_hand,
                level.reserved,
                available,
                level.reorder_point,
                max(0, diff),
            ])
        wb = build_workbook("Low Stock", headers, rows)
        return workbook_http_response(wb, "low-stock.xlsx")

    @action(detail=False, methods=["post"], url_path="adjust")
    def adjust(self, request):
        product_id = request.data.get("product")
        try:
            product = Product.objects.get(pk=product_id)
            delta = int(request.data.get("quantity_delta", 0))
        except (Product.DoesNotExist, TypeError, ValueError):
            return Response({"detail": "محصول یا مقدار تغییر موجودی معتبر نیست."}, status=status.HTTP_400_BAD_REQUEST)
        if delta == 0:
            return Response({"detail": "مقدار تغییر موجودی نباید صفر باشد."}, status=status.HTTP_400_BAD_REQUEST)

        location = str(request.data.get("location_code") or "main")[:80]
        kind = request.data.get("kind") or StockMovement.Kind.ADJUSTMENT
        if kind not in StockMovement.Kind.values:
            return Response({"detail": "نوع گردش انبار معتبر نیست."}, status=status.HTTP_400_BAD_REQUEST)

        with transaction.atomic():
            level, _ = StockLevel.objects.select_for_update().get_or_create(
                product=product, location_code=location,
            )
            next_on_hand = level.on_hand + delta
            if next_on_hand < level.reserved:
                return Response({"detail": "موجودی جدید از مقدار رزروشده کمتر می‌شود."}, status=status.HTTP_400_BAD_REQUEST)
            level.on_hand = next_on_hand
            level.save(update_fields=["on_hand", "updated_at"])
            movement = StockMovement.objects.create(
                product=product,
                kind=kind,
                quantity_delta=delta,
                reference=str(request.data.get("reference") or "")[:120],
                note=str(request.data.get("note") or "")[:300],
            )
        return Response({"stock_level": self.get_serializer(level).data, "movement_id": movement.id}, status=status.HTTP_201_CREATED)


class StockMovementViewSet(viewsets.ReadOnlyModelViewSet):
    queryset = StockMovement.objects.select_related("product")
    serializer_class = StockMovementSerializer
    permission_classes = [IsAdminUser]
    filterset_fields = ["kind", "product"]
    required_roles = ["inventory_manager", "super_admin"]
