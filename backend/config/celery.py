import os
from celery import Celery

os.environ.setdefault("DJANGO_SETTINGS_MODULE", "config.settings")

app = Celery("hypereto")
# namespace="CELERY" یعنی هر متغیر CELERY_* در settings به تنظیمات Celery map می‌شود
app.config_from_object("django.conf:settings", namespace="CELERY")
app.autodiscover_tasks()