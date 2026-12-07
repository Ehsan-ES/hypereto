from django.db import models
from django.utils.text import slugify


class ContentBlock(models.Model):
    class Placement(models.TextChoices):
        GLOBAL_TOP = "global_top", "Global top banner"
        HEADER = "header", "Header"
        SIDEBAR = "sidebar", "Sidebar"
        HOME = "home", "Homepage"
        FOOTER = "footer", "Footer"

    key = models.SlugField(max_length=100)
    title = models.CharField(max_length=180, blank=True)
    page = models.CharField(max_length=100, default="home", db_index=True)
    placement = models.CharField(max_length=24, choices=Placement.choices, db_index=True)
    block_type = models.CharField(max_length=40, default="text")
    content = models.JSONField(default=dict, blank=True)
    is_active = models.BooleanField(default=True)
    sort_order = models.PositiveIntegerField(default=0)

    class Meta:
        ordering = ["sort_order", "id"]
        indexes = [models.Index(fields=["page", "placement", "is_active"])]

    def __str__(self):
        return self.title or self.key


class BlogPost(models.Model):
    title = models.CharField(max_length=220)
    slug = models.SlugField(max_length=240, unique=True, blank=True)
    excerpt = models.CharField(max_length=300, blank=True)
    body = models.TextField(blank=True)
    cover_image_url = models.URLField(blank=True)
    category = models.CharField(max_length=100, blank=True)
    is_published = models.BooleanField(default=False)
    published_at = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-published_at", "-created_at"]

    def save(self, *args, **kwargs):
        if not self.slug:
            self.slug = slugify(self.title, allow_unicode=True)
        super().save(*args, **kwargs)

    def __str__(self):
        return self.title
