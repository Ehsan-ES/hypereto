from django.db import migrations


def create_missing_main_levels(apps, schema_editor):
    Product = apps.get_model("catalog", "Product")
    StockLevel = apps.get_model("inventory", "StockLevel")
    existing_ids = StockLevel.objects.filter(location_code="main").values_list("product_id", flat=True)
    StockLevel.objects.bulk_create(
        [StockLevel(product_id=product_id, location_code="main", on_hand=0) for product_id in Product.objects.exclude(id__in=existing_ids).values_list("id", flat=True)],
        ignore_conflicts=True,
    )


class Migration(migrations.Migration):
    dependencies = [
        ("catalog", "0004_product_cost_and_specifications"),
        ("inventory", "0001_initial"),
    ]

    operations = [
        migrations.RunPython(create_missing_main_levels, migrations.RunPython.noop),
    ]
