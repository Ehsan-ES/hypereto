from django.contrib.auth import get_user_model
from django.test import TestCase
from rest_framework.test import APIClient
from .models import Account


class FinancialReportApiTests(TestCase):
    def setUp(self):
        self.client = APIClient()
        staff = get_user_model().objects.create_user(username="accountant-staff", is_staff=True, is_superuser=True)
        self.client.force_authenticate(staff)
        self.cash = Account.objects.create(code="1000", name="نقد", kind=Account.Kind.ASSET)
        self.revenue = Account.objects.create(code="4000", name="فروش", kind=Account.Kind.REVENUE)
        self.expense = Account.objects.create(code="5000", name="هزینه خرید", kind=Account.Kind.EXPENSE)

    def test_posted_journals_are_summarized_as_profit_and_loss(self):
        response = self.client.post("/api/v1/journal-entries/", {
            "reference": "TEST-PL-1",
            "description": "ثبت درآمد و هزینه",
            "is_posted": True,
            "lines": [
                {"account": self.cash.id, "debit": 100, "credit": 0},
                {"account": self.revenue.id, "debit": 0, "credit": 100},
                {"account": self.expense.id, "debit": 30, "credit": 0},
                {"account": self.cash.id, "debit": 0, "credit": 30},
            ],
        }, format="json")
        self.assertEqual(response.status_code, 201, response.data)
        report = self.client.get("/api/v1/cms/reports/financial/")
        self.assertEqual(report.status_code, 200)
        self.assertEqual(report.data["revenue"], 100)
        self.assertEqual(report.data["expenses"], 30)
        self.assertEqual(report.data["net_profit"], 70)

    def test_unbalanced_posted_journal_is_rejected(self):
        response = self.client.post("/api/v1/journal-entries/", {
            "reference": "TEST-PL-2",
            "description": "سند نامتوازن",
            "is_posted": True,
            "lines": [
                {"account": self.cash.id, "debit": 100, "credit": 0},
                {"account": self.revenue.id, "debit": 0, "credit": 90},
            ],
        }, format="json")
        self.assertEqual(response.status_code, 400)
