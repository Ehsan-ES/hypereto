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
from django.contrib.auth import get_user_model
from rest_framework import viewsets
from rest_framework.decorators import action
from rest_framework.permissions import IsAuthenticated
from rest_framework_simplejwt.tokens import RefreshToken
from apps.core.permissions import IsSuperAdmin, IsOrderManagerOrSuper
from apps.core.roles import ALL_ROLES, ROLE_LABELS, ROLE_SUPER_ADMIN
from .serializers import CmsUserSerializer, CustomerSerializer, CustomerAddressSerializer
from rest_framework.throttling import AnonRateThrottle
from .models import CustomerProfile, CustomerAddress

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


class CmsUserViewSet(viewsets.ModelViewSet):
    """مدیریت کاربران CMS — فقط super_admin. حذف ممنوع؛ فقط غیرفعال‌سازی."""
    queryset = User.objects.filter(is_staff=True).prefetch_related("groups").order_by("username")
    serializer_class = CmsUserSerializer
    permission_classes = [IsSuperAdmin]
    http_method_names = ["get", "post", "patch", "head", "options"]


class CustomerViewSet(viewsets.ModelViewSet):
    """مدیریت مشتریان — super_admin یا order_manager. فقط ویرایش (فعال/غیرفعال)."""
    queryset = User.objects.filter(is_staff=False).order_by("-date_joined")
    serializer_class = CustomerSerializer
    permission_classes = [IsOrderManagerOrSuper]
    http_method_names = ["get", "patch", "head", "options"]



class CustomerLoginThrottle(AnonRateThrottle):
    scope = "customer_login"


class CustomerRegisterThrottle(AnonRateThrottle):
    scope = "customer_register"


@api_view(["POST"])
@permission_classes([AllowAny])
@throttle_classes([CustomerRegisterThrottle])
def customer_register(request):
    email = (request.data.get("email") or "").strip().lower()
    password = request.data.get("password") or ""
    phone_number = (request.data.get("phone_number") or "").strip()
    first_name = (request.data.get("first_name") or "").strip()
    last_name = (request.data.get("last_name") or "").strip()

    if "@" not in email:
        return Response({"detail": "ایمیل معتبر وارد کنید."}, status=400)
    if len(password) < 6:
        return Response({"detail": "رمز عبور حداقل ۶ کاراکتر باشد."}, status=400)
    if User.objects.filter(username=email).exists():
        return Response({"detail": "این ایمیل قبلاً ثبت شده است."}, status=400)

    user = User.objects.create_user(
        username=email,
        email=email,
        password=password,
        is_staff=False,
        first_name=first_name,
        last_name=last_name,
    )
    if phone_number:
        CustomerProfile.objects.create(user=user, phone_number=phone_number)
    return Response({"detail": "ثبت‌نام با موفقیت انجام شد."}, status=201)


@api_view(["POST"])
@permission_classes([AllowAny])
@throttle_classes([CustomerLoginThrottle])
def customer_login(request):
    email = (request.data.get("email") or "").strip().lower()
    password = request.data.get("password") or ""
    user = User.objects.filter(username=email, is_staff=False).first()
    if not user or not user.check_password(password):
        return Response({"detail": "ایمیل یا رمز عبور اشتباه است."}, status=400)
    if not user.is_active:
        return Response({"detail": "حساب شما غیرفعال شده است."}, status=403)
    refresh = RefreshToken.for_user(user)
    phone = user.profile.phone_number if hasattr(user, "profile") else ""
    return Response({
        "access": str(refresh.access_token),
        "refresh": str(refresh),
        "user": {
            "id": user.id,
            "email": user.email,
            "username": user.username,
            "first_name": user.first_name,
            "last_name": user.last_name,
            "phone_number": phone,
        },
    })


def _me_payload(user):
    roles = []
    if user.is_superuser:
        roles = [ROLE_SUPER_ADMIN]
    elif user.is_staff:
        roles = list(user.groups.filter(name__in=ALL_ROLES).values_list("name", flat=True))
    profile = getattr(user, "profile", None)
    phone = profile.phone_number if profile else ""
    return {
        "id": user.id,
        "username": user.username,
        "email": user.email,
        "first_name": user.first_name,
        "last_name": user.last_name,
        "phone_number": phone,
        "is_staff": user.is_staff,
        "is_superuser": user.is_superuser,
        "roles": roles,
        "roles_display": [ROLE_LABELS.get(r, r) for r in roles] if roles else ([] if user.is_staff else ["مشتری"]),
    }


@api_view(["GET", "PATCH"])
@permission_classes([IsAuthenticated])
def me(request):
    user = request.user
    if request.method == "PATCH":
        from .serializers import MeUpdateSerializer
        serializer = MeUpdateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        serializer.apply(user, serializer.validated_data)
        user.refresh_from_db()
    return Response(_me_payload(user))

class CustomerAddressViewSet(viewsets.ModelViewSet):
    """آدرس‌های متعدد مشتری. هر کاربر فقط آدرس‌های خودش را می‌بیند."""
    serializer_class = CustomerAddressSerializer
    permission_classes = [IsAuthenticated]
    http_method_names = ["get", "post", "patch", "delete", "head", "options"]

    def get_queryset(self):
        return CustomerAddress.objects.filter(user=self.request.user)

    @action(detail=True, methods=["post"], url_path="set-default")
    def set_default(self, request, pk=None):
        addr = self.get_object()
        addr.is_default = True
        addr.save()  # save() خودش بقیه را reset می‌کند
        return Response(self.get_serializer(addr).data)