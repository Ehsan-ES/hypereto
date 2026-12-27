import io
from itertools import product 

from django.db import transaction
from django.http import HttpResponse
from rest_framework import filters, status, viewsets
from rest_framework.decorators import action
from django_filters.rest_framework import DjangoFilterBackend
from rest_framework.exceptions import ValidationError
from rest_framework.pagination import CursorPagination, PageNumberPagination
from rest_framework.response import Response
from apps.inventory.models import StockLevel, StockMovement
from .models import Category, Product, ProductImage
from .serializers import CategorySerializer, ProductSerializer, ProductImageInputSerializer
from .services import import_products_from_zip, build_import_template
from .throttles import ProductImportThrottle
from django.db.models import ProtectedError
from django.utils import timezone
from apps.core.export import build_workbook, workbook_http_response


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

    def destroy(self, request, *args, **kwargs):
        instance = self.get_object()
        try:
            self.perform_destroy(instance)
        except ProtectedError:
            return Response(
                {"detail": "این دسته‌بندی دارای زیردسته یا محصول است و قابل حذف نیست. ابتدا زیردسته‌ها یا محصولات آن را جابه‌جا یا حذف کن."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        return Response(status=status.HTTP_204_NO_CONTENT)

    @action(detail=False, methods=["post"], url_path="bulk-deactivate")
    def bulk_deactivate(self, request):
        ids = request.data.get("ids")
        if not isinstance(ids, list) or not ids:
            return Response(
                {"detail": "لیست شناسه‌ها ارسال نشده یا نامعتبر است."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        valid_ids = []
        for raw in ids:
            try:
                valid_ids.append(int(raw))
            except (TypeError, ValueError):
                continue
        if not valid_ids:
            return Response(
                {"detail": "هیچ شناسهٔ معتبری ارسال نشد."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        updated = Category.objects.filter(id__in=valid_ids).update(is_active=False)
        return Response({"updated": updated})

    @action(detail=False, methods=["get"], url_path="export")
    def export(self, request):
        queryset = self.filter_queryset(self.get_queryset())
        headers = ["شناسه", "نام", "دسته مادر", "نامک", "ترتیب", "فعال"]
        rows = []
        for c in queryset:
            rows.append([
                c.id,
                c.name,
                c.parent.name if c.parent_id else "",
                c.slug,
                c.sort_order,
                "بله" if c.is_active else "خیر",
            ])
        wb = build_workbook("Categories", headers, rows)
        return workbook_http_response(wb, "categories.xlsx")

class ProductViewSet(viewsets.ModelViewSet):
    queryset = Product.objects.select_related("category").prefetch_related("stock_levels", "images")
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

    def update_stock_quantity(self, product, quantity, reorder_point=None):
        """به‌روزرسانی موجودی (StockLevel.on_hand) و/یا نقطهٔ سفارش (StockLevel.reorder_point).

        - quantity: اگر برابر مقدار فعلی (on_hand - reserved) باشد، no-op می‌شود
          (فرم همیشه همهٔ فیلدها را می‌فرستد؛ جلوگیری از کاهش خاموش موجودی).
        - reorder_point: اگر خالی/None باشد، دست‌نخورده می‌ماند.
        """
        rp_value = None
        if reorder_point not in (None, ""):
            try:
                rp_value = int(reorder_point)
            except (TypeError, ValueError):
                raise ValidationError({"reorder_point": "نقطه سفارش معتبر نیست."})
            if rp_value < 0:
                raise ValidationError({"reorder_point": "نقطه سفارش نمی‌تواند منفی باشد."})

        qty_provided = quantity not in (None, "")

        if not qty_provided and rp_value is None:
            StockLevel.objects.get_or_create(product=product, location_code="main")
            return

        level, _ = StockLevel.objects.select_for_update().get_or_create(
            product=product, location_code="main",
        )

        changed_fields = []
        if rp_value is not None:
            level.reorder_point = rp_value
            changed_fields.append("reorder_point")

        if qty_provided:
            target = int(quantity)
            if target < 0:
                raise ValidationError({"stock_quantity": "موجودی نمی‌تواند منفی باشد."})
            displayed_available = level.on_hand - level.reserved
            if target != displayed_available:
                if target < level.reserved:
                    raise ValidationError({"stock_quantity": "موجودی نمی‌تواند از مقدار رزروشده کمتر باشد."})
                delta = target - level.on_hand
                if delta:
                    level.on_hand = target
                    StockMovement.objects.create(
                        product=product,
                        kind=StockMovement.Kind.ADJUSTMENT,
                        quantity_delta=delta,
                        note="اصلاح موجودی از فرم محصول",
                    )
                    changed_fields.append("on_hand")

        if changed_fields:
            changed_fields.append("updated_at")
            level.save(update_fields=changed_fields)

    def sync_images(self, product, raw_images):
        """همگام‌سازی ProductImage برای محصول (replace-all).
        اگر raw_images None باشد (فیلد ارسال نشده)، دست‌نخورده می‌ماند."""
        if raw_images is None:
            return
        if not isinstance(raw_images, list):
            raise ValidationError({"images": "ساختار images باید لیست باشد."})
        serializer = ProductImageInputSerializer(data=raw_images, many=True)
        serializer.is_valid(raise_exception=True)
        validated = serializer.validated_data

        product.images.all().delete()
        for idx, item in enumerate(validated):
            ProductImage.objects.create(
                product=product,
                image_url=item["image_url"],
                alt=item.get("alt") or "",
                sort_order=item.get("sort_order", idx),
            )

    @transaction.atomic
    def perform_create(self, serializer):
        data = getattr(self.request, "data", {})
        quantity = data.get("stock_quantity")
        reorder_point = data.get("reorder_point")
        product = serializer.save()
        self.update_stock_quantity(product, quantity, reorder_point)
        self.sync_images(product, data.get("images"))

    @transaction.atomic
    def perform_update(self, serializer):
        data = getattr(self.request, "data", {})
        quantity = data.get("stock_quantity")
        reorder_point = data.get("reorder_point")
        product = serializer.save()
        self.update_stock_quantity(product, quantity, reorder_point)
        self.sync_images(product, data.get("images"))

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

    def destroy(self, request, *args, **kwargs):
        instance = self.get_object()
        try:
            self.perform_destroy(instance)
        except ProtectedError:
            return Response(
                {"detail": "این محصول در سفارش‌ها استفاده شده و قابل حذف نیست؛ به‌جای حذف، آن را غیرفعال کن (نمایش در سایت = خیر)."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        return Response(status=status.HTTP_204_NO_CONTENT)

    @action(detail=False, methods=["post"], url_path="bulk-deactivate")
    def bulk_deactivate(self, request):
        ids = request.data.get("ids")
        if not isinstance(ids, list) or not ids:
            return Response(
                {"detail": "لیست شناسه‌ها ارسال نشده یا نامعتبر است."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        valid_ids = []
        for raw in ids:
            try:
                valid_ids.append(int(raw))
            except (TypeError, ValueError):
                continue
        if not valid_ids:
            return Response(
                {"detail": "هیچ شناسهٔ معتبری ارسال نشد."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        updated = Product.objects.filter(id__in=valid_ids).update(
            is_active=False,
            updated_at=timezone.now(),
        )
        return Response({"updated": updated})

    @action(detail=False, methods=["get"], url_path="export")
    def export(self, request):
        queryset = self.filter_queryset(self.get_queryset())
        headers = [
            "شناسه", "نام", "کد محصول", "دسته‌بندی", "برند",
            "قیمت", "قیمت قبل از تخفیف", "درصد تخفیف", "قیمت خرید",
            "موجودی", "نقطه سفارش", "واحد",
            "فعال", "قابل خرید", "ویژه", "تاریخ ایجاد",
        ]
        rows = []
        for p in queryset:
            rows.append([
                p.id,
                p.name,
                p.sku,
                p.category.name if p.category_id else "",
                p.brand,
                p.price,
                p.compare_at_price or "",
                p.discount_percent,
                p.cost_price,
                p.stock_quantity,
                p.reorder_point,
                p.unit,
                "بله" if p.is_active else "خیر",
                "بله" if p.is_available else "خیر",
                "بله" if p.is_featured else "خیر",
                p.created_at.strftime("%Y-%m-%d %H:%M") if p.created_at else "",
            ])
        wb = build_workbook("Products", headers, rows)
        return workbook_http_response(wb, "products.xlsx")  