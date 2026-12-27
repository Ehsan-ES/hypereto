import random
from django.db import migrations, models


def fill_invoice_numbers(apps, schema_editor):
    Order = apps.get_model("commerce", "Order")
    used = set(
        Order.objects.exclude(invoice_number__isnull=True)
        .values_list("invoice_number", flat=True)
    )
    for order in Order.objects.filter(invoice_number__isnull=True).order_by("id"):
        available = [str(n) for n in range(1000, 10000) if str(n) not in used]
        if not available:
            continue
        num = random.choice(available)
        used.add(num)
        order.invoice_number = num
        order.save(update_fields=["invoice_number"])


class Migration(migrations.Migration):
    dependencies = [
        ("commerce", "0002_orderitem_unit_cost"),
    ]

    operations = [
        migrations.AddField(
            model_name="order",
            name="invoice_number",
            field=models.CharField(blank=True, max_length=4, null=True, unique=True),
        ),
        migrations.AddField(
            model_name="orderitem",
            name="unit_compare_price",
            field=models.PositiveBigIntegerField(blank=True, null=True),
        ),
        migrations.RunPython(fill_invoice_numbers, migrations.RunPython.noop),
    ]