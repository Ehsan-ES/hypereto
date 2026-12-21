from rest_framework.permissions import BasePermission, SAFE_METHODS
from .roles import ROLE_SUPER_ADMIN, ROLE_ORDER


class IsStaffOrReadOnly(BasePermission):
    """خواندن آزاد؛ نوشتن فقط staff."""
    def has_permission(self, request, view):
        if request.method in SAFE_METHODS:
            return True
        return bool(request.user and request.user.is_authenticated and request.user.is_staff)


class HasRole(BasePermission):
    """خواندن آزاد؛ نوشتن فقط staff با نقش مجاز (یا superuser)."""
    def has_permission(self, request, view):
        if request.method in SAFE_METHODS:
            return True
        user = request.user
        if not user or not user.is_authenticated or not user.is_staff:
            return False
        if user.is_superuser:
            return True
        required = getattr(view, "required_roles", None)
        if not required:
            return True
        return user.groups.filter(name__in=required).exists()


class IsSuperAdmin(BasePermission):
    def has_permission(self, request, view):
        user = request.user
        if not user or not user.is_authenticated or not user.is_staff:
            return False
        if user.is_superuser:
            return True
        return user.groups.filter(name=ROLE_SUPER_ADMIN).exists()


class IsOrderManagerOrSuper(BasePermission):
    def has_permission(self, request, view):
        user = request.user
        if not user or not user.is_authenticated or not user.is_staff:
            return False
        if user.is_superuser:
            return True
        return user.groups.filter(name__in=[ROLE_SUPER_ADMIN, ROLE_ORDER]).exists()

def has_any_role(*roles):
    """Factory returning a list of permission classes.

    Accepts both:
        has_any_role("content_manager", "super_admin")
        has_any_role(["content_manager", "super_admin"])
    """
    # Flatten: اگر یک لیست/تاپل پاس داده شد، بازش کن
    flat = []
    for r in roles:
        if isinstance(r, (list, tuple, set)):
            flat.extend(r)
        else:
            flat.append(r)
    roles_tuple = tuple(flat)

    class _HasAnyRole(BasePermission):
        def has_permission(self, request, view):
            user = request.user
            if not user or not user.is_authenticated or not user.is_staff:
                return False
            if user.is_superuser:
                return True
            return user.groups.filter(name__in=roles_tuple).exists()

    _HasAnyRole.__name__ = "HasAnyRole(" + ",".join(roles_tuple) + ")"
    return [_HasAnyRole]