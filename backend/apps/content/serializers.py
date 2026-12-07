from rest_framework import serializers
from .models import BlogPost, ContentBlock


class ContentBlockSerializer(serializers.ModelSerializer):
    class Meta:
        model = ContentBlock
        fields = ["id", "key", "title", "page", "placement", "block_type", "content", "is_active", "sort_order"]


class BlogPostSerializer(serializers.ModelSerializer):
    class Meta:
        model = BlogPost
        fields = ["id", "title", "slug", "excerpt", "body", "cover_image_url", "category", "is_published", "published_at", "created_at"]
