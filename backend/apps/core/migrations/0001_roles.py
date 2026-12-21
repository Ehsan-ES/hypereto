from django.db import migrations

ROLES = ["super_admin", "content_manager", "order_manager", "inventory_manager", "accountant"]


def create_groups(apps, schema_editor):
    Group = apps.get_model("auth", "Group")
    for name in ROLES:
        Group.objects.get_or_create(name=name)


class Migration(migrations.Migration):
    initial = True
    dependencies = []
    operations = [migrations.RunPython(create_groups, migrations.RunPython.noop)]