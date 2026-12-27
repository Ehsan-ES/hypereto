from django.contrib.auth import get_user_model
from django.db import models, transaction

User = get_user_model()


class CustomerProfile(models.Model):
    user = models.OneToOneField(User, on_delete=models.CASCADE, related_name="profile")
    phone_number = models.CharField(max_length=20, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return f"{self.user.username} — {self.phone_number or '—'}"


class CustomerAddress(models.Model):
    """آدرس‌های متعدد مشتری. اولین آدرس خودکار default می‌شود."""

    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name="addresses")
    label = models.CharField(max_length=50, blank=True)
    receiver_name = models.CharField(max_length=100)
    phone_number = models.CharField(max_length=20)
    province = models.CharField(max_length=50)
    city = models.CharField(max_length=50)
    address = models.TextField()
    postal_code = models.CharField(max_length=10, blank=True)
    house_no = models.CharField(max_length=20, blank=True)
    unit = models.CharField(max_length=20, blank=True)
    is_default = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-is_default", "-created_at"]

    def save(self, *args, **kwargs):
        with transaction.atomic():
            # اولین آدرس کاربر خودکار default می‌شود
            if self._state.adding and not self.is_default:
                if not CustomerAddress.objects.filter(user=self.user).exists():
                    self.is_default = True
            if self.is_default:
                CustomerAddress.objects.filter(user=self.user, is_default=True) \
                    .exclude(pk=self.pk).update(is_default=False)
            super().save(*args, **kwargs)

    def __str__(self):
        return f"{self.user.username} — {self.label or self.city or '—'}"