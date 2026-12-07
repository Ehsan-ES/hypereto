from django.utils import timezone
from rest_framework import serializers
from .models import Account, JournalEntry, JournalLine


class AccountSerializer(serializers.ModelSerializer):
    class Meta:
        model = Account
        fields = ["id", "code", "name", "kind", "parent", "is_active"]


class JournalLineSerializer(serializers.ModelSerializer):
    account_code = serializers.CharField(source="account.code", read_only=True)

    class Meta:
        model = JournalLine
        fields = ["id", "account", "account_code", "debit", "credit", "memo"]


class JournalEntrySerializer(serializers.ModelSerializer):
    lines = JournalLineSerializer(many=True, required=False)

    class Meta:
        model = JournalEntry
        fields = ["id", "reference", "description", "posted_at", "created_at", "is_posted", "lines"]
        read_only_fields = ["id", "created_at"]

    def validate(self, attrs):
        lines = attrs.get("lines")
        if attrs.get("is_posted"):
            if not lines or len(lines) < 2:
                raise serializers.ValidationError({"lines": "برای ثبت سند حداقل دو ردیف لازم است."})
            debits = sum(line.get("debit", 0) for line in lines)
            credits = sum(line.get("credit", 0) for line in lines)
            if debits <= 0 or debits != credits:
                raise serializers.ValidationError({"lines": "جمع بدهکار و بستانکار سند باید برابر و غیرصفر باشد."})
        return attrs

    def create(self, validated_data):
        lines = validated_data.pop("lines", [])
        if validated_data.get("is_posted") and not validated_data.get("posted_at"):
            validated_data["posted_at"] = timezone.now()
        entry = JournalEntry.objects.create(**validated_data)
        JournalLine.objects.bulk_create([JournalLine(entry=entry, **line) for line in lines])
        return entry

    def update(self, instance, validated_data):
        lines = validated_data.pop("lines", None)
        for field, value in validated_data.items():
            setattr(instance, field, value)
        if instance.is_posted and not instance.posted_at:
            instance.posted_at = timezone.now()
        instance.save()
        if lines is not None:
            instance.lines.all().delete()
            JournalLine.objects.bulk_create([JournalLine(entry=instance, **line) for line in lines])
        return instance
