from django.contrib import admin
from django.contrib.auth import get_user_model
from django.contrib.auth.admin import UserAdmin as BaseUserAdmin

User = get_user_model()

# FIX: UnicodeUsernameValidator را از فیلد مدل username بردار
# → هم validation فرم (formfield) و هم _post_clean (model.full_clean) را آنلاک می‌کند
_username_field = User._meta.get_field("username")
_username_field.validators = [
    v for v in _username_field.validators
    if v.__class__.__name__ != "UnicodeUsernameValidator"
]


class CustomUserAdmin(BaseUserAdmin):
    """Admin User که فاصله و فارسی را در username قبول می‌کند."""


try:
    admin.site.unregister(User)
except admin.sites.NotRegistered:
    pass

admin.site.register(User, CustomUserAdmin)