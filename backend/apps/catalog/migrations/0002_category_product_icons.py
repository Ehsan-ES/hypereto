from django.db import migrations, models


class Migration(migrations.Migration):
    dependencies = [
        ("catalog", "0001_initial"),
    ]

    operations = [
        migrations.AddField(
            model_name="category",
            name="icon_name",
            field=models.CharField(blank=True, default="category", max_length=60),
        ),
        migrations.AddField(
            model_name="product",
            name="icon_name",
            field=models.CharField(blank=True, default="inventory_2", max_length=60),
        ),
    ]