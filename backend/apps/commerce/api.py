from django.db import transaction
from rest_framework import status, viewsets
from rest_framework.decorators import action
from rest_framework.exceptions import MethodNotAllowed, ValidationError
from rest_framework.permissions import IsAdminUser, IsAuthenticated
from rest_framework.response import Response
from apps.inventory.models import StockLevel, StockMovement
from .models import Order
from .serializers import OrderCreateSerializer, OrderSerializer


class OrderViewSet(viewsets.ModelViewSet):
    permission_classes = [IsAuthenticated]
    http_method_names = ["get", "post", "patch", "head", "options"]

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
        order = self.get_object()
        next_status = request.data.get("status")
        if next_status not in Order.Status.values:
            return Response({"detail": "وضعیت سفارش معتبر نیست."}, status=status.HTTP_400_BAD_REQUEST)
        if order.status == next_status:
            return Response(OrderSerializer(order, context=self.get_serializer_context()).data)
        allowed = {
            Order.Status.PENDING: {Order.Status.PAID, Order.Status.CANCELLED},
            Order.Status.PAID: {Order.Status.PROCESSING, Order.Status.CANCELLED, Order.Status.REFUNDED},
            Order.Status.PROCESSING: {Order.Status.SHIPPED, Order.Status.CANCELLED},
            Order.Status.SHIPPED: {Order.Status.DELIVERED, Order.Status.REFUNDED},
            Order.Status.DELIVERED: {Order.Status.REFUNDED},
            Order.Status.CANCELLED: set(),
            Order.Status.REFUNDED: set(),
        }
        if next_status not in allowed.get(order.status, set()):
            return Response({"detail": "تغییر وضعیت انتخاب‌شده مجاز نیست."}, status=status.HTTP_400_BAD_REQUEST)

        with transaction.atomic():
            items = list(order.items.select_related("product"))
            if next_status in {Order.Status.CANCELLED, Order.Status.REFUNDED} and order.status not in {Order.Status.SHIPPED, Order.Status.DELIVERED}:
                for item in items:
                    level = StockLevel.objects.select_for_update().filter(product=item.product, location_code="main").first()
                    if level:
                        level.reserved = max(0, level.reserved - item.quantity)
                        level.save(update_fields=["reserved", "updated_at"])
            elif next_status in {Order.Status.SHIPPED, Order.Status.DELIVERED} and order.status not in {Order.Status.SHIPPED, Order.Status.DELIVERED}:
                for item in items:
                    level = StockLevel.objects.select_for_update().filter(product=item.product, location_code="main").first()
                    if not level or level.on_hand < item.quantity:
                        raise ValidationError({"detail": f"موجودی کافی برای «{item.product_name}» وجود ندارد."})
                    level.on_hand -= item.quantity
                    level.reserved = max(0, level.reserved - item.quantity)
                    level.save(update_fields=["on_hand", "reserved", "updated_at"])
                    StockMovement.objects.create(product=item.product, kind=StockMovement.Kind.SALE, quantity_delta=-item.quantity, reference=f"ORDER-{order.id}", note="ارسال سفارش")
            order.status = next_status
            order.save(update_fields=["status", "updated_at"])
        return Response(OrderSerializer(order, context=self.get_serializer_context()).data)
