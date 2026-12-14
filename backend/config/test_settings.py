import os

# Sentry در تست‌ها غیرفعال
os.environ["SENTRY_DSN"] = ""

from .settings import *  # noqa: F401,F403

# Cache روی حافظه — بدون Redis
CACHES = {
    "default": {
        "BACKEND": "django.core.cache.backends.locmem.LocMemCache",
    }
}

# Celery در تست‌ها sync اجرا شود — نیازی به worker یا Redis broker نیست.
# memory:// broker و cache+memory:// result هر دو in-process هستند.
CELERY_TASK_ALWAYS_EAGER = True
CELERY_TASK_EAGER_PROPAGATES = True
CELERY_BROKER_URL = "memory://"
CELERY_RESULT_BACKEND = "cache+memory://"