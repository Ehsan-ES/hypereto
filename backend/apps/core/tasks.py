import structlog
from celery import shared_task

logger = structlog.get_logger(__name__)


@shared_task(name="core.debug_task")
def debug_task(message: str = "ping") -> dict:
    """تسک آزمایشی برای اثبات اتصال worker به broker.
    از health endpoint یا CLI قابل صدا زدن است. هیچ side effect ندارد.
    """
    logger.info("celery.debug_task", message=message)
    return {"pong": message}