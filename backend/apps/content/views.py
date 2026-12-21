import django_filters
from pathlib import Path
from uuid import uuid4
from django.core.files.storage import default_storage
from rest_framework import filters, status, viewsets
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAdminUser
from rest_framework.response import Response
from .models import BlogPost, ContentBlock
from .serializers import BlogPostSerializer, ContentBlockSerializer
from apps.core.permissions import has_any_role


class BlogPostViewSet(viewsets.ModelViewSet):
    queryset = BlogPost.objects.all()
    serializer_class = BlogPostSerializer
    filter_backends = [filters.SearchFilter]
    search_fields = ["title", "excerpt", "body", "category"]
    required_roles = ["content_manager", "super_admin"]

    def get_queryset(self):
        queryset = super().get_queryset()
        if self.request.user and self.request.user.is_staff:
            return queryset
        return queryset.filter(is_published=True)


class ContentBlockFilter(django_filters.FilterSet):
    content_page = django_filters.CharFilter(field_name="page")
    placement = django_filters.CharFilter(field_name="placement")

    class Meta:
        model = ContentBlock
        fields = ["content_page", "placement"]


class ContentBlockViewSet(viewsets.ModelViewSet):
    queryset = ContentBlock.objects.all()
    serializer_class = ContentBlockSerializer
    filterset_class = ContentBlockFilter
    required_roles = ["content_manager", "super_admin"]

    def get_queryset(self):
        queryset = super().get_queryset()
        if self.request.user and self.request.user.is_staff:
            return queryset
        return queryset.filter(is_active=True)


def _image_extension(upload):
    header = upload.read(12)
    upload.seek(0)
    if header.startswith(b"\x89PNG\r\n\x1a\n"):
        return ".png"
    if header.startswith(b"\xff\xd8\xff"):
        return ".jpg"
    if header.startswith((b"GIF87a", b"GIF89a")):
        return ".gif"
    if header.startswith(b"RIFF") and header[8:12] == b"WEBP":
        return ".webp"
    return None


@api_view(["GET", "POST"])
@permission_classes(has_any_role("content_manager", "super_admin"))
def cms_media(request):
    if request.method == "GET":
        try:
            _, names = default_storage.listdir("uploads")
        except FileNotFoundError:
            names = []
        return Response([{"name": name, "url": request.build_absolute_uri(default_storage.url(f"uploads/{name}"))} for name in sorted(names, reverse=True)])

    upload = request.FILES.get("file")
    if not upload:
        return Response({"detail": "فایل تصویر ارسال نشده است."}, status=status.HTTP_400_BAD_REQUEST)
    if upload.size > 8 * 1024 * 1024:
        return Response({"detail": "حداکثر حجم تصویر ۸ مگابایت است."}, status=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE)
    extension = _image_extension(upload)
    if extension is None:
        return Response({"detail": "فرمت مجاز تصویر: JPEG، PNG، GIF یا WebP."}, status=status.HTTP_400_BAD_REQUEST)
    name = default_storage.save(f"uploads/{uuid4().hex}{extension}", upload)
    return Response({
        "name": Path(name).name,
        "url": request.build_absolute_uri(default_storage.url(name)),
    }, status=status.HTTP_201_CREATED)

@api_view(["DELETE"])
@permission_classes(has_any_role("content_manager", "super_admin"))
def cms_media_delete(request, name):
    """حذف یک تصویر از uploads."""
    if not name or "/" in name or "\\" in name or ".." in name:
        return Response({"detail": "نام فایل نامعتبر است."}, status=status.HTTP_400_BAD_REQUEST)
    try:
        default_storage.delete(f"uploads/{name}")
    except FileNotFoundError:
        return Response({"detail": "فایل پیدا نشد."}, status=status.HTTP_404_NOT_FOUND)
    return Response(status=status.HTTP_204_NO_CONTENT)

@api_view(["POST"])
@permission_classes(has_any_role(["content_manager", "super_admin"]))
def cms_media_bulk_delete(request):
    """حذف گروهی چند تصویر."""
    names = request.data.get("names")
    if not isinstance(names, list) or not names:
        return Response({"detail": "لیست نام‌ها ارسال نشده."}, status=status.HTTP_400_BAD_REQUEST)
    deleted, failed = [], []
    for raw in names:
        if not isinstance(raw, str) or not raw or "/" in raw or "\\" in raw or ".." in raw:
            failed.append(raw)
            continue
        try:
            default_storage.delete(f"uploads/{raw}")
            deleted.append(raw)
        except FileNotFoundError:
            failed.append(raw)
    return Response({"deleted": deleted, "failed": failed})
