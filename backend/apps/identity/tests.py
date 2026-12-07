from django.test import TestCase, override_settings
from django.contrib.auth import get_user_model
from unittest.mock import patch
from rest_framework.test import APIClient


@override_settings(DEBUG=True)
class MockOtpApiTests(TestCase):
    def setUp(self):
        self.client = APIClient()

    @patch("apps.identity.api.secrets.randbelow", side_effect=[123456, 654321])
    def test_phone_otp_is_random_and_can_be_verified(self, _randbelow):
        identifier = "+989121234567"
        requested = self.client.post(
            "/api/v1/auth/otp/request/",
            {"channel": "phone", "identifier": identifier},
            format="json",
        )
        self.assertEqual(requested.status_code, 200)
        code = requested.data["mock_code"]
        self.assertRegex(code, r"^\d{6}$")

        verified = self.client.post(
            "/api/v1/auth/otp/verify/",
            {"channel": "phone", "identifier": identifier, "code": code},
            format="json",
        )
        self.assertEqual(verified.status_code, 200)
        self.assertIn("access", verified.data)

        second_request = self.client.post(
            "/api/v1/auth/otp/request/",
            {"channel": "phone", "identifier": identifier},
            format="json",
        )
        self.assertNotEqual(second_request.data["mock_code"], code)

    def test_invalid_identifier_is_rejected(self):
        response = self.client.post(
            "/api/v1/auth/otp/request/",
            {"channel": "phone", "identifier": "not-a-phone"},
            format="json",
        )
        self.assertEqual(response.status_code, 400)

    def test_cms_login_requires_staff_and_returns_admin_token(self):
        User = get_user_model()
        User.objects.create_user(username="regular", password="regular-pass")
        User.objects.create_user(username="manager", password="manager-pass", is_staff=True)

        denied = self.client.post("/api/v1/auth/cms/login/", {"username": "regular", "password": "regular-pass"}, format="json")
        self.assertEqual(denied.status_code, 401)

        granted = self.client.post("/api/v1/auth/cms/login/", {"username": "manager", "password": "manager-pass"}, format="json")
        self.assertEqual(granted.status_code, 200)
        self.assertIn("access", granted.data)
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {granted.data['access']}")
        self.assertEqual(self.client.get("/api/v1/cms/summary/").status_code, 200)
