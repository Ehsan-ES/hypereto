from django.db import transaction
from rest_framework import status, viewsets
from rest_framework.decorators import action
from rest_framework.exceptions import MethodNotAllowed, ValidationError
from rest_framework.permissions import IsAdminUser, IsAuthenticated
from rest_framework.response import Response
from django.shortcuts import get_object_or_404
from apps.inventory.models import StockLevel, StockMovement
from .models import Order, OrderItem
from .serializers import OrderCreateSerializer, OrderSerializer
from apps.core.export import build_workbook, workbook_http_response


class OrderViewSet(viewsets.ModelViewSet):
    permission_classes = [IsAuthenticated]
    http_method_names = ["get", "post", "patch", "head", "options"]
    required_roles = ["order_manager", "super_admin"]

    def get_serializer_class(self):
        return OrderCreateSerializer if self.action == "create" else OrderSerializer

    def get_queryset(self):
        queryset = Order.objects.prefetch_related("items").select_related("customer")
        if self.request.user.is_staff:
            return queryset
        return queryset.filter(customer=self.request.user)

    def update(self, request, *args, **kwargs):
        raise MethodNotAllowed(request.method)

    def partial_update(self, request, *args, **kwargs):
        raise MethodNotAllowed(request.method)

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        order = serializer.save()
        output = OrderSerializer(order, context=self.get_serializer_context())
        return Response(output.data, status=status.HTTP_201_CREATED)

    @action(detail=True, methods=["patch"], permission_classes=[IsAdminUser], url_path="status")
    def update_status(self, request, pk=None):
        next_status = request.data.get("status")
        if next_status not in Order.Status.values:
            return Response({"detail": "وضعیت سفارش معتبر نیست."}, status=status.HTTP_400_BAD_REQUEST)

        allowed = {
            Order.Status.PENDING: {Order.Status.PAID, Order.Status.CANCELLED},
            Order.Status.PAID: {Order.Status.PROCESSING, Order.Status.CANCELLED, Order.Status.REFUNDED},
            Order.Status.PROCESSING: {Order.Status.SHIPPED, Order.Status.CANCELLED},
            Order.Status.SHIPPED: {Order.Status.DELIVERED, Order.Status.REFUNDED},
            Order.Status.DELIVERED: {Order.Status.REFUNDED},
            Order.Status.CANCELLED: set(),
            Order.Status.REFUNDED: set(),
        }

        # 404 / permission دقیقاً مثل قبل
        base_order = self.get_object()

        with transaction.atomic():
            # قفل ردیف سفارش تا دو refund همزمان هر دو موجودی را برنگردانند
            order = Order.objects.select_for_update().get(pk=base_order.pk)
            items = list(OrderItem.objects.select_related("product").filter(order=order))

            if order.status == next_status:
                return Response(OrderSerializer(order, context=self.get_serializer_context()).data)

            if next_status not in allowed.get(order.status, set()):
                return Response({"detail": "تغییر وضعیت انتخاب‌شده مجاز نیست."}, status=status.HTTP_400_BAD_REQUEST)

            previous_status = order.status

            if next_status in {Order.Status.CANCELLED, Order.Status.REFUNDED} and previous_status not in {Order.Status.SHIPPED, Order.Status.DELIVERED}:
                # هنوز ارسال/تحویل نشده: فقط رزرو را آزاد کن
                for item in items:
                    level = StockLevel.objects.select_for_update().filter(product=item.product, location_code="main").first()
                    if level:
                        level.reserved = max(0, level.reserved - item.quantity)
                        level.save(update_fields=["reserved", "updated_at"])

            elif next_status in {Order.Status.SHIPPED, Order.Status.DELIVERED} and previous_status not in {Order.Status.SHIPPED, Order.Status.DELIVERED}:
                # ارسال/تحویل: on_hand را کم کن، SALE ثبت کن
                for item in items:
                    level = StockLevel.objects.select_for_update().filter(product=item.product, location_code="main").first()
                    if not level or level.on_hand < item.quantity:
                        raise ValidationError({"detail": f"موجودی کافی برای «{item.product_name}» وجود ندارد."})
                    level.on_hand -= item.quantity
                    level.reserved = max(0, level.reserved - item.quantity)
                    level.save(update_fields=["on_hand", "reserved", "updated_at"])
                    StockMovement.objects.create(
                        product=item.product,
                        kind=StockMovement.Kind.SALE,
                        quantity_delta=-item.quantity,
                        reference=f"ORDER-{order.id}",
                        note="ارسال سفارش",
                    )

            elif next_status == Order.Status.REFUNDED and previous_status in {Order.Status.SHIPPED, Order.Status.DELIVERED}:
                # ← رفع باگ: مرجوعی پس از ارسال/تحویل باید on_hand را برگرداند
                for item in items:
                    level = StockLevel.objects.select_for_update().filter(product=item.product, location_code="main").first()
                    if level is None:
                        level = StockLevel.objects.create(
                            product=item.product, location_code="main", on_hand=item.quantity,
                        )
                    else:
                        level.on_hand += item.quantity
                        level.save(update_fields=["on_hand", "updated_at"])
                    StockMovement.objects.create(
                        product=item.product,
                        kind=StockMovement.Kind.RETURN,
                        quantity_delta=item.quantity,
                        reference=f"ORDER-{order.id}",
                        note="مرجوعی سفارش",
                    )

            order.status = next_status
            order.save(update_fields=["status", "updated_at"])

        return Response(OrderSerializer(order, context=self.get_serializer_context()).data)

    @action(detail=False, methods=["get"], url_path="export", permission_classes=[IsAdminUser])
    def export(self, request):
        queryset = self.filter_queryset(self.get_queryset())
        status_filter = request.query_params.get("status")
        if status_filter:
            queryset = queryset.filter(status=status_filter)
        headers = [
            "شماره سفارش", "مشتری", "وضعیت", "تعداد اقلام",
            "جمع جزء", "هزینه ارسال", "تخفیف", "مبلغ نهایی", "تاریخ ثبت",
        ]
        rows = []
        for o in queryset:
            rows.append([
                o.id,
                o.customer.username if o.customer_id else "",
                o.status,
                len(o.items.all()),
                o.subtotal,
                o.shipping_fee,
                o.discount_total,
                o.total,
                o.created_at.strftime("%Y-%m-%d %H:%M") if o.created_at else "",
            ])
        wb = build_workbook("Orders", headers, rows)
        return workbook_http_response(wb, "orders.xlsx")