from django.test import TestCase
from apps.core.tasks import debug_task


class CeleryConfigTests(TestCase):
    """اطمینان از اینکه تنظیمات تست روی Celery اثر کرده‌اند."""

    def test_celery_app_uses_eager_mode_in_tests(self):
        from config.celery import app
        self.assertTrue(app.conf.task_always_eager)
        self.assertEqual(app.conf.broker_url, "memory://")

    def test_celery_task_serializer_is_json(self):
        from config.celery import app
        self.assertEqual(app.conf.task_serializer, "json")
        self.assertEqual(app.conf.result_serializer, "json")


class DebugTaskTests(TestCase):
    """debug_task در eager mode بدون نیاز به worker اجرا می‌شود."""

    def test_debug_task_delay_returns_result(self):
        result = debug_task.delay("hello")
        self.assertTrue(result.successful())
        self.assertEqual(result.get(), {"pong": "hello"})

    def test_debug_task_default_message(self):
        result = debug_task.delay()
        self.assertEqual(result.get(), {"pong": "ping"})

    def test_debug_task_can_be_called_directly(self):
        # فراخوانی مستقیم (بدون queue) هم باید کار کند
        self.assertEqual(debug_task("direct"), {"pong": "direct"})