import uuid

import structlog


class RequestIDMiddleware:
    """X-Request-ID را از هدر می‌خواند (یا تولید می‌کند) و در contextvars می‌گذارد
    تا همهٔ لاگ‌های structlog این درخواست با یک شناسه tracing شوند.
    همان شناسه در هدر پاسخ برگردانده می‌شود.
    """

    def __init__(self, get_response):
        self.get_response = get_response

    def __call__(self, request):
        request_id = request.META.get("HTTP_X_REQUEST_ID") or str(uuid.uuid4())
        request.request_id = request_id
        structlog.contextvars.bind_contextvars(request_id=request_id)
        response = self.get_response(request)
        response["X-Request-ID"] = request_id
        return response