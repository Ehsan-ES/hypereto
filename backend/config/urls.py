from django.contrib import admin
from django.conf import settings
from django.conf.urls.static import static
from django.urls import include, path
from rest_framework.routers import DefaultRouter
from apps.catalog.views import CategoryViewSet, ProductViewSet
from apps.accounting.views import AccountViewSet, JournalEntryViewSet, financial_report
from apps.commerce.views import OrderViewSet
from apps.content.views import BlogPostViewSet, ContentBlockViewSet, cms_media, cms_media_delete, cms_media_bulk_delete
from apps.core.views import cms_summary, health
from apps.fulfillment.views import DeliverySlotViewSet, ShipmentViewSet
from apps.inventory.views import StockLevelViewSet, StockMovementViewSet
from rest_framework_simplejwt.views import TokenRefreshView
from apps.identity.views import (
    cms_login, request_otp, verify_otp,
    customer_register, customer_login, me,
    CmsUserViewSet, CustomerViewSet, CustomerAddressViewSet,
)

router = DefaultRouter()
router.register("categories", CategoryViewSet)
router.register("products", ProductViewSet)
router.register("articles", BlogPostViewSet)
router.register("content-blocks", ContentBlockViewSet)
router.register("orders", OrderViewSet, basename="order")
router.register("stock-levels", StockLevelViewSet)
router.register("stock-movements", StockMovementViewSet)
router.register("shipments", ShipmentViewSet)
router.register("delivery-slots", DeliverySlotViewSet)
router.register("accounts", AccountViewSet)
router.register("journal-entries", JournalEntryViewSet)
router.register("cms/users", CmsUserViewSet, basename="cms-user")
router.register("cms/customers", CustomerViewSet, basename="cms-customer")
router.register("addresses", CustomerAddressViewSet, basename="address")

urlpatterns = [
    path("admin/", admin.site.urls),
    path("api/v1/health/", health, name="health"),
    path("api/v1/cms/summary/", cms_summary, name="cms-summary"),
    path("api/v1/cms/reports/financial/", financial_report, name="financial-report"),
    path("api/v1/auth/cms/login/", cms_login, name="cms-login"),
    path("api/v1/cms/media/bulk-delete/", cms_media_bulk_delete, name="cms-media-bulk-delete"),
    path("api/v1/cms/media/<str:name>/", cms_media_delete, name="cms-media-delete"),
    path("api/v1/cms/media/", cms_media, name="cms-media"),
    path("api/v1/auth/otp/request/", request_otp, name="request-otp"),
    path("api/v1/auth/otp/verify/", verify_otp, name="verify-otp"),
    path("api/v1/auth/token/refresh/", TokenRefreshView.as_view(), name="token-refresh"),
    path("api/v1/", include(router.urls)),
    path("api/v1/auth/register/", customer_register, name="customer-register"),
    path("api/v1/auth/login/", customer_login, name="customer-login"),
    path("api/v1/auth/me/", me, name="auth-me"),
]

if settings.DEBUG:
    urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)
