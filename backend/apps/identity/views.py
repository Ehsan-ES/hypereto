import re
import secrets
from datetime import timedelta
from django.conf import settings
from django.core.cache import cache
from django.utils import timezone
from rest_framework import status
from rest_framework.decorators import api_view, permission_classes, throttle_classes
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework_simplejwt.tokens import RefreshToken
from django.contrib.auth import get_user_model
from django.contrib.auth import authenticate
from rest_framework.throttling import AnonRateThrottle
from apps.core.throttles import CmsLoginThrottle, OtpRequestThrottle, OtpVerifyThrottle
from rest_framework.throttling import AnonRateThrottle

User = get_user_model()


@api_view(["POST"])
@permission_classes([AllowAny])
@throttle_classes([AnonRateThrottle, CmsLoginThrottle])
def cms_login(request):
    username = str(request.data.get("username", "")).strip()
    password = str(request.data.get("password", ""))
    user = authenticate(request=request, username=username, password=password)
    if not user or not user.is_active or not user.is_staff:
        return Response({"detail": "نام کاربری یا گذرواژهٔ مدیر نادرست است."}, status=status.HTTP_401_UNAUTHORIZED)
    refresh = RefreshToken.for_user(user)
    return Response({
        "access": str(refresh.access_token),
        "refresh": str(refresh),
        "username": user.get_username(),
    })


def valid_identifier(value, channel):
    if channel == "email":
        return bool(re.fullmatch(r"[^@\s]+@[^@\s]+\.[^@\s]+", value))
    return bool(re.fullmatch(r"\+?[0-9]{10,15}", value))


@api_view(["POST"])
@permission_classes([AllowAny])
@throttle_classes([AnonRateThrottle, OtpRequestThrottle])
def request_otp(request):
    channel = request.data.get("channel")
    identifier = str(request.data.get("identifier", "")).strip()
    if channel not in {"email", "phone"} or not valid_identifier(identifier, channel):
        return Response({"detail": "A valid email or phone number and channel are required."}, status=status.HTTP_400_BAD_REQUEST)
    if not settings.DEBUG:
        return Response({"detail": "OTP delivery provider is not configured."}, status=status.HTTP_503_SERVICE_UNAVAILABLE)
    code = f"{secrets.randbelow(1_000_000):06d}"
    cache.set(f"otp:{channel}:{identifier}", {"code": code, "expires": timezone.now() + timedelta(minutes=5)}, timeout=300)
    payload = {"detail": "Mock verification code created.", "expires_in": 300}
    payload["mock_code"] = code
    return Response(payload, status=status.HTTP_200_OK)


@api_view(["POST"])
@permission_classes([AllowAny])
@throttle_classes([AnonRateThrottle, OtpVerifyThrottle])
def verify_otp(request):
    channel = request.data.get("channel")
    identifier = str(request.data.get("identifier", "")).strip()
    code = str(request.data.get("code", "")).strip()
    if channel not in {"email", "phone"} or not valid_identifier(identifier, channel) or not re.fullmatch(r"\d{6}", code):
        return Response({"detail": "Valid identifier, channel, and six-digit code are required."}, status=status.HTTP_400_BAD_REQUEST)
    key = f"otp:{channel}:{identifier}"
    stored = cache.get(key)
    if not stored or stored["expires"] <= timezone.now() or not secrets.compare_digest(stored["code"], code):
        return Response({"detail": "Code is invalid or expired."}, status=status.HTTP_400_BAD_REQUEST)
    cache.delete(key)
    user, _ = User.objects.get_or_create(
        username=f"{channel}:{identifier}",
        defaults={"email": identifier if channel == "email" else ""},
    )
    refresh = RefreshToken.for_user(user)
    return Response({"access": str(refresh.access_token), "refresh": str(refresh), "detail": "Verified."})
