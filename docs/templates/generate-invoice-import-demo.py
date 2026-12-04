"""Sinh file demo 50 dòng import hóa đơn + danh sách đơn/gói mock tương ứng.

Chạy (từ thư mục rsa-design, sau khi đã sinh template):
    python3 docs/templates/generate-invoice-import-demo.py

Ghi ra:
  - public/templates/demo_import_hoa_don_50.xlsx  (copy template, điền sheet HoaDon)
  - data/invoiceImportDemoTargets.ts               (đơn/gói mock để các dòng demo khớp hệ thống)

Cơ cấu 50 dòng:
  - 43 dòng hợp lệ: 30 đơn cứu hộ + 13 gói cứu hộ, hóa đơn Gốc (có cá nhân và doanh nghiệp)
  - 1 dòng ghi đè hóa đơn tự động đang FAILED (#211081, RS12609160010) → cảnh báo
  - 1 dòng Điều chỉnh giảm cho RS12608100015 (HĐ gốc 00004501) → hợp lệ
  - 5 dòng lỗi: đơn chưa hoàn thành, gói chưa thanh toán, trùng số HĐ trong file,
    doanh nghiệp thiếu tên đơn vị, tổng tiền ≠ tiền trước thuế + thuế
"""
import random
from datetime import date, timedelta
from pathlib import Path

from openpyxl import load_workbook

ROOT = Path(__file__).resolve().parents[2]
TEMPLATE = ROOT / "public" / "templates" / "mau_import_hoa_don.xlsx"
OUT_XLSX = ROOT / "public" / "templates" / "demo_import_hoa_don_50.xlsx"
OUT_TS = ROOT / "data" / "invoiceImportDemoTargets.ts"

rnd = random.Random(20261204)

HO = ["Nguyễn", "Trần", "Lê", "Phạm", "Hoàng", "Huỳnh", "Phan", "Vũ", "Võ", "Đặng", "Bùi", "Đỗ", "Hồ", "Ngô", "Dương", "Lý"]
DEM = ["Văn", "Thị", "Minh", "Quốc", "Thanh", "Đức", "Hữu", "Ngọc", "Thu", "Gia", "Anh", "Xuân"]
TEN = ["An", "Bình", "Cường", "Dũng", "Giang", "Hà", "Hải", "Hiếu", "Hùng", "Khánh", "Lan", "Linh", "Nam", "Phong",
       "Phúc", "Quân", "Sơn", "Tâm", "Thảo", "Trang", "Trung", "Tú", "Việt", "Yến"]
CONG_TY = ["Công ty TNHH Vận tải Hưng Thịnh", "Công ty CP Logistics Sao Việt", "Công ty TNHH Thương mại Đại Phát",
           "Công ty CP Xe khách Phương Nam", "Công ty TNHH Giao nhận Toàn Cầu", "Công ty CP Taxi Xanh Hà Nội",
           "Công ty TNHH Dịch vụ Ô tô Minh Long", "Công ty CP Vận tải Biển Bắc"]
PAY = ["Chuyển khoản", "Chuyển khoản/Tiền mặt", "Tiền mặt", "Ví VETC", "Thẻ ngân hàng"]
RESCUE_PRICES = [350000, 450000, 500000, 650000, 800000, 950000, 1200000, 1500000, 1850000, 2400000, 3200000, 4500000]
PACKAGE_PRICES = [299000, 499000, 990000, 2990000]
ISSUERS = ["lytd2", "lytd2", "hoangpt", "maint3"]
TODAY = date(2026, 12, 4)


def person():
    return f"{rnd.choice(HO)} {rnd.choice(DEM)} {rnd.choice(TEN)}"


def secure_id():
    return "".join(rnd.choice("ABCDEFGHJKLMNPQRSTUVWXYZ0123456789") for _ in range(12))


def split_vat(total):
    amount = round(total / 1.08)
    return amount, total - amount


targets = []  # dict cho file TS
rows = []  # list cell values theo thứ tự cột template
next_no = 4801


def add_target(kind, corporate, eligible=True):
    d = TODAY - timedelta(days=rnd.randint(3, 60))
    n = len(targets) + 1
    if kind == "RESCUE_ORDER":
        code = f"RS1{d:%y%m%d}{n:04d}"
        price = rnd.choice(RESCUE_PRICES)
        status, label = ("COMPLETED", "Hoàn thành") if eligible else ("PROCESSING", "Đang xử lý")
    else:
        code = f"RS3{d:%y%m%d}{n:07d}"
        price = rnd.choice(PACKAGE_PRICES[2:] if corporate else PACKAGE_PRICES)
        status, label = ("PAID", "Đã thanh toán") if eligible else ("UNPAID", "Chưa thanh toán")
    t = dict(id=30000 + n, code=code, type=kind, status=status, statusLabel=label, eligible=eligible,
             customerName=person(), orgName=rnd.choice(CONG_TY) if corporate else "", payableAmount=price, date=d)
    targets.append(t)
    return t


def make_row(t, *, kind="Gốc", original="", total=None, number=None, org=None, tax_delta=0):
    global next_no
    total = t["payableAmount"] if total is None else total
    amount, tax = split_vat(total)
    if number is None:
        number = f"{next_no:08d}"
        next_no += 1
    inv_date = min(t["date"] + timedelta(days=rnd.randint(0, 3)), TODAY)
    sid = secure_id()
    corporate = bool(t["orgName"]) if org is None else True
    return [
        "Đơn cứu hộ" if t["type"] == "RESCUE_ORDER" else "Gói cứu hộ",
        t["code"], kind, original, "1C26TAA", number, f"{inv_date:%d/%m/%Y}", sid,
        f"https://www.meinvoice.vn/tra-cuu/?sc={sid}" if rnd.random() < 0.6 else "",
        "Doanh nghiệp" if corporate else "Cá nhân",
        t["customerName"], t["orgName"] if org is None else org,
        amount, tax + tax_delta, total, rnd.choice(PAY), rnd.choice(ISSUERS),
    ]


# 43 dòng hợp lệ
for i in range(30):
    rows.append(make_row(add_target("RESCUE_ORDER", corporate=i % 6 == 0)))
for i in range(13):
    rows.append(make_row(add_target("PACKAGE_PURCHASE", corporate=i % 4 == 0)))

# Ghi đè hóa đơn tự động FAILED (#211081) — target có sẵn trong MOCK_INVOICE_TARGETS
failed_target = dict(code="RS12609160010", type="RESCUE_ORDER", customerName="Đỗ Minh Tuấn", orgName="",
                     payableAmount=700000, date=date(2026, 9, 16))
rows.insert(12, make_row(failed_target))

# Điều chỉnh giảm 100.000đ cho HĐ gốc 00004501 của RS12608100015
adjust_target = dict(code="RS12608100015", type="RESCUE_ORDER", customerName="Lê Hoàng Long", orgName="",
                     payableAmount=850000, date=date(2026, 11, 20))
rows.insert(25, make_row(adjust_target, kind="Điều chỉnh", original="00004501", total=-100000))

# 5 dòng lỗi
err_rows = [
    make_row(add_target("RESCUE_ORDER", corporate=False, eligible=False)),          # đơn chưa hoàn thành
    make_row(add_target("PACKAGE_PURCHASE", corporate=False, eligible=False)),      # gói chưa thanh toán
    make_row(add_target("RESCUE_ORDER", corporate=False), number=rows[3][5]),       # trùng số HĐ với dòng 5
    make_row(add_target("RESCUE_ORDER", corporate=False), org=""),                  # DN thiếu tên đơn vị
    make_row(add_target("PACKAGE_PURCHASE", corporate=False), tax_delta=5000),      # tổng tiền lệch
]
for pos, r in zip([8, 19, 31, 40, 47], err_rows):
    rows.insert(pos, r)

assert len(rows) == 50, len(rows)

# --- xlsx: copy template, điền sheet HoaDon (giữ định dạng + dropdown)
wb = load_workbook(TEMPLATE)
ws = wb["HoaDon"]
for r, row in enumerate(rows, start=2):
    for c, val in enumerate(row, start=1):
        ws.cell(row=r, column=c, value=val)
wb.save(OUT_XLSX)

# --- TS: danh sách đơn/gói mock
def ts_str(s):
    return "'" + s.replace("'", "\\'") + "'"


lines = [
    "// AUTO-GENERATED bởi docs/templates/generate-invoice-import-demo.py — không sửa tay.",
    "// Đơn/gói mock để file public/templates/demo_import_hoa_don_50.xlsx khớp dữ liệu hệ thống.",
    "import type { InvoiceTargetObject } from './invoiceImportMockData';",
    "",
    "export const DEMO_INVOICE_TARGETS: InvoiceTargetObject[] = [",
]
for t in targets:
    name = t["customerName"]
    lines.append(
        f"  {{ id: {t['id']}, code: {ts_str(t['code'])}, type: {ts_str(t['type'])}, status: {ts_str(t['status'])}, "
        f"statusLabel: {ts_str(t['statusLabel'])}, eligible: {'true' if t['eligible'] else 'false'}, "
        f"customerName: {ts_str(name)}, payableAmount: {t['payableAmount']} }},"
    )
lines.append("];")
OUT_TS.write_text("\n".join(lines) + "\n", encoding="utf-8")

print(f"Wrote {OUT_XLSX} ({len(rows)} rows)")
print(f"Wrote {OUT_TS} ({len(targets)} targets)")
