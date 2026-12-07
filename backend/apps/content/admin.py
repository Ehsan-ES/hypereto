from django.contrib import admin
from .models import BlogPost, ContentBlock


@admin.register(ContentBlock)
class ContentBlockAdmin(admin.ModelAdmin):
    list_display = ["title", "key", "page", "placement", "block_type", "is_active", "sort_order"]
    list_filter = ["page", "placement", "is_active", "block_type"]
    search_fields = ["title", "key"]

    def get_fieldsets(self, request, obj=None):
        return [
            ("جایگاه و وضعیت", {"fields": ("key", "title", "page", "placement", "block_type", "is_active", "sort_order")}),
            ("محتوا و تنظیمات", {
                "fields": ("content",),
                "description": (
                    "برای مدیریت Hero، استوری‌ها، مزایا، نوار ناوبری، رنگ‌ها و تایمرها، "
                    "کلید homepage-config را باز کنید و JSON را ویرایش کنید. راهنمای کامل در CMS_GUIDE.md است."
                ),
            }),
        ]


@admin.register(BlogPost)
class BlogPostAdmin(admin.ModelAdmin):
    list_display = ["title", "category", "is_published", "published_at"]
    list_filter = ["is_published", "category"]
    search_fields = ["title", "body"]
    prepopulated_fields = {"slug": ("title",)}
