from .settings import *  # noqa: F401,F403

# تست‌ها LocMemCache می‌خواهند تا به Redis وابسته نباشند.
CACHES = {
    "default": {
        "BACKEND": "django.core.cache.backends.locmem.LocMemCache",
    }
}