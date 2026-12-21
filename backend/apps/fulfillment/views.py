from rest_framework import viewsets
from rest_framework.permissions import IsAdminUser
from .models import DeliverySlot, Shipment
from .serializers import DeliverySlotSerializer, ShipmentSerializer


class ShipmentViewSet(viewsets.ModelViewSet):
    queryset = Shipment.objects.select_related("order")
    serializer_class = ShipmentSerializer
    permission_classes = [IsAdminUser]
    filterset_fields = ["status", "carrier"]
    search_fields = ["tracking_code", "order__id"]
    required_roles = ["fulfillment_manager", "super_admin"]


class DeliverySlotViewSet(viewsets.ModelViewSet):
    queryset = DeliverySlot.objects.all()
    serializer_class = DeliverySlotSerializer
    permission_classes = [IsAdminUser]
    filterset_fields = ["is_active"]
    required_roles = ["fulfillment_manager", "super_admin"]
