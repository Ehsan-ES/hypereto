import os
os.environ.setdefault("DJANGO_SETTINGS_MODULE", "config.test_settings")

import django
django.setup()

from django.test.utils import setup_test_environment, teardown_test_environment
from django.test.runner import DiscoverRunner
from unittest.mock import patch
from rest_framework.test import APIClient
from django.core.cache import cache
from apps.core.throttles import OtpRequestThrottle, CmsLoginThrottle

setup_test_environment()
runner = DiscoverRunner(verbosity=0, interactive=False)
old_config = runner.setup_databases()

try:
    cache.clear()
    c = APIClient()

    # --- baseline: cms_login (این پاس می‌شود) ---
    print("=== cms_login (baseline) ===")
    with patch.object(CmsLoginThrottle, "get_rate", return_value="2/min"):
        for i in range(4):
            r = c.post("/api/v1/auth/cms/login/", {"username": "x", "password": "wrong"}, format="json")
            print(f"  req {i+1}: {r.status_code}")

    cache.clear()

    # --- target: request_otp (این fail می‌شود) ---
    print("\n=== request_otp ===")

    original_get_cache_key = OtpRequestThrottle.get_cache_key
    def logged_key(self, request, view):
        key = original_get_cache_key(self, request, view)
        print(f"  [get_cache_key] scope={self.scope!r} key={key!r}")
        return key
    OtpRequestThrottle.get_cache_key = logged_key

    original_allow = OtpRequestThrottle.allow_request
    def logged_allow(self, request, view):
        result = original_allow(self, request, view)
        print(f"  [allow] result={result} history={self.history!r} num_requests={self.num_requests} rate={self.rate!r}")
        return result
    OtpRequestThrottle.allow_request = logged_allow

    with patch.object(OtpRequestThrottle, "get_rate", return_value="2/min"):
        for i in range(4):
            r = c.post(
                "/api/v1/auth/otp/request/",
                {"channel": "phone", "identifier": "+989120000001"},
                format="json",
            )
            print(f"  req {i+1}: status={r.status_code}")

    print("\n=== cache keys after ===")
    try:
        for k in list(cache._cache.keys()):
            print(f"  {k!r}")
    except Exception as e:
        print(f"  introspect failed: {e}")

finally:
    runner.teardown_databases(old_config)
    teardown_test_environment()