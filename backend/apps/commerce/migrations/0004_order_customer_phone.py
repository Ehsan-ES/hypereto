from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ("commerce", "0003_order_invoice_number_orderitem_unit_compare_price"),
    ]

    operations = [
        migrations.AddField(
            model_name="order",
            name="customer_phone",
            field=models.CharField(blank=True, max_length=20),
        ),
    ]