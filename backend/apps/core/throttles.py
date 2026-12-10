from rest_framework.throttling import SimpleRateThrottle


class _IdentThrottle(SimpleRateThrottle):
    """Throttle per request identifier (username/identifier) with IP fallback."""

    ident_field = None

    def get_cache_key(self, request, view):
        if request.user and request.user.is_authenticated:
            ident = f"user:{request.user.pk}"
        else:
            try:
                data = request.data or {}
            except Exception:
                data = {}
            value = data.get(self.ident_field) if self.ident_field else None
            ident = f"id:{value}" if value else f"ip:{self.get_ident(request)}"
        return self.cache_format % {"scope": self.scope, "ident": ident}


class CmsLoginThrottle(_IdentThrottle):
    scope = "cms_login"
    ident_field = "username"


class OtpRequestThrottle(_IdentThrottle):
    scope = "otp_request"
    ident_field = "identifier"


class OtpVerifyThrottle(_IdentThrottle):
    scope = "otp_verify"
    ident_field = "identifier"