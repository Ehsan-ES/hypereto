from django.http import JsonResponse
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAdminUser
from rest_framework.response import Response
from apps.catalog.models import Category, Product
from apps.commerce.models import Order
from apps.content.models import BlogPost, ContentBlock


def health(request):
    return JsonResponse({"status": "ok", "service": "hypereto-api", "api_version": "v1"})


@api_view(["GET"])
@permission_classes([IsAdminUser])
def cms_summary(request):
    return Response({
        "products": Product.objects.count(),
        "active_products": Product.objects.filter(is_active=True).count(),
        "categories": Category.objects.count(),
        "articles": BlogPost.objects.count(),
        "published_articles": BlogPost.objects.filter(is_published=True).count(),
        "content_blocks": ContentBlock.objects.count(),
        "orders": Order.objects.count(),
    })
