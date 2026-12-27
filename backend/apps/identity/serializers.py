from django.contrib.auth import get_user_model
from django.contrib.auth.models import Group
from rest_framework import serializers
from apps.core.roles import ALL_ROLES, ROLE_LABELS, ROLE_SUPER_ADMIN
from .models import CustomerAddress


User = get_user_model()


class CmsUserSerializer(serializers.ModelSerializer):
    username = serializers.CharField(max_length=150, validators=[])
    password = serializers.CharField(write_only=True, required=False, allow_blank=True)
    roles = serializers.ListField(
        child=serializers.CharField(),
        write_only=True,
        required=False,
        allow_empty=True,
    )
    role_names = serializers.SerializerMethodField(read_only=True)
    roles_display = serializers.SerializerMethodField(read_only=True)

    class Meta:
        model = User
        fields = [
            "id", "username", "email", "first_name", "last_name",
            "is_active", "is_superuser", "roles", "role_names", "roles_display", "password",
        ]
        read_only_fields = ["id", "is_superuser"]

    def get_role_names(self, obj):
        if obj.is_superuser:
            return [ROLE_SUPER_ADMIN]
        return list(obj.groups.filter(name__in=ALL_ROLES).values_list("name", flat=True))

    def get_roles_display(self, obj):
        return [ROLE_LABELS.get(name, name) for name in self.get_role_names(obj)]

    def validate_username(self, value):
        value = (value or "").strip()
        if not value:
            raise serializers.ValidationError("نام کاربری الزامی است.")
        if len(value) > 150:
            raise serializers.ValidationError("نام کاربری حداکثر ۱۵۰ کاراکتر.")
        qs = User.objects.filter(username=value)
        if self.instance is not None:
            qs = qs.exclude(pk=self.instance.pk)
        if qs.exists():
            raise serializers.ValidationError("این نام کاربری قبلاً استفاده شده است.")
        return value

    def validate_roles(self, value):
        if not isinstance(value, list):
            raise serializers.ValidationError("نقش‌ها باید لیست باشند.")
        cleaned = []
        for r in value:
            r = (r or "").strip()
            if not r:
                continue
            if r not in ALL_ROLES:
                raise serializers.ValidationError(f"نقش نامعتبر: {r}")
            if r not in cleaned:
                cleaned.append(r)
        return cleaned

    def validate(self, attrs):
        if self.instance is None:
            if not attrs.get("password"):
                raise serializers.ValidationError({"password": "رمز عبور الزامی است."})
            if not attrs.get("roles"):
                raise serializers.ValidationError({"roles": "حداقل یک نقش انتخاب کن."})
        return attrs

    def _apply_roles(self, user, roles):
        """گروه‌های کاربر را روی نقش‌های داده‌شده ست کن (فقط گروه‌های سیستمی)."""
        Group.objects.filter(name__in=ALL_ROLES).exists()  # ensure model load
        # حذف همهٔ نقش‌های سیستمی و افزودن نقش‌های جدید (گروه‌های غیرسیستمی دست‌نخورده)
        user.groups.remove(*user.groups.filter(name__in=ALL_ROLES))
        groups = list(Group.objects.filter(name__in=roles))
        if groups:
            user.groups.add(*groups)

    def create(self, validated_data):
        password = validated_data.pop("password", "") or ""
        roles = validated_data.pop("roles", [])
        user = User(
            username=validated_data.get("username"),
            email=validated_data.get("email", "") or validated_data.get("username"),
            first_name=validated_data.get("first_name", ""),
            last_name=validated_data.get("last_name", ""),
            is_active=validated_data.get("is_active", True),
            is_staff=True,
        )
        user.set_password(password)
        user.save()
        self._apply_roles(user, roles)
        return user

    def update(self, instance, validated_data):
        password = validated_data.pop("password", None)
        roles = validated_data.pop("roles", None)
        for attr, value in validated_data.items():
            setattr(instance, attr, value)
        if password:
            instance.set_password(password)
        instance.save()
        if roles is not None:
            self._apply_roles(instance, roles)
        return instance


class CustomerSerializer(serializers.ModelSerializer):
    phone_number = serializers.SerializerMethodField(read_only=True)

    class Meta:
        model = User
        fields = ["id", "username", "email", "first_name", "last_name", "is_active", "date_joined", "phone_number"]
        read_only_fields = ["id", "username", "email", "first_name", "last_name", "date_joined"]

    def get_phone_number(self, obj):
        try:
            return obj.profile.phone_number
        except Exception:
            return ""


class CustomerAddressSerializer(serializers.ModelSerializer):
    phone_number = serializers.RegexField(
        regex=r"^09\d{9}$",
        error_messages={"invalid": "شماره موبایل باید ۱۱ رقم و با ۰۹ شروع شود."},
    )
    postal_code = serializers.RegexField(
        regex=r"^\d{10}$",
        required=False,
        allow_blank=True,
        error_messages={"invalid": "کد پستی باید ۱۰ رقم باشد."},
    )

    class Meta:
        model = CustomerAddress
        fields = [
            "id", "label", "receiver_name", "phone_number", "province", "city",
            "address", "postal_code", "house_no", "unit", "is_default",
            "created_at", "updated_at",
        ]
        read_only_fields = ["id", "created_at", "updated_at"]

    def create(self, validated_data):
        validated_data["user"] = self.context["request"].user
        return super().create(validated_data)


class MeUpdateSerializer(serializers.Serializer):
    first_name = serializers.CharField(max_length=150, required=False, allow_blank=True)
    last_name = serializers.CharField(max_length=150, required=False, allow_blank=True)
    phone_number = serializers.RegexField(
        regex=r"^09\d{9}$",
        required=False,
        allow_blank=True,
        error_messages={"invalid": "شماره موبایل باید ۱۱ رقم و با ۰۹ شروع شود."},
    )

    def apply(self, user, validated_data):
        from .models import CustomerProfile
        if "first_name" in validated_data:
            user.first_name = validated_data["first_name"]
        if "last_name" in validated_data:
            user.last_name = validated_data["last_name"]
        user.save(update_fields=["first_name", "last_name"])
        if "phone_number" in validated_data:
            profile, _ = CustomerProfile.objects.get_or_create(user=user)
            profile.phone_number = validated_data["phone_number"]
            profile.save(update_fields=["phone_number", "updated_at"])
        return user