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

class MeUpdateTests(TestCase):
    def setUp(self):
        self.user = get_user_model().objects.create_user(
            username="me-test@example.com", email="me-test@example.com", password="x",
            first_name="علی", last_name="رضایی",
        )
        self.client = APIClient()
        self.client.force_authenticate(self.user)

    def test_patch_me_updates_name_and_phone(self):
        response = self.client.patch("/api/v1/auth/me/", {
            "first_name": "حسن",
            "last_name": "محمدی",
            "phone_number": "09123456789",
        }, format="json")
        self.assertEqual(response.status_code, 200, response.data)
        self.assertEqual(response.data["first_name"], "حسن")
        self.assertEqual(response.data["last_name"], "محمدی")
        self.assertEqual(response.data["phone_number"], "09123456789")
        self.user.refresh_from_db()
        self.assertEqual(self.user.first_name, "حسن")
        self.assertEqual(self.user.profile.phone_number, "09123456789")

    def test_patch_me_rejects_invalid_phone(self):
        response = self.client.patch(
            "/api/v1/auth/me/", {"phone_number": "12345"}, format="json"
        )
        self.assertEqual(response.status_code, 400)

    def test_patch_me_requires_auth(self):
        self.client.force_authenticate(None)
        response = self.client.patch(
            "/api/v1/auth/me/", {"first_name": "x"}, format="json"
        )
        self.assertEqual(response.status_code, 401)


class CustomerAddressTests(TestCase):
    def setUp(self):
        self.user = get_user_model().objects.create_user(
            username="addr@example.com", email="addr@example.com", password="x"
        )
        self.other = get_user_model().objects.create_user(
            username="other@example.com", email="other@example.com", password="x"
        )
        self.client = APIClient()
        self.client.force_authenticate(self.user)

    def _payload(self, **overrides):
        base = {
            "receiver_name": "گیرنده",
            "phone_number": "09121234567",
            "province": "تهران",
            "city": "تهران",
            "address": "خیابان آزادی، پلاک ۱۲",
        }
        base.update(overrides)
        return base

    def _results(self, response):
        data = response.data
        return data["results"] if isinstance(data, dict) and "results" in data else data

    def test_create_first_address_becomes_default(self):
        r = self.client.post("/api/v1/addresses/", self._payload(), format="json")
        self.assertEqual(r.status_code, 201, r.data)
        self.assertTrue(r.data["is_default"])

    def test_second_default_resets_first(self):
        a1 = self.client.post("/api/v1/addresses/", self._payload(label="خانه"), format="json").data
        a2 = self.client.post("/api/v1/addresses/", self._payload(label="کار", is_default=True), format="json").data
        self.assertTrue(a2["is_default"])
        a1_after = self.client.get(f"/api/v1/addresses/{a1['id']}/").data
        self.assertFalse(a1_after["is_default"])

    def test_set_default_swaps(self):
        a1 = self.client.post("/api/v1/addresses/", self._payload(label="خانه"), format="json").data
        a2 = self.client.post("/api/v1/addresses/", self._payload(label="کار"), format="json").data
        r = self.client.post(f"/api/v1/addresses/{a2['id']}/set-default/")
        self.assertEqual(r.status_code, 200)
        self.assertTrue(r.data["is_default"])
        self.assertFalse(self.client.get(f"/api/v1/addresses/{a1['id']}/").data["is_default"])

    def test_other_user_cannot_see_address(self):
        mine = self.client.post("/api/v1/addresses/", self._payload(), format="json").data
        self.client.force_authenticate(self.other)
        r = self.client.get(f"/api/v1/addresses/{mine['id']}/")
        self.assertEqual(r.status_code, 404)

    def test_list_scoped_to_owner(self):
        self.client.post("/api/v1/addresses/", self._payload(), format="json")
        self.client.force_authenticate(self.other)
        self.client.post("/api/v1/addresses/", self._payload(), format="json")
        r = self.client.get("/api/v1/addresses/")
        self.assertEqual(len(self._results(r)), 1)

    def test_invalid_phone_rejected(self):
        r = self.client.post("/api/v1/addresses/", self._payload(phone_number="123"), format="json")
        self.assertEqual(r.status_code, 400)

    def test_invalid_postal_code_rejected(self):
        r = self.client.post("/api/v1/addresses/", self._payload(postal_code="1234"), format="json")
        self.assertEqual(r.status_code, 400)