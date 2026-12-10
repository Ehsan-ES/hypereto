import os
os.environ.setdefault("DJANGO_SETTINGS_MODULE", "config.test_settings")

import django
django.setup()

from unittest.mock import patch
from rest_framework.test import APIClient
from django.core.cache import cache
from django.conf import settings
from apps.core.throttles import OtpRequestThrottle

print("=== Settings ===")
print("cache backend:", settings.CACHES["default"]["BACKEND"])
print("rates:", settings.REST_FRAMEWORK["DEFAULT_THROTTLE_RATES"])

print("\n=== Class attrs (قبل از patch) ===")
print("scope:", OtpRequestThrottle.scope)
print("ident_field:", OtpRequestThrottle.ident_field)
print("has class-level rate attr:", "rate" in OtpRequestThrottle.__dict__)
print("rate value (if any):", OtpRequestThrottle.__dict__.get("rate"))
print("get_rate is:", OtpRequestThrottle.get_rate)

cache.clear()
c = APIClient()

print("\n=== اجرا با patch ===")
with patch.object(OtpRequestThrottle, "get_rate", return_value="2/min"):
    print("patched get_rate:", OtpRequestThrottle.get_rate)
    t = OtpRequestThrottle()
    print(f"instance: rate={t.rate!r} num_requests={t.num_requests} duration={t.duration}")
    
    for i in range(4):
        r = c.post(
            "/api/v1/auth/otp/request/",
            {"channel": "phone", "identifier": "+989120000001"},
            format="json",
        )
        print(f"req {i+1}: status={r.status_code}")

    print("\n=== Cache keys ===")
    try:
        for k in cache._cache.keys():
            if "throttle" in str(k):
                print(f"  {k!r}")
    except AttributeError:
        print("  (LocMemCache not introspectable via _cache)")


# === بخش verify_otp ===
print("\n\n=== verify_otp ===")
from apps.core.throttles import OtpVerifyThrottle
from apps.identity.api import verify_otp
print("verify_otp throttle_classes:", verify_otp.cls.throttle_classes)

cache.clear()
with patch.object(OtpVerifyThrottle, "get_rate", return_value="2/min"):
    for i in range(4):
        r = c.post(
            "/api/v1/auth/otp/verify/",
            {"channel": "phone", "identifier": "+989120000009", "code": "000000"},
            format="json",
        )
        print(f"req {i+1}: status={r.status_code}")