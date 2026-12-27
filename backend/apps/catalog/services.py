"""سرویس‌های ورود محصول از Excel/ZIP.

- تراکنش partial: هر ردیف atomic مستقل.
- SKU: از Excel (اگر پر باشد) وگرنه خودکار HTO-XXXXXX از max+1.
- دستهٔ ناموجود: خودکار ساخته می‌شود.
- موجودی: از طریق StockLevel/StockMovement (هم‌راستا با inventory).
- عکس: از ZIP استخراج، به default_storage ذخیره.
"""
import io
import os
import zipfile
import re
from datetime import date, datetime
from uuid import uuid4

from django.core.files.base import ContentFile
from django.core.files.storage import default_storage
from django.db import transaction
from django.utils import timezone
from django.utils.text import slugify
from rest_framework.exceptions import ValidationError

from .models import Category, Product, ProductImage

MAX_ZIP_SIZE = 50 * 1024 * 1024
MAX_IMAGE_SIZE = 8 * 1024 * 1024
MAX_ROWS = 2000
SKU_PREFIX = "HTO"
SKU_MIN = 100000
SKU_MAX = 999999
SKU_DIGITS = 6


# --- SKU ---

def get_max_sku_number():
    """بزرگ‌ترین عدد SKU با فرمت HTO-XXXXXX در دیتابیس. اگر نبود، SKU_MIN - 1."""
    qs = Product.objects.filter(sku__startswith=f"{SKU_PREFIX}-").values_list("sku", flat=True)
    max_num = SKU_MIN - 1
    for sku in qs.iterator():
        try:
            num = int(sku[len(SKU_PREFIX) + 1:])
        except (ValueError, TypeError):
            continue
        if SKU_MIN <= num <= SKU_MAX and num > max_num:
            max_num = num
    return max_num


def generate_next_sku():
    next_num = get_max_sku_number() + 1
    if next_num > SKU_MAX:
        raise ValidationError("ظرفیت SKU (HTO-100000 تا HTO-999999) پر شده است.")
    return f"{SKU_PREFIX}-{next_num:0{SKU_DIGITS}d}"


# --- Slug ---

def unique_slug(name):
    base = slugify(name, allow_unicode=True)[:240] or "product"
    slug = base
    counter = 2
    while Product.objects.filter(slug=slug).exists():
        suffix = f"-{counter}"
        slug = f"{base[:240 - len(suffix)]}{suffix}"
        counter += 1
    return slug


# --- Parse helpers ---

def parse_bool(value, default):
    if value in (None, ""):
        return default
    if isinstance(value, bool):
        return value
    text = str(value).strip().lower()
    if text in ("true", "1", "yes", "y", "بله"):
        return True
    if text in ("false", "0", "no", "n", "خیر"):
        return False
    raise ValueError(f"مقدار «{value}» به‌عنوان بولی قابل تفسیر نیست.")


def parse_int(value, field, default=None, min_val=None, max_val=None):
    if value in (None, ""):
        return default
    try:
        num = int(float(value))
    except (ValueError, TypeError):
        raise ValueError(f"{field} «{value}» معتبر نیست.")
    if min_val is not None and num < min_val:
        raise ValueError(f"{field} نمی‌تواند کمتر از {min_val} باشد.")
    if max_val is not None and num > max_val:
        raise ValueError(f"{field} نمی‌تواند بیشتر از {max_val} باشد.")
    return num


def parse_datetime(value, field):
    if value in (None, ""):
        return None
    if isinstance(value, datetime):
        if value.tzinfo:
            return value
        return timezone.make_aware(value, timezone.get_current_timezone())
    if isinstance(value, date):
        dt = datetime(value.year, value.month, value.day)
        return timezone.make_aware(dt, timezone.get_current_timezone())
    text = str(value).strip()
    if not text:
        return None
    # ISO 8601
    try:
        normalized = text.replace("Z", "+00:00")
        parsed = datetime.fromisoformat(normalized)
        if parsed.tzinfo is None:
            parsed = timezone.make_aware(parsed, timezone.get_current_timezone())
        return parsed
    except (ValueError, TypeError):
        pass
    # Jalali
    try:
        import jdatetime
        for fmt in ("%Y/%m/%d %H:%M:%S", "%Y/%m/%d %H:%M", "%Y/%m/%d", "%Y-%m-%d"):
            try:
                j = jdatetime.datetime.strptime(text, fmt)
                g = j.togregorian()
                return timezone.make_aware(g, timezone.get_current_timezone())
            except (ValueError, TypeError):
                continue
    except ImportError:
        pass
    raise ValueError(f"{field} «{text}» قابل تفسیر نیست (ISO یا Jalali).")


def parse_specs(value):
    if not value:
        return {}
    specs = {}
    for line in str(value).split("\n"):
        if ":" not in line:
            continue
        key, _, val = line.partition(":")
        key, val = key.strip(), val.strip()
        if key:
            specs[key] = val
    return specs


# --- Image ---

def detect_image_extension(data: bytes):
    if data.startswith(b"\x89PNG\r\n\x1a\n"):
        return ".png"
    if data.startswith(b"\xff\xd8\xff"):
        return ".jpg"
    if data.startswith((b"GIF87a", b"GIF89a")):
        return ".gif"
    if data.startswith(b"RIFF") and data[8:12] == b"WEBP":
        return ".webp"
    return None


def extract_image_from_zip(zf, filename, request):
    basename = os.path.basename(filename)
    candidates = [n for n in zf.namelist() if os.path.basename(n) == basename]
    if not candidates:
        raise ValueError(f"عکس «{basename}» در ZIP پیدا نشد.")
    data = zf.read(candidates[0])
    if len(data) > MAX_IMAGE_SIZE:
        raise ValueError(f"حجم عکس «{basename}» بیش از ۸ مگابایت است.")
    ext = detect_image_extension(data)
    if not ext:
        raise ValueError(f"فرمت عکس «{basename}» مجاز نیست.")
    stored = default_storage.save(f"uploads/{uuid4().hex}{ext}", ContentFile(data))
    return request.build_absolute_uri(default_storage.url(stored))


# --- Stock ---

def set_stock_quantity(product, target):
    from apps.inventory.models import StockLevel, StockMovement
    if target is None:
        return
    if target < 0:
        raise ValueError("موجودی نمی‌تواند منفی باشد.")
    level, _ = StockLevel.objects.select_for_update().get_or_create(
        product=product, location_code="main",
    )
    if target < level.reserved:
        raise ValueError("موجودی نمی‌تواند از مقدار رزروشده کمتر باشد.")
    delta = target - level.on_hand
    if delta:
        level.on_hand = target
        level.save(update_fields=["on_hand", "updated_at"])
        StockMovement.objects.create(
            product=product,
            kind=StockMovement.Kind.ADJUSTMENT,
            quantity_delta=delta,
            note="ورود اولیه از فایل Excel",
        )


# --- Category ---

def resolve_category(row_dict):
    category_id = row_dict.get("category_id")
    if category_id not in (None, ""):
        try:
            return Category.objects.get(pk=int(category_id))
        except (Category.DoesNotExist, ValueError, TypeError):
            raise ValueError(f"دسته‌بندی با شناسهٔ «{category_id}» پیدا نشد.")
    name = row_dict.get("category")
    if not name or not str(name).strip():
        raise ValueError("دسته‌بندی الزامی است (category یا category_id).")
    name = str(name).strip()[:120]
    category, _ = Category.objects.get_or_create(
        name=name,
        defaults={"is_active": True, "parent": None},
    )
    return category


# --- Row parsing ---

def parse_row(row_dict):
    errors = []

    name_raw = row_dict.get("name")
    name = str(name_raw).strip()[:220] if name_raw is not None else ""
    if not name:
        raise ValueError("نام محصول الزامی است.")

    sku_raw = row_dict.get("sku")
    sku = str(sku_raw).strip() if sku_raw not in (None, "") else ""
    if sku and len(sku) > 80:
        errors.append("SKU حداکثر ۸۰ کاراکتر.")

    try:
        category = resolve_category(row_dict)
    except ValueError as e:
        errors.append(str(e))
        category = None

    try:
        price = parse_int(row_dict.get("price"), "قیمت", min_val=0)
        if price is None:
            errors.append("قیمت الزامی است.")
    except ValueError as e:
        errors.append(str(e))
        price = None

    discount_mode = str(row_dict.get("discount_mode") or "none").strip().lower()
    if discount_mode not in ("none", "percent", "manual"):
        errors.append(f"discount_mode «{discount_mode}» معتبر نیست (none/percent/manual).")
        discount_mode = "none"

    discount_percent = None
    if discount_mode == "percent":
        try:
            discount_percent = parse_int(
                row_dict.get("discount_percent"), "درصد تخفیف", min_val=1, max_val=99,
            )
            if discount_percent is None:
                errors.append("درصد تخفیف برای حالت percent الزامی است.")
        except ValueError as e:
            errors.append(str(e))

    sale_price = None
    if discount_mode == "manual":
        try:
            sale_price = parse_int(row_dict.get("sale_price"), "قیمت فروش", min_val=1)
            if sale_price is None:
                errors.append("قیمت فروش برای حالت manual الزامی است.")
            elif price is not None and sale_price >= price:
                errors.append("قیمت فروش باید کمتر از قیمت اصلی باشد.")
        except ValueError as e:
            errors.append(str(e))

    starts_at = ends_at = None
    try:
        starts_at = parse_datetime(row_dict.get("discount_starts_at"), "شروع تخفیف")
        ends_at = parse_datetime(row_dict.get("discount_ends_at"), "پایان تخفیف")
        if starts_at and ends_at and starts_at >= ends_at:
            errors.append("پایان تخفیف باید بعد از شروع باشد.")
    except ValueError as e:
        errors.append(str(e))

    brand = str(row_dict.get("brand") or "").strip()[:120]
    unit = str(row_dict.get("unit") or "").strip()[:80]
    description = str(row_dict.get("description") or "").strip()
    specifications = parse_specs(row_dict.get("specifications"))
    cost_price = None
    try:
        cost_price = parse_int(row_dict.get("cost_price"), "قیمت خرید", min_val=0, default=0)
    except ValueError as e:
        errors.append(str(e))
    icon_name = str(row_dict.get("icon_name") or "inventory_2").strip()[:60] or "inventory_2"
    stock_quantity = None
    try:
        stock_quantity = parse_int(row_dict.get("stock_quantity"), "موجودی", min_val=0)
    except ValueError as e:
        errors.append(str(e))
    is_active, is_available, is_featured = True, True, False
    try:
        is_active = parse_bool(row_dict.get("is_active"), True)
        is_available = parse_bool(row_dict.get("is_available"), True)
        is_featured = parse_bool(row_dict.get("is_featured"), False)
    except ValueError as e:
        errors.append(str(e))
    legacy_image = str(row_dict.get("image_filename") or "").strip()
    raw_multi = row_dict.get("image_filenames")
    if isinstance(raw_multi, (list, tuple)):
        image_filenames = [str(x).strip() for x in raw_multi if str(x).strip()]
    else:
        raw_multi_str = str(raw_multi or "").strip()
        if raw_multi_str:
            image_filenames = [
                part.strip() for part in re.split(r"[,|]", raw_multi_str) if part.strip()
            ]
        else:
            image_filenames = []
    if not image_filenames and legacy_image:
        image_filenames = [legacy_image]
    # حذف تکراری‌ها با حفظ ترتیب
    seen = set()
    deduped = []
    for img_name in image_filenames:
        if img_name not in seen:
            seen.add(img_name)
            deduped.append(img_name)
    image_filenames = deduped
    
    if errors:
        raise ValueError("؛ ".join(errors))

    if discount_mode == "percent" and discount_percent:
        final_price = round(price * (100 - discount_percent) / 100)
        compare_at = price
    elif discount_mode == "manual" and sale_price:
        final_price = sale_price
        compare_at = price
    else:
        final_price = price
        compare_at = None

    return {
        "name": name,
        "sku": sku,
        "category": category,
        "price": final_price,
        "compare_at_price": compare_at,
        "discount_starts_at": starts_at if discount_mode != "none" else None,
        "discount_ends_at": ends_at if discount_mode != "none" else None,
        "brand": brand,
        "unit": unit,
        "description": description,
        "specifications": specifications,
        "cost_price": cost_price,
        "icon_name": icon_name,
        "stock_quantity": stock_quantity,
        "is_active": is_active,
        "is_available": is_available,
        "is_featured": is_featured,
        "image_filenames": image_filenames,
    }


# --- Import ---

def import_products_from_zip(upload, request):
    if upload.size > MAX_ZIP_SIZE:
        raise ValidationError(
            f"حجم فایل ZIP حداکثر {MAX_ZIP_SIZE // (1024 * 1024)} مگابایت است."
        )

    try:
        zf = zipfile.ZipFile(upload)
    except zipfile.BadZipFile:
        raise ValidationError("فایل ZIP معتبر نیست.")

    with zf:
        xlsx_names = [
            n for n in zf.namelist()
            if n.lower().endswith(".xlsx") and "__macosx" not in n.lower()
        ]
        if not xlsx_names:
            raise ValidationError("فایل Excel (xlsx) داخل ZIP پیدا نشد.")
        xlsx_name = "products.xlsx" if "products.xlsx" in xlsx_names else xlsx_names[0]

        from openpyxl import load_workbook
        try:
            wb = load_workbook(io.BytesIO(zf.read(xlsx_name)), data_only=True)
        except Exception as e:
            raise ValidationError(f"خواندن فایل Excel ناموفق بود: {e}")

        ws = wb.active
        header_row = [str(c.value or "").strip().lower() for c in ws[1]]
        missing = {"name", "price"} - set(header_row)
        if missing:
            raise ValidationError(f"ستون‌های اجباری در Excel غایب: {', '.join(missing)}")
        if "category" not in header_row and "category_id" not in header_row:
            raise ValidationError("حداقل یکی از ستون‌های category یا category_id لازم است.")

        data_rows = list(ws.iter_rows(min_row=2, values_only=True))
        if len(data_rows) > MAX_ROWS:
            raise ValidationError(f"حداکثر {MAX_ROWS} ردیف مجاز است.")

        created, failed, skipped = [], [], 0

        for idx, row in enumerate(data_rows, start=2):
            row_dict = dict(zip(header_row, row))
            name_raw = row_dict.get("name")
            if not name_raw or not str(name_raw).strip():
                skipped += 1
                continue
            try:
                parsed = parse_row(row_dict)
            except ValueError as e:
                failed.append({"row": idx, "errors": [str(e)]})
                continue

            try:
                with transaction.atomic():
                    product, warnings = _create_from_parsed(parsed, zf, request)
                entry = {"row": idx, "id": product.id, "sku": product.sku, "name": product.name}
                if warnings:
                    entry["warnings"] = warnings
                created.append(entry)
            except ValueError as e:
                failed.append({"row": idx, "errors": [str(e)]})
            except Exception as e:
                failed.append({"row": idx, "errors": [f"خطای غیرمنتظره: {e}"]})

        return {"created": created, "failed": failed, "skipped": skipped}


def _create_from_parsed(parsed, zf, request):
    warnings = []
    successful_urls = []
    for filename in parsed.get("image_filenames", []):
        try:
            successful_urls.append(extract_image_from_zip(zf, filename, request))
        except ValueError as e:
            warnings.append(f"عکس «{filename}»: {e}")
    image_url = successful_urls[0] if successful_urls else ""
    extra_image_urls = successful_urls[1:]

    sku = parsed["sku"]
    if not sku:
        sku = generate_next_sku()
    elif Product.objects.filter(sku=sku).exists():
        raise ValueError(f"SKU «{sku}» تکراری است.")

    product = Product.objects.create(
        category=parsed["category"],
        name=parsed["name"],
        sku=sku,
        slug=unique_slug(parsed["name"]),
        price=parsed["price"],
        compare_at_price=parsed["compare_at_price"],
        discount_starts_at=parsed["discount_starts_at"],
        discount_ends_at=parsed["discount_ends_at"],
        brand=parsed["brand"],
        unit=parsed["unit"],
        description=parsed["description"],
        specifications=parsed["specifications"],
        cost_price=parsed["cost_price"] or 0,
        icon_name=parsed["icon_name"],
        is_active=parsed["is_active"],
        is_available=parsed["is_available"],
        is_featured=parsed["is_featured"],
        image_url=image_url,
    )

    for idx, url in enumerate(extra_image_urls):
        ProductImage.objects.create(
            product=product,
            image_url=url,
            alt="",
            sort_order=idx,
        )

    if parsed["stock_quantity"] is not None:
        set_stock_quantity(product, parsed["stock_quantity"])

    return product, warnings


# --- Template ---

def build_import_template():
    from openpyxl import Workbook
    from openpyxl.styles import Font, PatternFill

    wb = Workbook()
    ws = wb.active
    ws.title = "products"

    headers = [
        "sku", "name", "category", "category_id", "price", "brand", "unit",
        "description", "specifications", "image_filenames",
        "discount_mode", "discount_percent", "sale_price",
        "discount_starts_at", "discount_ends_at",
        "stock_quantity", "cost_price", "icon_name",
        "is_active", "is_available", "is_featured",
    ]
    ws.append(headers)

    header_fill = PatternFill(start_color="FFE63946", end_color="FFE63946", fill_type="solid")
    header_font = Font(bold=True, color="FFFFFFFF")
    for cell in ws[1]:
        cell.fill = header_fill
        cell.font = header_font

    start_num = get_max_sku_number() + 1
    for i in range(MAX_ROWS):
        num = start_num + i
        if num > SKU_MAX:
            break
        ws.append([f"{SKU_PREFIX}-{num:0{SKU_DIGITS}d}"] + [""] * (len(headers) - 1))

    info = wb.create_sheet("instructions")
    lines = [
        "راهنمای بارگذاری محصولات",
        "",
        "ستون‌های اجباری: name، price، و حداقل یکی از category / category_id",
        "ستون sku از قبل پر شده — می‌توانی نگه‌داری، ویرایش کنی، یا پاک کنی (خالی = تولید خودکار از max+1).",
        "ردیف‌هایی که name آن‌ها خالی است، نادیده گرفته می‌شوند (skipped).",
        "discount_mode: none / percent / manual",
        "  - percent → discount_percent (1..99) را پر کن.",
        "  - manual → sale_price (< price) را پر کن.",
        "discount_starts_at / discount_ends_at: ISO (2026-12-20T10:00:00) یا Jalali (1403/09/30)",
        "specifications: هر خط یک «key: value»",
        "image_filenames: نام فایل‌های عکس داخل ZIP، جدا شده با کاما یا | (اولین عکس تصویر اصلی می‌شود؛ بقیه در گالری).",
        "برای سازگاری، ستون قدیمی image_filename (تک عکس) هم پذیرفته می‌شود.",
        "is_active / is_available / is_featured: true / false (پیش‌فرض: true / true / false)",
        "ستون category_id بر category اولویت دارد.",
        "اگر SKU تکراری باشد، آن ردیف خطا می‌خورد و بقیه ادامه پیدا می‌کنند (partial import).",
        f"محدودیت‌ها: ZIP حداکثر {MAX_ZIP_SIZE // (1024 * 1024)}MB، هر عکس {MAX_IMAGE_SIZE // (1024 * 1024)}MB، حداکثر {MAX_ROWS} ردیف.",
    ]
    for i, text in enumerate(lines, start=1):
        info.cell(row=i, column=1, value=text)

    # شیت کمکی لیست دسته‌بندی‌ها + DataValidation روی ستون category
    category_names = list(
        Category.objects.order_by("name").values_list("name", flat=True)
    )
    if category_names:
        cat_ws = wb.create_sheet("categories_list")
        cat_ws.append(["category"])
        for name in category_names:
            cat_ws.append([name])

        try:
            cat_col_idx = headers.index("category") + 1
        except ValueError:
            cat_col_idx = None

        if cat_col_idx:
            from openpyxl.utils import get_column_letter
            from openpyxl.worksheet.datavalidation import DataValidation

            cat_letter = get_column_letter(cat_col_idx)
            last_data_row = ws.max_row
            if last_data_row >= 2:
                dv = DataValidation(
                    type="list",
                    formula1=f"categories_list!$A$2:$A${len(category_names) + 1}",
                    allow_blank=True,
                    showErrorMessage=False,
                )
                ws.add_data_validation(dv)
                dv.add(f"{cat_letter}2:{cat_letter}{last_data_row}")

    return wb