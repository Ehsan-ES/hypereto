from django.db import migrations, models


class Migration(migrations.Migration):
    dependencies = [
        ("commerce", "0001_initial"),
        ("catalog", "0004_product_cost_and_specifications"),
    ]

    operations = [
        migrations.AddField(
            model_name="orderitem",
            name="unit_cost",
            field=models.PositiveBigIntegerField(default=0),
        ),
    ]
