"""Sinh file mẫu import hóa đơn: public/templates/mau_import_hoa_don.xlsx

Chạy: python3 docs/templates/generate-invoice-import-template.py  (từ thư mục rsa-design)
Cột phải khớp INVOICE_IMPORT_COLUMNS trong data/invoiceImportMockData.ts.
"""
from pathlib import Path

from openpyxl import Workbook
from openpyxl.styles import Alignment, Border, Font, PatternFill, Side
from openpyxl.utils import get_column_letter
from openpyxl.worksheet.datavalidation import DataValidation

OUT = Path(__file__).resolve().parents[2] / "public" / "templates" / "mau_import_hoa_don.xlsx"
MAX_ROW = 2000

# (header, required, db column, ghi chú, độ rộng, kiểu)  kiểu: text | money | date
COLUMNS = [
    ("Loại đối tượng", "Có", "rescue_order_v2_id / package_purchase_id", '"Đơn cứu hộ" hoặc "Gói cứu hộ". Quyết định hóa đơn gắn vào bảng nào.', 16, "text"),
    ("Mã đơn / Mã mua gói", "Có", "rescue_order_v2.rescue_order_code / package_purchase.purchase_code", "Đơn cứu hộ: mã RS1… (đơn phải Hoàn thành). Gói cứu hộ: mã mua gói (gói đã thanh toán).", 22, "text"),
    ("Loại hóa đơn", "Có", "invoice_kind", '"Gốc" (NEW), "Điều chỉnh" (ADJUST) hoặc "Thay thế" (REPLACE).', 14, "text"),
    ("Số hóa đơn gốc", "Có điều kiện", "(tham chiếu) invoice.invoice_code", "Bắt buộc khi Loại hóa đơn là Điều chỉnh/Thay thế. Phải là hóa đơn đã ký của cùng đơn/gói.", 16, "text"),
    ("Ký hiệu hóa đơn", "Có", "serial", "Ký hiệu theo TT78, 7 ký tự. VD: 1C26TAA.", 15, "text"),
    ("Số hóa đơn", "Có", "invoice_code", "Chỉ gồm chữ số, tối đa 8 số. Hệ thống tự thêm số 0 đằng trước cho đủ 8 số.", 13, "text"),
    ("Ngày hóa đơn", "Có", "issued_at (đề xuất bổ sung)", "Định dạng dd/MM/yyyy. Không được sau ngày import.", 13, "date"),
    ("Mã tra cứu", "Có", "secure_id", "Mã tra cứu trên phần mềm hóa đơn.", 16, "text"),
    ("Link tra cứu", "Không", "invoice_link", "Để trống → hệ thống tự ghép https://www.meinvoice.vn/tra-cuu/?sc=<Mã tra cứu>.", 34, "text"),
    ("Đối tượng mua", "Có", "invoice_object_type", '"Cá nhân" (INDIVIDUAL) hoặc "Doanh nghiệp" (CORPORATE).', 15, "text"),
    ("Tên người mua", "Có", "customer_name", "Tên người mua hàng trên hóa đơn.", 24, "text"),
    ("Tên đơn vị", "Có điều kiện", "org_name", "Bắt buộc với Doanh nghiệp. Cá nhân để trống → lấy theo Tên người mua.", 30, "text"),
    ("Tiền trước thuế", "Có", "amount", "Số, đơn vị VNĐ. Chỉ hóa đơn Điều chỉnh được nhập số âm (điều chỉnh giảm).", 15, "money"),
    ("Tiền thuế GTGT", "Có", "tax", "Số, đơn vị VNĐ.", 15, "money"),
    ("Tổng tiền thanh toán", "Có", "total_amount", "Phải bằng Tiền trước thuế + Tiền thuế GTGT (lệch tối đa 1 đ).", 18, "money"),
    ("Hình thức thanh toán", "Không", "payment_method", "Ghi như trên hóa đơn. VD: Chuyển khoản/Tiền mặt.", 22, "text"),
    ("Người xuất hóa đơn", "Không", "issued_by", "Username kế toán xuất hóa đơn. Để trống → lấy người import.", 18, "text"),
]

SAMPLES = [
    ["Đơn cứu hộ", "RS12608200007", "Gốc", "", "1C26TAA", "00004563", "20/08/2026", "7NFGHZKJ0N82",
     "https://www.meinvoice.vn/tra-cuu/?sc=7NFGHZKJ0N82", "Cá nhân", "Nguyễn Văn A", "", 462963, 37037, 500000,
     "Chuyển khoản/Tiền mặt", "lytd2"],
    ["Gói cứu hộ", "RS32606200000077", "Gốc", "", "1C26TAA", "00004564", "21/08/2026", "EPF5HRAP9LEJ", "",
     "Doanh nghiệp", "Trần Văn Bình", "Công ty TNHH Logistics An Khang", 2768519, 221481, 2990000, "Chuyển khoản", ""],
    ["Đơn cứu hộ", "RS12608100015", "Điều chỉnh", "00004501", "1C26TAA", "00004565", "22/08/2026", "3VFKH1G690AR", "",
     "Cá nhân", "Lê Hoàng Long", "", -92593, -7407, -100000, "Chuyển khoản", ""],
]

GREEN = "1B8A3E"
thin = Side(style="thin", color="D0D5DD")
BORDER = Border(left=thin, right=thin, top=thin, bottom=thin)
HEAD_FONT = Font(bold=True, color="FFFFFF")
REQ_FILL = PatternFill("solid", fgColor=GREEN)
OPT_FILL = PatternFill("solid", fgColor="667085")
COND_FILL = PatternFill("solid", fgColor="B54708")


def header_row(ws, with_star=True):
    for i, (h, req, *_rest) in enumerate(COLUMNS, start=1):
        c = ws.cell(row=1, column=i, value=f"{h}*" if with_star and req == "Có" else h)
        c.font = HEAD_FONT
        c.fill = REQ_FILL if req == "Có" else COND_FILL if req == "Có điều kiện" else OPT_FILL
        c.alignment = Alignment(horizontal="center", vertical="center", wrap_text=True)
        c.border = BORDER
        ws.column_dimensions[get_column_letter(i)].width = COLUMNS[i - 1][4]
    ws.row_dimensions[1].height = 32
    ws.freeze_panes = "C2"


def format_body(ws, last_row):
    for i, col in enumerate(COLUMNS, start=1):
        kind = col[5]
        for r in range(2, last_row + 1):
            cell = ws.cell(row=r, column=i)
            cell.number_format = "#,##0" if kind == "money" else "@"


def add_lists(ws):
    def dv(formula, col_idx, title, prompt):
        v = DataValidation(type="list", formula1=formula, allow_blank=True, showErrorMessage=True,
                           errorTitle=title, error=prompt, promptTitle=title, prompt=prompt, showInputMessage=True)
        letter = get_column_letter(col_idx)
        v.add(f"{letter}2:{letter}{MAX_ROW}")
        ws.add_data_validation(v)

    dv('"Đơn cứu hộ,Gói cứu hộ"', 1, "Loại đối tượng", "Chọn Đơn cứu hộ hoặc Gói cứu hộ")
    dv('"Gốc,Điều chỉnh,Thay thế"', 3, "Loại hóa đơn", "Chọn Gốc / Điều chỉnh / Thay thế")
    dv('"Cá nhân,Doanh nghiệp"', 10, "Đối tượng mua", "Chọn Cá nhân hoặc Doanh nghiệp")


def build():
    wb = Workbook()

    ws = wb.active
    ws.title = "HoaDon"
    header_row(ws)
    format_body(ws, MAX_ROW)
    add_lists(ws)

    ex = wb.create_sheet("ViDu")
    header_row(ex)
    for r, row in enumerate(SAMPLES, start=2):
        for c, val in enumerate(row, start=1):
            ex.cell(row=r, column=c, value=val).border = BORDER
    format_body(ex, len(SAMPLES) + 1)

    guide = wb.create_sheet("HuongDan")
    guide["A1"] = "HƯỚNG DẪN IMPORT HÓA ĐƠN ĐÃ XUẤT"
    guide["A1"].font = Font(bold=True, size=14, color=GREEN)
    notes = [
        "1. Nhập dữ liệu vào sheet HoaDon, mỗi dòng là 1 hóa đơn. Không đổi tên, thứ tự hay thêm/bớt cột. Sheet ViDu chỉ để tham khảo.",
        "2. Cột tiêu đề xanh lá = bắt buộc, cam = bắt buộc theo điều kiện, xám = không bắt buộc.",
        "3. Mỗi hóa đơn gắn với đúng 1 Đơn cứu hộ (mã RS1…) hoặc 1 Gói cứu hộ (mã mua gói).",
        "4. Mỗi đơn/gói chỉ có 1 hóa đơn Gốc đã ký. Nếu hóa đơn tự động trên hệ thống đang lỗi/chưa ký, dòng import sẽ ghi đè hóa đơn đó.",
        "5. Ký hiệu + Số hóa đơn không được trùng trong file và trên hệ thống.",
        "6. Ngày nhập dạng dd/MM/yyyy (định dạng Text). Số tiền nhập số nguyên, không ghi đơn vị.",
        "7. Hệ thống tự gán: trạng thái hóa đơn = Đã ký (SIGNED), version = 1, mã giao dịch nguồn = <Mã đơn/gói>C<thứ tự>.",
        "8. Dòng lỗi không được ghi. Sửa trực tiếp trên màn Kiểm tra dữ liệu hoặc sửa file rồi tải lại.",
    ]
    for i, n in enumerate(notes, start=3):
        guide.merge_cells(start_row=i, start_column=1, end_row=i, end_column=4)
        guide.cell(row=i, column=1, value=n).alignment = Alignment(wrap_text=True, vertical="top")
        guide.row_dimensions[i].height = 30

    start = len(notes) + 5
    for j, h in enumerate(["Cột", "Bắt buộc", "Cột DB (bảng invoice)", "Quy tắc"], start=1):
        c = guide.cell(row=start, column=j, value=h)
        c.font = HEAD_FONT
        c.fill = REQ_FILL
        c.border = BORDER
    for i, (h, req, db, note, *_r) in enumerate(COLUMNS, start=start + 1):
        for j, val in enumerate([h, req, db, note], start=1):
            c = guide.cell(row=i, column=j, value=val)
            c.border = BORDER
            c.alignment = Alignment(wrap_text=True, vertical="top")
    guide.column_dimensions["A"].width = 24
    guide.column_dimensions["B"].width = 14
    guide.column_dimensions["C"].width = 34
    guide.column_dimensions["D"].width = 70

    OUT.parent.mkdir(parents=True, exist_ok=True)
    wb.save(OUT)
    print(f"Wrote {OUT}")


if __name__ == "__main__":
    build()
