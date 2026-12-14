import pymysql

pymysql.install_as_MySQLdb()

# Celery app را در import اولیه بارگذاری کن تا @shared_taskها همیشه با app شناخته شوند.
from .celery import app as celery_app

__all__ = ("celery_app",)