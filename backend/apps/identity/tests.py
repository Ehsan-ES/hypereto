from django.test import TestCase, override_settings
from django.contrib.auth import get_user_model
from unittest.mock import patch
from django.core.cache import cache
from rest_framework.test import APIClient


@override_settings(DEBUG=True)
class MockOtpApiTests(TestCase):
    def setUp(self):
        cache.clear()
        self.client = APIClient()

    @patch("apps.identity.views.secrets.randbelow", side_effect=[123456, 654321])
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


@override_settings(DEBUG=True)
class AuthThrottleTests(TestCase):
    """محافظت از endpointهای auth در برابر brute-force.

    نرخ‌ها از settings.REST_FRAMEWORK["DEFAULT_THROTTLE_RATES"] می‌آیند:
      - cms_login:   5/min
      - otp_request: 3/min
      - otp_verify:  5/min

    اگر این نرخ‌ها را در settings تغییر دادی، تعداد iterationهای زیر را هم به‌روز کن.
    """

    def setUp(self):
        cache.clear()
        self.client = APIClient()

    def _login(self, username="x"):
        return self.client.post(
            "/api/v1/auth/cms/login/",
            {"username": username, "password": "wrong"},
            format="json",
        )

    def _otp_request(self, identifier="+989120000001"):
        return self.client.post(
            "/api/v1/auth/otp/request/",
            {"channel": "phone", "identifier": identifier},
            format="json",
        )

    def _otp_verify(self, identifier="+989120000009"):
        return self.client.post(
            "/api/v1/auth/otp/verify/",
            {"channel": "phone", "identifier": identifier, "code": "000000"},
            format="json",
        )

    def test_cms_login_is_throttled_per_username(self):
        # rate: 5/min
        for i in range(5):
            response = self._login("x")
            self.assertEqual(
                response.status_code, 401,
                f"attempt {i + 1}/5 for user 'x' should be 401 (bad creds), got {response.status_code}",
            )
        # ششمین تلاش همان username → throttled
        self.assertEqual(
            self._login("x").status_code, 429,
            "6th attempt for same username should be 429",
        )
        # username دیگر → تحت تأثیر نیست
        self.assertEqual(
            self._login("y").status_code, 401,
            "different username should still be 401, not throttled",
        )

    def test_otp_request_is_throttled_per_identifier(self):
        # rate: 3/min، DEBUG=True پس view کد 200 می‌دهد
        for i in range(3):
            response = self._otp_request("+989120000001")
            self.assertEqual(
                response.status_code, 200,
                f"request {i + 1}/3 for same identifier should be 200, got {response.status_code}",
            )
        # چهارمین درخواست همان identifier → throttled
        self.assertEqual(
            self._otp_request("+989120000001").status_code, 429,
            "4th request for same identifier should be 429",
        )
        # identifier دیگر → تحت تأثیر نیست
        self.assertEqual(
            self._otp_request("+989120000002").status_code, 200,
            "different identifier should still be 200, not throttled",
        )

    def test_otp_verify_is_throttled_per_identifier(self):
        # rate: 5/min، DEBUG=True پس view کد 400 می‌دهد (کد اشتباه)
        for i in range(5):
            response = self._otp_verify("+989120000009")
            self.assertEqual(
                response.status_code, 400,
                f"attempt {i + 1}/5 for same identifier should be 400 (bad code), got {response.status_code}",
            )
        # ششمین تلاش → throttled
        self.assertEqual(
            self._otp_verify("+989120000009").status_code, 429,
            "6th attempt for same identifier should be 429",
        )

class TokenRefreshTests(TestCase):
    def test_refresh_endpoint_returns_new_access(self):
        User = get_user_model()
        User.objects.create_user(username="refresh-user", password="x", is_staff=True)
        client = APIClient()
        login = client.post(
            "/api/v1/auth/cms/login/",
            {"username": "refresh-user", "password": "x"},
            format="json",
        )
        self.assertEqual(login.status_code, 200)
        refresh_token = login.data["refresh"]

        refreshed = client.post(
            "/api/v1/auth/token/refresh/",
            {"refresh": refresh_token},
            format="json",
        )
        self.assertEqual(refreshed.status_code, 200)
        self.assertIn("access", refreshed.data)
        self.assertNotEqual(refreshed.data["access"], login.data["access"])