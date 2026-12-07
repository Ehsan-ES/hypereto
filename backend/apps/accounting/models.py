from django.core.exceptions import ValidationError
from django.db import models
from django.db.models import Sum


class Account(models.Model):
    class Kind(models.TextChoices):
        ASSET = "asset", "Asset"
        LIABILITY = "liability", "Liability"
        EQUITY = "equity", "Equity"
        REVENUE = "revenue", "Revenue"
        EXPENSE = "expense", "Expense"

    code = models.CharField(max_length=32, unique=True)
    name = models.CharField(max_length=160)
    kind = models.CharField(max_length=16, choices=Kind.choices)
    parent = models.ForeignKey("self", on_delete=models.PROTECT, null=True, blank=True, related_name="children")
    is_active = models.BooleanField(default=True)

    class Meta:
        ordering = ["code"]

    def __str__(self):
        return f"{self.code} — {self.name}"


class JournalEntry(models.Model):
    reference = models.CharField(max_length=100, unique=True)
    description = models.CharField(max_length=300)
    posted_at = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    is_posted = models.BooleanField(default=False)

    class Meta:
        ordering = ["-created_at"]

    def clean(self):
        if self.is_posted and self.pk:
            totals = self.lines.aggregate(debits=Sum("debit"), credits=Sum("credit"))
            if not totals["debits"] or totals["debits"] != totals["credits"]:
                raise ValidationError("Posted journal entries must have equal, non-zero debits and credits.")


class JournalLine(models.Model):
    entry = models.ForeignKey(JournalEntry, on_delete=models.CASCADE, related_name="lines")
    account = models.ForeignKey(Account, on_delete=models.PROTECT, related_name="journal_lines")
    debit = models.PositiveBigIntegerField(default=0)
    credit = models.PositiveBigIntegerField(default=0)
    memo = models.CharField(max_length=240, blank=True)

    class Meta:
        constraints = [
            models.CheckConstraint(
                condition=(models.Q(debit=0, credit__gt=0) | models.Q(credit=0, debit__gt=0)),
                name="journal_line_exactly_one_side",
            ),
        ]

    def clean(self):
        if bool(self.debit) == bool(self.credit):
            raise ValidationError("A journal line must have either a debit or a credit, not both.")
