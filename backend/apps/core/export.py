"""Helperهای مشترک خروجی Excel — استفاده در inventory و catalog و commerce."""
from io import BytesIO

from django.http import HttpResponse
from openpyxl import Workbook
from openpyxl.styles import Font, PatternFill


def build_workbook(sheet_title, headers, rows):
    """workbook ساخته‌شده با هدر استایل‌دار و auto-width."""
    wb = Workbook()
    ws = wb.active
    ws.title = str(sheet_title)[:31]  # محدودیت اکسل

    ws.append(headers)
    header_fill = PatternFill(start_color="FFE63946", end_color="FFE63946", fill_type="solid")
    header_font = Font(bold=True, color="FFFFFFFF")
    for cell in ws[1]:
        cell.fill = header_fill
        cell.font = header_font

    for row in rows:
        ws.append(row)

    for col in ws.columns:
        max_len = 0
        for cell in col:
            val = str(cell.value or "")
            if len(val) > max_len:
                max_len = len(val)
        ws.column_dimensions[col[0].column_letter].width = min(50, max(12, max_len + 2))

    return wb


def workbook_http_response(wb, filename):
    """workbook → HttpResponse با Content-Disposition برای دانلود."""
    buf = BytesIO()
    wb.save(buf)
    response = HttpResponse(
        buf.getvalue(),
        content_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    )
    response["Content-Disposition"] = f'attachment; filename="{filename}"'
    return response