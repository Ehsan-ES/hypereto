from django.test import TestCase
from rest_framework.test import APIClient

from .models import ContentBlock


class ContentBlockApiTests(TestCase):
    def setUp(self):
        ContentBlock.objects.create(
            key="test-home-block",
            title="Test home block",
            page="home",
            placement=ContentBlock.Placement.HOME,
            block_type="json",
            content={"heroSlides": [{"title": "Test slide"}]},
        )
        self.client = APIClient()

    def test_home_config_can_be_filtered_without_pagination_conflict(self):
        response = self.client.get(
            "/api/v1/content-blocks/",
            {"content_page": "home", "placement": "home"},
        )
        self.assertEqual(response.status_code, 200)
        blocks = response.data["results"]
        self.assertTrue(any(block["key"] == "test-home-block" for block in blocks))
        self.assertTrue(any(block["key"] == "homepage-config" for block in blocks))
