"""Sinh file mẫu + file demo cho Xuất hóa đơn hàng loạt, và danh sách đơn/gói mock tương ứng.

Chạy (từ thư mục rsa-design):
    python3 docs/templates/generate-invoice-bulk-issue-files.py

Ghi ra:
  - public/templates/mau_xuat_hoa_don_hang_loat.xlsx   (sheet XuatHoaDon trống + ViDu + HuongDan)
  - public/templates/demo_xuat_hoa_don_hang_loat.xlsx  (26 dòng demo)
  - data/invoiceBulkDemoTargets.ts                     (đơn/gói mock để file demo khớp hệ thống)

Cột phải khớp BULK_ISSUE_COLUMNS trong data/invoiceBulkIssueMockData.ts.

Cơ cấu 26 dòng demo:
  - 15 dòng đầy đủ thông tin, hợp lệ
  - 4 dòng chỉ có Loại + Mã → lỗi "Bắt buộc nhập", ấn Lấy thông tin để sửa
  - 1 dòng Doanh nghiệp thiếu Mã số thuế + Địa chỉ → Lấy thông tin để sửa
  - 1 dòng email sai định dạng
  - 1 dòng tổng tiền lệch số tiền phải thu → cảnh báo
  - 1 dòng đơn có hóa đơn tự động FAILED (RS12609160010) → cảnh báo ghi đè
  - 1 dòng đơn đã có hóa đơn gốc đã ký (RS12608100015) → lỗi, phải xóa dòng
  - 1 dòng đơn đang xử lý (RS12608220046) → lỗi
  - 1 dòng trùng mã với dòng 2 → lỗi
"""
import random
import re
import unicodedata
from datetime import date, timedelta
from pathlib import Path

from openpyxl import Workbook
from openpyxl.styles import Alignment, Border, Font, PatternFill, Side
from openpyxl.utils import get_column_letter
from openpyxl.worksheet.datavalidation import DataValidation

ROOT = Path(__file__).resolve().parents[2]
OUT_TEMPLATE = ROOT / "public" / "templates" / "mau_xuat_hoa_don_hang_loat.xlsx"
OUT_DEMO = ROOT / "public" / "templates" / "demo_xuat_hoa_don_hang_loat.xlsx"
OUT_TS = ROOT / "data" / "invoiceBulkDemoTargets.ts"
SHEET = "XuatHoaDon"
MAX_ROW = 1000

# (header, required, nguồn khi Lấy thông tin, ghi chú, độ rộng, kiểu)
COLUMNS = [
    ("Loại đối tượng", "Có", "Theo mã", '"Đơn cứu hộ" hoặc "Gói cứu hộ".', 16, "text"),
    ("Mã đơn / Mã mua gói", "Có", "—", "Đơn cứu hộ: mã RS1… (đơn Hoàn thành). Gói cứu hộ: mã mua gói (gói đã thanh toán).", 22, "text"),
    ("Đối tượng mua", "Có", "Thông tin xuất hóa đơn trên đơn/gói", '"Cá nhân" hoặc "Doanh nghiệp".', 15, "text"),
    ("Tên người mua", "Có", "Tên khách hàng", "Tên người mua hàng trên hóa đơn.", 24, "text"),
    ("Tên đơn vị", "Có điều kiện", "Tên công ty", "Bắt buộc với Doanh nghiệp.", 32, "text"),
    ("Mã số thuế", "Có điều kiện", "Mã số thuế", "Bắt buộc với Doanh nghiệp. 10 số hoặc 10 số-3 số.", 16, "text"),
    ("Địa chỉ", "Có điều kiện", "Địa chỉ xuất hóa đơn", "Bắt buộc với Doanh nghiệp.", 36, "text"),
    ("Số điện thoại", "Không", "SĐT khách hàng", "10–11 số, bắt đầu bằng 0.", 14, "text"),
    ("Email nhận hóa đơn", "Không", "Email nhận hóa đơn", "Nhiều email cách nhau bằng dấu ;", 28, "text"),
    ("Tổng tiền thanh toán", "Có", "Số tiền phải thu", "Số, VNĐ, > 0. Lệch số tiền phải thu → cảnh báo.", 18, "money"),
    ("Hình thức thanh toán", "Không", "Hình thức thanh toán", "VD: Chuyển khoản/Tiền mặt.", 22, "text"),
]

GREEN = "1B8A3E"
thin = Side(style="thin", color="D0D5DD")
BORDER = Border(left=thin, right=thin, top=thin, bottom=thin)
HEAD_FONT = Font(bold=True, color="FFFFFF")
REQ_FILL = PatternFill("solid", fgColor=GREEN)
OPT_FILL = PatternFill("solid", fgColor="667085")
COND_FILL = PatternFill("solid", fgColor="B54708")

# ---------------------------------------------------------------- mock data
rnd = random.Random(20261205)
TODAY = date(2026, 12, 4)
HO = ["Nguyễn", "Trần", "Lê", "Phạm", "Hoàng", "Phan", "Vũ", "Đặng", "Bùi", "Đỗ", "Ngô", "Dương"]
DEM = ["Văn", "Thị", "Minh", "Quốc", "Thanh", "Đức", "Ngọc", "Gia", "Anh"]
TEN = ["An", "Bảo", "Châu", "Duy", "Hạnh", "Hưng", "Khoa", "Loan", "My", "Nhân", "Oanh", "Phát", "Quỳnh", "Thịnh", "Uyên", "Vinh"]
CONG_TY = ["Công ty TNHH Vận tải Thành Công", "Công ty CP Logistics Đông Dương", "Công ty TNHH Xe du lịch Hòa Bình",
           "Công ty CP Thương mại Kim Long", "Công ty TNHH Dịch vụ Cứu hộ Tân Phú"]
DUONG = ["Nguyễn Trãi", "Lê Văn Lương", "Phạm Hùng", "Trần Duy Hưng", "Giải Phóng", "Cầu Giấy", "Kim Mã", "Láng Hạ"]
QUAN = ["Thanh Xuân, Hà Nội", "Cầu Giấy, Hà Nội", "Đống Đa, Hà Nội", "Nam Từ Liêm, Hà Nội", "Quận 7, TP. Hồ Chí Minh",
        "Bình Thạnh, TP. Hồ Chí Minh"]
PAY = ["Chuyển khoản", "Chuyển khoản/Tiền mặt", "Tiền mặt", "Ví VETC"]
RESCUE_PRICES = [350000, 500000, 650000, 800000, 1200000, 1500000, 2400000]
PACKAGE_PRICES = [299000, 499000, 990000, 2990000]


def slug(s):
    s = unicodedata.normalize("NFD", s).replace("đ", "d").replace("Đ", "D")
    s = "".join(ch for ch in s if unicodedata.category(ch) != "Mn")
    return re.sub(r"[^a-z0-9]", "", s.lower())


targets = []


def add_target(kind, corporate, base_id):
    d = TODAY - timedelta(days=rnd.randint(2, 40))
    n = len(targets) + 1
    tid = base_id + n
    person = f"{rnd.choice(HO)} {rnd.choice(DEM)} {rnd.choice(TEN)}"
    org = rnd.choice(CONG_TY) if corporate else ""
    if kind == "RESCUE_ORDER":
        code = f"RS1{d:%y%m%d}{tid % 10000:04d}"
        price = rnd.choice(RESCUE_PRICES)
    else:
        code = f"RS3{d:%y%m%d}{tid % 10000000:07d}"
        price = rnd.choice(PACKAGE_PRICES[2:] if corporate else PACKAGE_PRICES)
    t = dict(
        id=tid, code=code, type=kind,
        status="COMPLETED" if kind == "RESCUE_ORDER" else "PAID",
        statusLabel="Hoàn thành" if kind == "RESCUE_ORDER" else "Đã thanh toán",
        customerName=person, payableAmount=price,
        buyerType="CORPORATE" if corporate else "INDIVIDUAL",
        orgName=org,
        taxCode=f"01{rnd.randint(10000000, 99999999)}" if corporate else "",
        address=f"Số {rnd.randint(1, 300)} {rnd.choice(DUONG)}, {rnd.choice(QUAN)}" if corporate else "",
        phone=f"09{rnd.randint(10000000, 99999999)}",
        email=(f"ketoan@{slug(org.split(' ', 3)[-1])}.vn" if corporate else f"{slug(person)}@gmail.com"),
        paymentMethod=rnd.choice(PAY),
    )
    targets.append(t)
    return t


def full_row(t):
    return [
        "Đơn cứu hộ" if t["type"] == "RESCUE_ORDER" else "Gói cứu hộ", t["code"],
        "Doanh nghiệp" if t["buyerType"] == "CORPORATE" else "Cá nhân",
        t["customerName"], t["orgName"], t["taxCode"], t["address"], t["phone"], t["email"],
        t["payableAmount"], t["paymentMethod"],
    ]


def code_only(t):
    return ["Đơn cứu hộ" if t["type"] == "RESCUE_ORDER" else "Gói cứu hộ", t["code"]] + [""] * 9


# Seed: đơn/gói dùng cho các lượt xuất mẫu trên màn hình (không nằm trong file demo)
for i in range(10):
    add_target("RESCUE_ORDER" if i % 3 else "PACKAGE_PURCHASE", corporate=i % 4 == 1, base_id=32000)
seed_targets = list(targets)
targets.clear()

rows = []
for i in range(15):
    rows.append(full_row(add_target("RESCUE_ORDER" if i % 3 else "PACKAGE_PURCHASE", corporate=i % 5 == 2, base_id=31000)))
for i in range(4):
    rows.append(code_only(add_target("RESCUE_ORDER" if i % 2 else "PACKAGE_PURCHASE", corporate=i == 1, base_id=31000)))

t = add_target("RESCUE_ORDER", corporate=True, base_id=31000)
r = full_row(t)
r[5] = ""
r[6] = ""
rows.append(r)                                     # DN thiếu MST + địa chỉ

t = add_target("RESCUE_ORDER", corporate=False, base_id=31000)
r = full_row(t)
r[8] = "khachhang.gmail.com"
rows.append(r)                                     # email sai

t = add_target("PACKAGE_PURCHASE", corporate=False, base_id=31000)
r = full_row(t)
r[9] = t["payableAmount"] + 50000
rows.append(r)                                     # lệch tiền → cảnh báo

rows.append(["Đơn cứu hộ", "RS12609160010", "Cá nhân", "Đỗ Minh Tuấn", "", "", "", "0912345678",
             "dominhtuan@gmail.com", 700000, "Chuyển khoản"])  # ghi đè HĐ FAILED
rows.append(["Đơn cứu hộ", "RS12608100015", "Cá nhân", "Lê Hoàng Long", "", "", "", "0987654321",
             "", 850000, "Chuyển khoản"])          # đã có HĐ gốc đã ký
rows.append(["Đơn cứu hộ", "RS12608220046", "Cá nhân", "Phạm Quốc Huy", "", "", "", "", "", 600000, ""])  # đang xử lý

# Xáo để dòng lỗi không dồn cuối; dòng 2 (dòng đầu sau header) giữ là dòng hợp lệ đầu tiên
head, rest = rows[0], rows[1:]
rnd.shuffle(rest)
rows = [head] + rest
rows.insert(9, list(head))                          # trùng mã với dòng 2 (dòng Excel 11)
assert len(rows) == 26, len(rows)


# ---------------------------------------------------------------- xlsx
def header_row(ws):
    for i, (h, req, *_r) in enumerate(COLUMNS, start=1):
        c = ws.cell(row=1, column=i, value=f"{h}*" if req == "Có" else h)
        c.font = HEAD_FONT
        c.fill = REQ_FILL if req == "Có" else COND_FILL if req == "Có điều kiện" else OPT_FILL
        c.alignment = Alignment(horizontal="center", vertical="center", wrap_text=True)
        c.border = BORDER
        ws.column_dimensions[get_column_letter(i)].width = COLUMNS[i - 1][4]
    ws.row_dimensions[1].height = 32
    ws.freeze_panes = "C2"


def format_body(ws, last_row):
    for i, col in enumerate(COLUMNS, start=1):
        for r in range(2, last_row + 1):
            ws.cell(row=r, column=i).number_format = "#,##0" if col[5] == "money" else "@"


def add_lists(ws):
    for formula, col, title, prompt in [
        ('"Đơn cứu hộ,Gói cứu hộ"', 1, "Loại đối tượng", "Chọn Đơn cứu hộ hoặc Gói cứu hộ"),
        ('"Cá nhân,Doanh nghiệp"', 3, "Đối tượng mua", "Chọn Cá nhân hoặc Doanh nghiệp"),
    ]:
        v = DataValidation(type="list", formula1=formula, allow_blank=True, showErrorMessage=True,
                           errorTitle=title, error=prompt, promptTitle=title, prompt=prompt, showInputMessage=True)
        letter = get_column_letter(col)
        v.add(f"{letter}2:{letter}{MAX_ROW}")
        ws.add_data_validation(v)


def fill(ws, data):
    for r, row in enumerate(data, start=2):
        for c, val in enumerate(row, start=1):
            ws.cell(row=r, column=c, value=val if val != "" else None).border = BORDER


def build_workbook(data_rows):
    wb = Workbook()
    ws = wb.active
    ws.title = SHEET
    header_row(ws)
    format_body(ws, MAX_ROW)
    add_lists(ws)
    if data_rows:
        fill(ws, data_rows)

    ex = wb.create_sheet("ViDu")
    header_row(ex)
    samples = [full_row(seed_targets[0]), full_row(seed_targets[1]), code_only(seed_targets[2])]
    fill(ex, samples)
    format_body(ex, len(samples) + 1)

    guide = wb.create_sheet("HuongDan")
    guide["A1"] = "HƯỚNG DẪN XUẤT HÓA ĐƠN HÀNG LOẠT"
    guide["A1"].font = Font(bold=True, size=14, color=GREEN)
    notes = [
        "1. Mỗi dòng sheet XuatHoaDon là 1 Đơn cứu hộ (RS1…) hoặc 1 Gói cứu hộ (mã mua gói) cần xuất hóa đơn Gốc. Không đổi tên, thứ tự cột.",
        "2. Cột xanh lá = bắt buộc, cam = bắt buộc với Doanh nghiệp, xám = không bắt buộc.",
        "3. Có thể chỉ nhập Loại đối tượng + Mã, sau đó ấn \"Lấy thông tin\" trên màn Kiểm tra để hệ thống tự điền thông tin từ đơn/gói.",
        "4. Đơn phải Hoàn thành, gói phải đã thanh toán, chưa có hóa đơn Gốc đã ký và không nằm trong lượt xuất khác đang chờ.",
        "5. Tiền trước thuế và thuế GTGT do hệ thống tự tính từ Tổng tiền theo thuế suất của dịch vụ.",
        "6. Còn lỗi thì không qua được bước Xuất. Tải file lỗi về sửa rồi tải lại, hoặc sửa trực tiếp trên màn hình.",
        "7. Sau khi kiểm tra xong, các dòng chưa xuất có 24 giờ để xuất. Quá hạn sẽ tự chuyển Hết hạn, phải import lại.",
    ]
    for i, n in enumerate(notes, start=3):
        guide.merge_cells(start_row=i, start_column=1, end_row=i, end_column=4)
        guide.cell(row=i, column=1, value=n).alignment = Alignment(wrap_text=True, vertical="top")
        guide.row_dimensions[i].height = 30
    start = len(notes) + 5
    for j, h in enumerate(["Cột", "Bắt buộc", "Lấy thông tin từ", "Quy tắc"], start=1):
        c = guide.cell(row=start, column=j, value=h)
        c.font = HEAD_FONT
        c.fill = REQ_FILL
        c.border = BORDER
    for i, (h, req, src, note, *_r) in enumerate(COLUMNS, start=start + 1):
        for j, val in enumerate([h, req, src, note], start=1):
            c = guide.cell(row=i, column=j, value=val)
            c.border = BORDER
            c.alignment = Alignment(wrap_text=True, vertical="top")
    for letter, w in zip("ABCD", [24, 14, 32, 60]):
        guide.column_dimensions[letter].width = w
    return wb


OUT_TEMPLATE.parent.mkdir(parents=True, exist_ok=True)
build_workbook([]).save(OUT_TEMPLATE)
build_workbook(rows).save(OUT_DEMO)


# ---------------------------------------------------------------- TS
def ts_str(s):
    return "'" + str(s).replace("\\", "\\\\").replace("'", "\\'") + "'"


def ts_target(t):
    keys = ["id", "code", "type", "status", "statusLabel", "eligible", "customerName", "payableAmount",
            "buyerType", "orgName", "taxCode", "address", "phone", "email", "paymentMethod"]
    t = dict(t, eligible=True)
    parts = []
    for k in keys:
        v = t[k]
        parts.append(f"{k}: {'true' if v is True else v if isinstance(v, int) else ts_str(v)}")
    return "  { " + ", ".join(parts) + " },"


lines = [
    "// AUTO-GENERATED bởi docs/templates/generate-invoice-bulk-issue-files.py — không sửa tay.",
    "import type { InvoiceTargetObject } from './invoiceImportMockData';",
    "",
    "/** Đơn/gói trong file public/templates/demo_xuat_hoa_don_hang_loat.xlsx */",
    "export const BULK_DEMO_TARGETS: InvoiceTargetObject[] = [",
    *[ts_target(t) for t in targets],
    "];",
    "",
    "/** Đơn/gói dùng cho các lượt xuất mẫu trên màn hình */",
    "export const BULK_SEED_TARGETS: InvoiceTargetObject[] = [",
    *[ts_target(t) for t in seed_targets],
    "];",
]
OUT_TS.write_text("\n".join(lines) + "\n", encoding="utf-8")

print(f"Wrote {OUT_TEMPLATE}")
print(f"Wrote {OUT_DEMO} ({len(rows)} rows)")
print(f"Wrote {OUT_TS} ({len(targets)} demo + {len(seed_targets)} seed targets)")
