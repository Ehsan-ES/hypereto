from datetime import date
from django.db.models import BigIntegerField, Sum, Value
from django.db.models.functions import Coalesce
from rest_framework import viewsets
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAdminUser
from rest_framework.response import Response
from rest_framework.exceptions import ValidationError
from apps.commerce.models import Order
from .models import Account, JournalEntry
from .serializers import AccountSerializer, JournalEntrySerializer
from apps.core.permissions import has_any_role


class AccountViewSet(viewsets.ModelViewSet):
    queryset = Account.objects.select_related("parent")
    serializer_class = AccountSerializer
    permission_classes = [IsAdminUser]
    filterset_fields = ["kind", "is_active"]
    search_fields = ["code", "name"]
    required_roles = ["accounting_manager", "super_admin"]


class JournalEntryViewSet(viewsets.ModelViewSet):
    queryset = JournalEntry.objects.prefetch_related("lines__account")
    serializer_class = JournalEntrySerializer
    permission_classes = [IsAdminUser]
    filterset_fields = ["is_posted"]
    search_fields = ["reference", "description"]
    required_roles = ["accounting_manager", "super_admin"]

    def get_queryset(self):
        return super().get_queryset()

    def perform_update(self, serializer):
        if self.get_object().is_posted:
            raise ValidationError("سند ثبت‌شده قابل ویرایش نیست.")
        serializer.save()

    def perform_destroy(self, instance):
        if instance.is_posted:
            raise ValidationError("سند ثبت‌شده قابل حذف نیست.")
        instance.delete()


@api_view(["GET"])
@permission_classes(has_any_role("accounting_manager", "super_admin"))
def financial_report(request):
    from django.db.models import F
    from apps.commerce.models import OrderItem
    start = request.query_params.get("start_date")
    end = request.query_params.get("end_date")
    try:
        start_date = date.fromisoformat(start) if start else None
        end_date = date.fromisoformat(end) if end else None
    except ValueError as exc:
        raise ValidationError("بازهٔ تاریخ معتبر نیست.") from exc
    if start_date and end_date and start_date > end_date:
        raise ValidationError("تاریخ شروع باید قبل از تاریخ پایان باشد.")

    lines = JournalEntry.objects.filter(is_posted=True).values(
        "lines__account_id", "lines__account__code", "lines__account__name", "lines__account__kind",
    ).annotate(
        debits=Coalesce(Sum("lines__debit"), Value(0), output_field=BigIntegerField()),
        credits=Coalesce(Sum("lines__credit"), Value(0), output_field=BigIntegerField()),
    )
    if start_date:
        lines = lines.filter(posted_at__date__gte=start_date)
    if end_date:
        lines = lines.filter(posted_at__date__lte=end_date)

    revenue_rows = []
    expense_rows = []
    revenue = expense = 0
    for row in lines:
        kind = row["lines__account__kind"]
        if kind == Account.Kind.REVENUE:
            amount = row["credits"] - row["debits"]
            revenue += amount
            revenue_rows.append({"account_id": row["lines__account_id"], "code": row["lines__account__code"], "name": row["lines__account__name"], "amount": amount})
        elif kind == Account.Kind.EXPENSE:
            amount = row["debits"] - row["credits"]
            expense += amount
            expense_rows.append({"account_id": row["lines__account_id"], "code": row["lines__account__code"], "name": row["lines__account__name"], "amount": amount})

    # ─── بخش بازنویسی‌شده ───
    completed_statuses = [
        Order.Status.PAID, Order.Status.PROCESSING,
        Order.Status.SHIPPED, Order.Status.DELIVERED,
    ]
    orders_qs = Order.objects.filter(status__in=completed_statuses)
    if start_date:
        orders_qs = orders_qs.filter(created_at__date__gte=start_date)
    if end_date:
        orders_qs = orders_qs.filter(created_at__date__lte=end_date)

    completed_orders = orders_qs.count()

    items_qs = OrderItem.objects.filter(order__in=orders_qs).aggregate(
        order_sales=Coalesce(Sum(F("unit_price") * F("quantity")), Value(0), output_field=BigIntegerField()),
        order_cost=Coalesce(Sum(F("unit_cost") * F("quantity")), Value(0), output_field=BigIntegerField()),
    )
    order_sales = items_qs["order_sales"] or 0
    order_cost = items_qs["order_cost"] or 0

    return Response({
        "start_date": start,
        "end_date": end,
        "revenue": revenue,
        "expenses": expense,
        "net_profit": revenue - expense,
        "revenue_accounts": revenue_rows,
        "expense_accounts": expense_rows,
        "completed_orders": completed_orders,
        "order_sales": order_sales,
        "order_cost": order_cost,
        "order_gross_profit": order_sales - order_cost,
    })
