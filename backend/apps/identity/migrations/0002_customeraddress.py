import django.db.models.deletion
from django.conf import settings
from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ("identity", "0001_initial"),
        migrations.swappable_dependency(settings.AUTH_USER_MODEL),
    ]

    operations = [
        migrations.CreateModel(
            name="CustomerAddress",
            fields=[
                ("id", models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name="ID")),
                ("label", models.CharField(blank=True, max_length=50)),
                ("receiver_name", models.CharField(max_length=100)),
                ("phone_number", models.CharField(max_length=20)),
                ("province", models.CharField(max_length=50)),
                ("city", models.CharField(max_length=50)),
                ("address", models.TextField()),
                ("postal_code", models.CharField(blank=True, max_length=10)),
                ("house_no", models.CharField(blank=True, max_length=20)),
                ("unit", models.CharField(blank=True, max_length=20)),
                ("is_default", models.BooleanField(default=False)),
                ("created_at", models.DateTimeField(auto_now_add=True)),
                ("updated_at", models.DateTimeField(auto_now=True)),
                ("user", models.ForeignKey(
                    on_delete=django.db.models.deletion.CASCADE,
                    related_name="addresses",
                    to=settings.AUTH_USER_MODEL,
                )),
            ],
            options={"ordering": ["-is_default", "-created_at"]},
        ),
    ]