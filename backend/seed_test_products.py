"""اسکریپت موقت برای ساخت ۳۰ محصول تست — بعد از تست پاک شود."""
import os
import django

os.environ.setdefault("DJANGO_SETTINGS_MODULE", "config.settings")
django.setup()

from apps.catalog.models import Category, Product

cat = Category.objects.first()
if not cat:
    cat = Category.objects.create(name="تست", slug="test")
    print(f"ساخته شد: دسته {cat.name}")

existing = Product.objects.filter(sku__startswith="TEST-").count()
print(f"محصولات تست موجود: {existing}")

for i in range(30):
    Product.objects.get_or_create(
        sku=f"TEST-{i:03d}",
        defaults={
            "category": cat,
            "name": f"محصول تست {i}",
            "slug": f"test-{i}",
            "price": 1000 + i,
            "is_active": True,
        },
    )

print(f"محصولات فعال: {Product.objects.filter(is_active=True).count()}")
print(f"محصولات تست: {Product.objects.filter(sku__startswith='TEST-').count()}")