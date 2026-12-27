from django.db import transaction
from django.http import HttpResponse
from django.utils import timezone
from django.utils.html import escape as html_escape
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


def _fa_digits(value):
    if value is None:
        return ""
    return str(value).translate(str.maketrans("0123456789", "۰۱۲۳۴۵۶۷۸۹"))


def _format_money(value):
    try:
        num = int(value or 0)
    except (TypeError, ValueError):
        return "۰"
    return _fa_digits(f"{num:,}")


def _format_datetime(dt):
    if not dt:
        return ""
    try:
        import jdatetime
        aware = timezone.localtime(dt) if timezone.is_aware(dt) else dt
        j = jdatetime.datetime.fromgregorian(datetime=aware)
        return j.strftime("%Y/%m/%d %H:%M")
    except Exception:
        return dt.strftime("%Y-%m-%d %H:%M")


def _order_customer_info(order):
    """نام/موبایل/آدرس از سفارش با fallback به customer/profile.
    هرگز username (ایمیل) را به‌جای نام یا تلفن چاپ نمی‌کند.
    """
    snap = order.address_snapshot or {}
    customer = order.customer
    profile = getattr(customer, "profile", None)

    receiver = (
        snap.get("receiver_name")
        or snap.get("receiver")
        or snap.get("name")
        or f"{customer.first_name} {customer.last_name}".strip()
        or "مشتری"
    )

    # ترتیب اولویت: customer_phone (snapshot صریح) → snapshot.phone → profile
    candidates = [
        getattr(order, "customer_phone", ""),
        snap.get("phone", ""),
        snap.get("mobile", ""),
        profile.phone_number if profile else "",
    ]
    phone = ""
    for candidate in candidates:
        s = str(candidate or "").strip()
        if not s:
            continue
        if "@" in s:  # ایمیل هرگز به‌عنوان تلفن چاپ نمی‌شود
            continue
        phone = s
        break
    phone = phone or "—"

    address_parts = []
    for key in ("province", "city", "address"):
        v = snap.get(key)
        if v:
            address_parts.append(str(v))
    if snap.get("house_no"):
        address_parts.append(f"پلاک {snap['house_no']}")
    if snap.get("unit"):
        address_parts.append(f"واحد {snap['unit']}")
    address = "، ".join(address_parts)
    if not address and snap.get("address"):
        address = str(snap["address"])
    if not address:
        address = "—"
    postal_code = snap.get("postal_code") or snap.get("postcode") or ""

    return {
        "receiver": receiver,
        "phone": phone,
        "address": address,
        "postal_code": postal_code,
    }

def _autoprint_script():
    return (
        "<script>"
        "(function(){"
        "var run=function(){setTimeout(function(){window.print();},300);};"
        "if(document.readyState==='complete'){run();}"
        "else{window.addEventListener('load',run);}"
        "})();"
        "</script>"
    )


def _render_invoice_html(order, autoprint=False):
    invoice_num = order.invoice_number or str(order.id)

    items_html = []
    for item in order.items.all():
        compare = getattr(item, "unit_compare_price", None)
        if compare and compare > item.unit_price:
            unit_html = (
                f'<del style="color:#888;font-size:8px">{_format_money(compare)}</del><br>'
                f'{_format_money(item.unit_price)}'
            )
        else:
            unit_html = _format_money(item.unit_price)
        items_html.append(
            f"<tr>"
            f"<td>{html_escape(item.product_name)}</td>"
            f'<td style="text-align:right">{unit_html}</td>'
            f'<td style="text-align:center">{_fa_digits(item.quantity)}</td>'
            f'<td style="text-align:left">{_format_money(item.line_total)}</td>'
            f"</tr>"
        )
    items_block = "\n".join(items_html) or '<tr><td colspan="4" style="text-align:center">—</td></tr>'

    info = _order_customer_info(order)
    discount_row = ""
    if order.discount_total and order.discount_total > 0:
        discount_row = (
            f'<tr><td class="label">تخفیف</td>'
            f'<td class="value">{_format_money(order.discount_total)}</td></tr>'
        )
    autoprint_script = _autoprint_script() if autoprint else ""

    return f"""<!DOCTYPE html>
<html lang="fa" dir="rtl">
<head>
<meta charset="utf-8">
<title>فاکتور #{invoice_num}</title>
<style>
@page {{ size: 80mm auto; margin: 4mm; }}
* {{ box-sizing: border-box; }}
body {{ font-family: 'Vazirmatn', Tahoma, Arial, sans-serif; font-size: 11px; color: #000; margin: 0; padding: 0; }}
.container {{ width: 72mm; margin: 0 auto; }}
h1 {{ font-size: 15px; text-align: center; margin: 0 0 4px; }}
.meta {{ text-align: center; font-size: 10px; margin-bottom: 4px; color: #444; }}
.divider {{ border-top: 1px dashed #000; margin: 6px 0; }}
table {{ width: 100%; border-collapse: collapse; }}
th, td {{ padding: 2px 0; text-align: right; font-size: 10px; vertical-align: top; }}
th {{ border-bottom: 1px solid #000; font-weight: bold; }}
.totals td {{ padding: 2px 0; }}
.totals .label {{ font-weight: bold; }}
.totals .value {{ text-align: left; }}
.grand-total {{ border-top: 1px solid #000; font-weight: bold; font-size: 12px; }}
.footer {{ text-align: center; font-size: 10px; margin-top: 8px; color: #444; }}
@media print {{ .no-print {{ display: none; }} }}
.print-btn {{ position: fixed; top: 10px; left: 10px; padding: 6px 12px; background: #e63946; color: #fff; border: 0; border-radius: 6px; cursor: pointer; font-family: inherit; font-size: 12px; }}
</style>
</head>
<body>
<button class="print-btn no-print" onclick="window.print()">چاپ</button>
<div class="container">
  <h1>هایپرتو</h1>
  <div class="meta">فاکتور #{invoice_num} — {_format_datetime(order.created_at)}</div>
  <div class="divider"></div>
  <div class="meta">
    مشتری: {html_escape(info['receiver'])}<br>
    تلفن: {_fa_digits(info['phone'])}<br>
    آدرس: {html_escape(info['address'])}
  </div>
  <div class="divider"></div>
  <table>
    <thead>
      <tr><th>شرح</th><th style="text-align:right">فی</th><th style="text-align:center">تعداد</th><th style="text-align:left">جمع</th></tr>
    </thead>
    <tbody>
      {items_block}
    </tbody>
  </table>
  <div class="divider"></div>
  <table class="totals">
    <tr><td class="label">جمع کالاها</td><td class="value">{_format_money(order.subtotal)}</td></tr>
    <tr><td class="label">هزینه ارسال</td><td class="value">{_format_money(order.shipping_fee)}</td></tr>
    {discount_row}
    <tr class="grand-total"><td>مبلغ نهایی</td><td class="value">{_format_money(order.total)}</td></tr>
  </table>
  <div class="divider"></div>
  <div class="footer">با تشکر از خرید شما — هایپرتو</div>
</div>
{autoprint_script}
</body>
</html>"""

def _render_shipping_label_html(order, autoprint=False):
    info = _order_customer_info(order)
    postal_row = ""
    if info["postal_code"]:
        postal_row = (
            f'<div class="section"><small>کد پستی</small>'
            f'<b>{html_escape(info["postal_code"])}</b></div>'
        )
    autoprint_script = _autoprint_script() if autoprint else ""

    return f"""<!DOCTYPE html>
<html lang="fa" dir="rtl">
<head>
<meta charset="utf-8">
<title>برچسب ارسال #{order.id}</title>
<style>
# تعیین اندازه برچسب ارسال
@page {{ size: 100mm 150mm; margin: 4mm; }}
* {{ box-sizing: border-box; }}
body {{ font-family: 'Vazirmatn', Tahoma, Arial, sans-serif; color: #000; margin: 0; padding: 0; font-size: 12px; }}
.label {{ border: 2px solid #000; padding: 6mm; border-radius: 6px; }}
.header {{ display: flex; justify-content: space-between; align-items: baseline; border-bottom: 1px solid #000; padding-bottom: 4px; margin-bottom: 8px; }}
.header b {{ font-size: 16px; }}
.order-code {{ font-size: 14px; font-weight: bold; }}
.section {{ margin: 6px 0; }}
.section small {{ color: #555; display: block; font-size: 10px; margin-bottom: 2px; }}
.section b {{ font-size: 14px; }}
.address {{ font-size: 14px; font-weight: bold; line-height: 1.7; }}
@media print {{ .no-print {{ display: none; }} }}
.print-btn {{ position: fixed; top: 10px; left: 10px; padding: 6px 12px; background: #e63946; color: #fff; border: 0; border-radius: 6px; cursor: pointer; font-family: inherit; font-size: 12px; }}
</style>
</head>
<body>
<button class="print-btn no-print" onclick="window.print()">چاپ</button>
<div class="label">
  <div class="header">
    <b>هایپرتو</b>
    <span class="order-code">#{order.id}</span>
  </div>
  <div class="section">
    <small>گیرنده</small>
    <b>{html_escape(info['receiver'])}</b>
  </div>
  <div class="section">
    <small>تلفن</small>
    <b>{_fa_digits(info['phone'])}</b>
  </div>
  <div class="section">
    <small>آدرس</small>
    <div class="address">{html_escape(info['address'])}</div>
  </div>
  {postal_row}
</div>
{autoprint_script}
</body>
</html>"""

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

    @action(detail=True, methods=["get"], permission_classes=[IsAdminUser], url_path="thermal-invoice")
    def thermal_invoice(self, request, pk=None):
        order = self.get_object()
        autoprint = request.query_params.get("autoprint") in ("1", "true", "True")
        html = _render_invoice_html(order, autoprint=autoprint)
        return HttpResponse(html, content_type="text/html; charset=utf-8")

    @action(detail=True, methods=["get"], permission_classes=[IsAdminUser], url_path="shipping-label")
    def shipping_label(self, request, pk=None):
        order = self.get_object()
        autoprint = request.query_params.get("autoprint") in ("1", "true", "True")
        html = _render_shipping_label_html(order, autoprint=autoprint)
        return HttpResponse(html, content_type="text/html; charset=utf-8")