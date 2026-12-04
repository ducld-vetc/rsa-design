"""Sinh storage XHTML cho trang Confluence "c. Import hóa đơn" (con của 5.1.1.3 Quản lý thanh toán).
Chạy: python3 build.py → import-hoa-don.storage.xhtml
Attachment cần upload cùng trang: public/templates/mau_import_hoa_don.xlsx, public/templates/demo_import_hoa_don_50.xlsx,
public/templates/mau_xuat_hoa_don_hang_loat.xlsx, public/templates/demo_xuat_hoa_don_hang_loat.xlsx
v.2: Bổ sung Xuất hóa đơn hàng loạt (bulk.py)
"""
import importlib.util
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, '..', 'payment-request'))
from build import Raw, blk, code, group, mini, revision, row, table  # noqa: E402

sys.path.insert(0, HERE)
import bulk  # noqa: E402

# Cột template lấy từ script sinh file mẫu để 2 nơi luôn khớp nhau
_spec = importlib.util.spec_from_file_location(
    'tpl', os.path.join(HERE, '..', 'templates', 'generate-invoice-import-template.py'))
tpl = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(tpl)

TEMPLATE_FILE = 'mau_import_hoa_don.xlsx'
DEMO_FILE = 'demo_import_hoa_don_50.xlsx'
SCREEN_HEAD = ['#', 'Field name', 'Component', 'Mandatory', 'Description', 'Data']
SCREEN_W = [45, 160, 120, 100, 760, 240]
N = 6
TOOLBAR_GROUP = 'Thanh công cụ'


def attach(name):
    return f'<ac:link><ri:attachment ri:filename="{name}" /><ac:plain-text-link-body><![CDATA[{name}]]></ac:plain-text-link-body></ac:link>'


def page_link(title):
    return f'<ac:link><ri:page ri:content-title="{title}" /></ac:link>'


# ----------------------------------------------------------------- Đầu trang
def reference():
    return '<h1>Reference</h1>' + table(['Name', 'Link'], [
        row(['Design', Raw('<p><a href="https://rsa-design-pi.vercel.app/#/invoice-import">'
                           'https://rsa-design-pi.vercel.app/#/invoice-import</a></p>')]),
        row(['File mẫu import', Raw(f'<p>{attach(TEMPLATE_FILE)}</p>')]),
        row(['File demo 50 dòng', Raw(f'<p>{attach(DEMO_FILE)}</p>'
                                      '<p>45 dòng hợp lệ (1 dòng ghi đè hóa đơn lỗi, 1 dòng Điều chỉnh), 5 dòng lỗi</p>')]),
        row(['File mẫu xuất hàng loạt', Raw(f'<p>{attach(bulk.BULK_TEMPLATE_FILE)}</p>')]),
        row(['File demo xuất hàng loạt', Raw(f'<p>{attach(bulk.BULK_DEMO_FILE)}</p>'
                                              '<p>26 dòng: 17 hợp lệ (1 ghi đè, 1 lệch tiền), 9 lỗi (6 lỗi sửa được bằng Lấy thông tin)</p>')]),
        row(['Xuất hóa đơn tự động', Raw(f'<p>{page_link("3.2 Xuất hóa đơn (Ecom)")}</p>'
                                         f'<p>{page_link("g. Xuất hóa đơn (Khách hàng)")}</p>')]),
    ], widths=[200, 560], width=760)


def overview():
    return '<h1>Tổng quan</h1>' + table(['Hạng mục', 'Mô tả'], [
        row(['Tính năng', 'Màn hình gồm 3 tab:\n- Tab Import: Import hóa đơn đã xuất (Mục 1)\n- Tab Xuất hàng loạt: Xuất hóa đơn hàng loạt (Mục 2)\n- Tab Hóa đơn: Danh sách hóa đơn (Mục 3)']),
        row(['Import hóa đơn đã xuất',
             'Cho phép kế toán import hàng loạt hóa đơn đã xuất trên phần mềm bên thứ 3 (MISA meInvoice, ...) vào bảng invoice bằng file Excel theo mẫu.\n'
             'Bổ sung cho luồng xuất hóa đơn tự động: Dùng khi hóa đơn được xuất ngoài hệ thống hoặc hóa đơn tự động bị lỗi.']),
        row(['Xuất hóa đơn hàng loạt',
             'Import danh sách Đơn cứu hộ / Gói cứu hộ cần xuất hóa đơn Gốc → Kiểm tra → Hệ thống gửi phần mềm hóa đơn điện tử để ký và phát hành.\n'
             'Chi tiết: Mục 2']),
        row(['Danh sách hóa đơn',
             'Tra cứu toàn bộ hóa đơn đã có số của Đơn cứu hộ / Gói cứu hộ, theo nguồn: Tự động / Import / Xuất hàng loạt.\n'
             'Chi tiết: Mục 3']),
        row(['Đối tượng gắn hóa đơn',
             'Mỗi dòng Excel = 1 bản ghi invoice, gắn với đúng 1 trong 2 đối tượng:\n'
             '- Đơn cứu hộ (rescue_order_v2): Mã đơn dạng RS1… → Lưu invoice.rescue_order_v2_id\n'
             '- Gói cứu hộ (package_purchase): Mã mua gói (purchase_code), gói phải đã thanh toán → Lưu invoice.purchase_id']),
        row(['Loại hóa đơn',
             '- Gốc (NEW)\n- Điều chỉnh (ADJUST): Cho phép số tiền âm (Điều chỉnh giảm)\n- Thay thế (REPLACE)\n'
             'Xuất hóa đơn hàng loạt chỉ xuất hóa đơn Gốc']),
        row(['Người dùng', 'Kế toán, Admin']),
        row(['Menu', 'Quản lý thanh toán → Import & xuất hóa đơn\nTab: Import / Xuất hàng loạt / Hóa đơn']),
    ], widths=[200, 760], width=960)


def permission():
    return '<h1>Permission</h1>' + table(['#', 'Vai trò', 'Quyền', 'Dữ liệu'], [
        row(['1', 'RSA_ADMIN', 'Xem / Import / Xuất hóa đơn hàng loạt', 'Toàn bộ dữ liệu']),
        row(['2', 'RSA_KT', 'Xem / Import / Xuất hóa đơn hàng loạt', 'Toàn bộ dữ liệu']),
        row(['3', 'RSA_DOISOAT', 'Xem / Import / Xuất hóa đơn hàng loạt', 'Toàn bộ dữ liệu']),
        row(['4', 'Vai trò khác', 'Không hiển thị menu', '']),
    ], widths=[40, 150, 360, 300], width=850)


# ----------------------------------------------------------------- Data Dictionary
EXIST, ADD, NEW = 'Có sẵn', 'Bổ sung', 'Tạo mới'
DD_TABLES = [
    ('invoice', 'Bổ sung cột', 'Hóa đơn của Đơn cứu hộ / Gói cứu hộ. Lưu hóa đơn tự động, hóa đơn import và hóa đơn xuất hàng loạt', 'Cả 3 tab'),
    ('invoice_import_batch', NEW, 'Lượt import hóa đơn đã xuất', 'Tab Import'),
    ('invoice_import_line', NEW, 'Từng dòng của lượt import, lưu cả dòng lỗi để sửa và import lại', 'Tab Import'),
    ('invoice_bulk_batch', NEW, 'Lượt xuất hóa đơn hàng loạt, thời hạn xuất 24 giờ', 'Tab Xuất hàng loạt'),
    ('invoice_bulk_line', NEW, 'Từng dòng của lượt xuất, trạng thái xuất của từng đơn/gói', 'Tab Xuất hàng loạt'),
    ('rescue_order_v2', EXIST + ' (Chỉ đọc)', 'Đơn cứu hộ: Tra mã đơn, tên khách', 'Tab Import, Tab Xuất hàng loạt'),
    ('rescue_order_payment', EXIST + ' (Chỉ đọc)', 'Số tiền phải thu của đơn cứu hộ', 'Tab Import, Tab Xuất hàng loạt'),
    ('package_purchase', EXIST + ' (Chỉ đọc)', 'Gói cứu hộ: Tra mã mua gói, trạng thái thanh toán, số tiền phải thu', 'Tab Import, Tab Xuất hàng loạt'),
]
# (cột, kiểu, null, mô tả, trạng thái)
DD_COLUMNS = {
    'invoice': [
        ('invoice_id', 'bigint', 'N', 'Khóa chính', EXIST),
        ('rescue_order_v2_id', 'bigint', 'Y', 'Đơn cứu hộ gắn hóa đơn → rescue_order_v2', EXIST),
        ('purchase_id', 'bigint', 'Y', 'Gói cứu hộ gắn hóa đơn → package_purchase', EXIST),
        ('invoice_kind', 'varchar(20)', 'N', 'NEW (Gốc) / ADJUST (Điều chỉnh) / REPLACE (Thay thế)', EXIST),
        ('invoice_status', 'varchar(255)', 'Y', 'CREATED / DRAFT / SIGNED / FAILED / ADJUSTED', EXIST),
        ('serial', 'varchar(20)', 'Y', 'Ký hiệu hóa đơn. VD: 1C26TAA', EXIST),
        ('invoice_code', 'varchar(255)', 'Y', 'Số hóa đơn, 8 số', EXIST),
        ('secure_id', 'varchar(100)', 'Y', 'Mã tra cứu', EXIST),
        ('invoice_link', 'varchar(255)', 'Y', 'Link tra cứu', EXIST),
        ('invoice_object_type', 'varchar(20)', 'Y', 'INDIVIDUAL (Cá nhân) / CORPORATE (Doanh nghiệp)', EXIST),
        ('customer_name', 'varchar(255)', 'Y', 'Tên người mua', EXIST),
        ('org_name', 'varchar(255)', 'Y', 'Tên đơn vị', EXIST),
        ('tax_code', 'varchar(20)', 'Y', 'Mã số thuế', EXIST),
        ('customer_address', 'varchar(255)', 'Y', 'Địa chỉ', EXIST),
        ('email', 'varchar(255)', 'Y', 'Email nhận hóa đơn', EXIST),
        ('phone', 'varchar(20)', 'Y', 'Số điện thoại', EXIST),
        ('amount', 'bigint', 'Y', 'Tiền trước thuế', EXIST),
        ('tax', 'bigint', 'N', 'Tiền thuế GTGT', EXIST),
        ('total_amount', 'bigint', 'N', 'Tổng tiền thanh toán', EXIST),
        ('payment_method', 'varchar(50)', 'Y', 'Hình thức thanh toán', EXIST),
        ('sequence', 'integer', 'Y', 'Thứ tự hóa đơn của đối tượng (1, 2, …)', EXIST),
        ('source_trans_id', 'varchar(100)', 'Y', '{Mã đơn / Mã mua gói}C{sequence 2 số}', EXIST),
        ('version', 'integer', 'Y', 'Import / xuất hàng loạt ghi 1', EXIST),
        ('issued_by', 'varchar(100)', 'Y', 'Người xuất hóa đơn', EXIST),
        ('created_at', 'timestamp', 'Y', 'Ngày hóa đơn (Import: Theo cột Ngày hóa đơn; Xuất hàng loạt: Thời điểm xuất)', EXIST),
        ('created_by', 'varchar(255)', 'Y', 'Người tạo', EXIST),
        ('updated_at / updated_by', 'timestamp / varchar(255)', 'Y', 'Lần cập nhật cuối (Ghi đè hóa đơn lỗi)', EXIST),
        ('source', 'varchar(20)', 'N', 'Nguồn hóa đơn: AUTO (Mặc định) / IMPORT / BULK', ADD),
        ('import_batch_id', 'bigint', 'Y', 'Lượt import tạo / ghi đè hóa đơn → invoice_import_batch', ADD),
        ('bulk_batch_id', 'bigint', 'Y', 'Lượt xuất hàng loạt tạo / ghi đè hóa đơn → invoice_bulk_batch', ADD),
    ],
    'invoice_import_batch': [
        ('id', 'bigserial', 'N', 'Khóa chính', NEW),
        ('import_code', 'varchar(30)', 'N', 'Mã import IHD{yyMMdd}-{nnn}, unique', NEW),
        ('file_name', 'varchar(255)', 'N', 'Tên file Excel', NEW),
        ('total_rows', 'int', 'N', 'Tổng dòng có dữ liệu', NEW),
        ('success_rows', 'int', 'N', 'Số dòng ghi vào invoice', NEW),
        ('error_rows', 'int', 'N', 'Số dòng lỗi', NEW),
        ('rescue_order_rows', 'int', 'N', 'Số dòng thành công gắn Đơn cứu hộ', NEW),
        ('package_rows', 'int', 'N', 'Số dòng thành công gắn Gói cứu hộ', NEW),
        ('status', 'varchar(20)', 'N', 'SUCCESS / PARTIAL / FAILED', NEW),
        ('created_at / created_by', 'timestamp / varchar(100)', 'N', 'Thời điểm và người import', NEW),
    ],
    'invoice_import_line': [
        ('id', 'bigserial', 'N', 'Khóa chính', NEW),
        ('batch_id', 'bigint', 'N', 'Lượt import → invoice_import_batch', NEW),
        ('excel_row', 'int', 'N', 'Số dòng trên Excel', NEW),
        ('result', 'varchar(10)', 'N', 'SUCCESS / FAILED', NEW),
        ('action', 'varchar(10)', 'Y', 'INSERT (Thêm mới) / UPDATE (Ghi đè hóa đơn lỗi)', NEW),
        ('invoice_id', 'bigint', 'Y', 'Hóa đơn đã ghi → invoice', NEW),
        ('raw_values', 'jsonb', 'N', 'Giá trị 17 cột như trên file', NEW),
        ('errors', 'jsonb', 'Y', 'Lỗi từng cột {cột: message}', NEW),
    ],
    'invoice_bulk_batch': [
        ('id', 'bigserial', 'N', 'Khóa chính', NEW),
        ('batch_code', 'varchar(30)', 'N', 'Mã lượt XHD{yyMMdd}-{nnn}, unique', NEW),
        ('file_name', 'varchar(255)', 'N', 'Tên file Excel (Lần tải gần nhất)', NEW),
        ('step', 'smallint', 'N', 'Bước hiện tại: 2 Xem dữ liệu / 3 Kiểm tra / 4 Xuất', NEW),
        ('status', 'varchar(20)', 'N', 'CHECKING / READY / DONE / EXPIRED', NEW),
        ('checked_at', 'timestamp', 'Y', 'Thời điểm kiểm tra xong (Sang bước 4)', NEW),
        ('expires_at', 'timestamp', 'Y', 'Hạn xuất = checked_at + 24 giờ', NEW),
        ('created_at / created_by', 'timestamp / varchar(100)', 'N', 'Thời điểm và người tạo lượt', NEW),
    ],
    'invoice_bulk_line': [
        ('id', 'bigserial', 'N', 'Khóa chính', NEW),
        ('batch_id', 'bigint', 'N', 'Lượt xuất → invoice_bulk_batch', NEW),
        ('excel_row', 'int', 'N', 'Số dòng trên Excel', NEW),
        ('raw_values', 'jsonb', 'N', 'Giá trị 11 cột (Đã sửa trên màn hình)', NEW),
        ('rescue_order_v2_id', 'bigint', 'Y', 'Đơn cứu hộ → rescue_order_v2. Unique khi status in (READY, ISSUING, FAILED)', NEW),
        ('purchase_id', 'bigint', 'Y', 'Gói cứu hộ → package_purchase. Unique khi status in (READY, ISSUING, FAILED)', NEW),
        ('action', 'varchar(10)', 'Y', 'INSERT / UPDATE', NEW),
        ('update_invoice_id', 'bigint', 'Y', 'Hóa đơn lỗi sẽ ghi đè → invoice', NEW),
        ('status', 'varchar(20)', 'N', 'PENDING / READY / ISSUING / ISSUED / FAILED / EXPIRED', NEW),
        ('message', 'text', 'Y', 'Lý do thất bại', NEW),
        ('invoice_id', 'bigint', 'Y', 'Hóa đơn đã tạo / ghi đè → invoice', NEW),
        ('issued_at / issued_by', 'timestamp / varchar(100)', 'Y', 'Thời điểm và người xuất', NEW),
    ],
    'rescue_order_v2': [
        ('rescue_order_v2_id', 'bigint', 'N', 'Khóa chính', EXIST),
        ('rescue_order_code', 'varchar(50)', 'N', 'Mã đơn RS1…', EXIST),
        ('status', 'varchar(30)', 'N', 'Trạng thái đơn', EXIST),
        ('rescuer_name', 'varchar(255)', 'Y', 'Tên khách, so với Tên người mua (Cảnh báo)', EXIST),
    ],
    'rescue_order_payment': [
        ('rescue_order_v2_id', 'bigint', 'Y', 'Đơn cứu hộ → rescue_order_v2', EXIST),
        ('total_amount', 'bigint', 'Y', 'Số tiền phải thu', EXIST),
    ],
    'package_purchase': [
        ('purchase_id', 'bigint', 'N', 'Khóa chính', EXIST),
        ('purchase_code', 'varchar(30)', 'N', 'Mã mua gói', EXIST),
        ('status', 'varchar(10)', 'N', 'Đã thanh toán: \'1\' ACTIVE, \'3\' EXPIRING_SOON, \'4\' EXPIRED, \'6\' PENDING_PAYMENT_TIC', EXIST),
        ('total_amount', 'bigint', 'Y', 'Số tiền phải thu', EXIST),
    ],
}


def data_dictionary():
    out = '<h1>Data Dictionary</h1><h2>Danh sách bảng</h2>' + table(
        ['#', 'Bảng', 'Thay đổi', 'Mô tả', 'Dùng ở'],
        [row([str(i), t, kind, desc, used]) for i, (t, kind, desc, used) in enumerate(DD_TABLES, start=1)],
        widths=[40, 220, 160, 560, 240], width=1220)
    out += blk('Quan hệ chính:\n'
               '- invoice.rescue_order_v2_id → rescue_order_v2, invoice.purchase_id → package_purchase (Mỗi hóa đơn gắn đúng 1 trong 2)\n'
               '- invoice.import_batch_id → invoice_import_batch; invoice_import_line.batch_id → invoice_import_batch; invoice_import_line.invoice_id → invoice\n'
               '- invoice.bulk_batch_id → invoice_bulk_batch; invoice_bulk_line.batch_id → invoice_bulk_batch; invoice_bulk_line.invoice_id / update_invoice_id → invoice')
    for t, *_r in DD_TABLES:
        out += f'<h2>{t}</h2>' + table(
            ['#', 'Cột', 'Kiểu', 'Null', 'Mô tả', 'Thay đổi'],
            [row([str(i), c, ty, nl, d, st]) for i, (c, ty, nl, d, st) in enumerate(DD_COLUMNS[t], start=1)],
            widths=[40, 220, 200, 60, 600, 100], width=1220)
    return out


# ----------------------------------------------------------------- Screen Description
def flow():
    return '<h1>1. Tab Import — Import hóa đơn đã xuất</h1><h2>Luồng màn hình</h2>' + table(
        ['#', 'Màn hình', 'Điều kiện vào', 'Hành động chính'], [
            row(['1', 'Danh sách lượt import', 'Menu Import & xuất hóa đơn → Tab "Import" (Mặc định)', 'Tra cứu lượt import, mở chi tiết, bắt đầu import']),
            row(['2', 'Tải file hóa đơn', 'Ấn nút "Import hóa đơn" trên màn 1', 'Chọn / kéo thả file Excel']),
            row(['3', 'Kiểm tra dữ liệu hóa đơn', 'Chọn file thành công ở màn 2', 'Xem kết quả kiểm tra, sửa trực tiếp, ghi hóa đơn hợp lệ']),
            row(['4', 'Chi tiết lượt import', 'Ấn icon Xem hoặc Mã import trên màn 1', 'Xem dòng thành công / thất bại, sửa và import lại']),
        ], widths=[40, 300, 330, 330], width=1000)


def screen_list():
    rows = [
        group(TOOLBAR_GROUP, N),
        row(['1', 'Tìm kiếm nhanh', 'Select + Text', 'N', 'Chọn trường: Mã import (Mặc định) / Tên file\nPlaceholder: "Tìm kiếm theo {trường}"\nĐổi trường → Xóa giá trị đang nhập\nCách tìm kiếm: Tìm kiếm tương tự, áp dụng khi ấn Tìm kiếm hoặc Enter',
             'invoice_import_batch.import_code / file_name']),
        row(['2', 'Trạng thái', 'Select', 'N', 'Giá trị:\n- Tất cả trạng thái (Mặc định)\n- Thành công: Toàn bộ dòng ghi thành công\n- Một phần: Có dòng thành công và có dòng lỗi\n- Thất bại: Không có dòng nào thành công\nChọn → Lọc ngay',
             'invoice_import_batch.status (SUCCESS / PARTIAL / FAILED)']),
        row(['3', 'Nút Tìm kiếm', 'Button', 'N/A', 'Áp dụng giá trị tìm kiếm nhanh', '']),
        row(['4', 'Nút Xóa lọc', 'Button', 'N/A', 'Đưa ô tìm kiếm và bộ lọc về mặc định\nDisable khi chưa có điều kiện nào', '']),
        row(['5', 'Nút Import hóa đơn', 'Button', 'N/A', 'Ấn → Mở màn Tải file hóa đơn', '']),
        row(['6', 'Nút Tải file mẫu', 'Button', 'N/A', f'Ấn → Tải file mẫu {TEMPLATE_FILE}', '']),
        group('Danh sách lượt import', N),
        row(['7', 'Danh sách lượt import', 'Table', 'N/A',
             ['Sắp xếp: Ngày tạo giảm dần\nThao tác: Ấn icon Xem hoặc Mã import → Mở Chi tiết lượt import\nDanh sách cột:',
              mini(['#', 'Cột', 'Mô tả'], [
                  ['1', 'STT', ''], ['2', 'Thao tác', 'Icon Xem chi tiết'], ['3', 'Mã import', 'Định dạng IHD{yyMMdd}-{số thứ tự 3 số}\nVD: IHD261204-003'],
                  ['4', 'Tên file', 'Tên file Excel đã tải lên'], ['5', 'Tổng dòng', 'Số dòng có dữ liệu trong file'],
                  ['6', 'Thành công', 'Số dòng đã ghi vào invoice'], ['7', 'Lỗi', 'Số dòng không được ghi'],
                  ['8', 'Đơn cứu hộ', 'Số dòng thành công gắn Đơn cứu hộ'], ['9', 'Gói cứu hộ', 'Số dòng thành công gắn Gói cứu hộ'],
                  ['10', 'Trạng thái', 'Badge: Thành công (xanh), Một phần (vàng), Thất bại (đỏ)'],
                  ['11', 'Ngày tạo', 'Dòng 1: dd/MM/yyyy HH:mm\nDòng 2: Người import'],
              ])],
             'invoice_import_batch']),

        group('Tải file hóa đơn', N),
        row(['8', 'Vùng tải file', 'Upload', 'Y',
             'Cho phép ấn nút "Chọn file" hoặc kéo thả file vào vùng tải\n'
             'Hint: ".xlsx, .xls · tối đa 2000 dòng · đọc sheet "HoaDon" (nếu không có thì sheet đầu tiên)"\n'
             'Kiểm tra file:\n'
             '- Sai định dạng → "Chỉ hỗ trợ file .xlsx hoặc .xls"\n'
             '- Thiếu cột so với mẫu → "File không đúng mẫu — thiếu cột: {danh sách cột}. Vui lòng tải file mẫu mới nhất."\n'
             '- Không có dòng dữ liệu → "File không có dòng dữ liệu nào."\n'
             '- Vượt 2000 dòng → Báo lỗi, không đọc file\n'
             '- File hỏng / khóa mật khẩu → "Không đọc được file. Kiểm tra file có bị khóa mật khẩu hoặc hỏng không."\n'
             'Đọc file:\n'
             '- Nhận diện cột theo tiêu đề (Không phân biệt dấu, hoa thường, bỏ ký tự *), không phụ thuộc thứ tự cột\n'
             '- Bỏ qua dòng trống\n'
             'Đọc thành công → Chuyển sang màn Kiểm tra dữ liệu hóa đơn', '']),
        row(['9', 'Nút Tải file mẫu', 'Button', 'N/A', f'Ấn → Tải file mẫu {TEMPLATE_FILE}', '']),
        row(['10', 'Quy tắc kiểm tra chính', 'Label', 'N/A',
             ['Hiển thị 3 dòng tóm tắt quy tắc. Điều kiện dữ liệu tương ứng:\n'
              ':x = Giá trị cột trên dòng Excel\n'
              '"Cùng đối tượng" = invoice.rescue_order_v2_id = :rescue_order_v2_id (Đơn cứu hộ) hoặc invoice.purchase_id = :purchase_id (Gói cứu hộ)',
              mini(['#', 'Nội dung hiển thị', 'Điều kiện (Data)', 'Kết quả'], [
                  ['1', 'Mỗi đơn/gói chỉ có 1 hóa đơn Gốc đã ký. Nếu hóa đơn tự động đang lỗi/chưa ký, dòng import sẽ ghi đè hóa đơn đó.',
                   'Áp dụng khi :invoice_kind = \'NEW\'\n'
                   '- Tồn tại invoice cùng đối tượng, invoice_kind = \'NEW\' and invoice_status in (\'SIGNED\', \'ADJUSTED\')\n'
                   '- Không thỏa điều kiện trên và tồn tại invoice cùng đối tượng, invoice_status in (\'FAILED\', \'DRAFT\', \'CREATED\')\n'
                   '- Trong file có từ 2 dòng :invoice_kind = \'NEW\' cùng :object_code',
                   '- Lỗi\n- Cảnh báo, action = UPDATE theo invoice_id đó\n- Lỗi ở dòng sau'],
                  ['2', 'Tổng tiền = Tiền trước thuế + Thuế. Lệch với số tiền phải thu chỉ cảnh báo.',
                   '- :amount + :tax ≠ :total_amount\n'
                   '- :invoice_kind = \'NEW\' and Số tiền phải thu > 0 and :total_amount ≠ Số tiền phải thu\n'
                   'Số tiền phải thu:\n- Đơn cứu hộ: rescue_order_payment.total_amount\n- Gói cứu hộ: package_purchase.total_amount',
                   '- Lỗi\n- Cảnh báo'],
                  ['3', 'Điều chỉnh/Thay thế phải ghi Số hóa đơn gốc đã ký của cùng đơn/gói.',
                   'Áp dụng khi :invoice_kind in (\'ADJUST\', \'REPLACE\')\n'
                   '- :original_invoice_code trống\n'
                   '- Không tồn tại invoice cùng đối tượng, invoice_code = :original_invoice_code and invoice_status in (\'SIGNED\', \'ADJUSTED\')',
                   '- Lỗi\n- Lỗi'],
              ])],
             'Xem Logic dữ liệu IM-1']),

        group('Kiểm tra dữ liệu hóa đơn', N),
        row(['11', 'Tổng hợp kết quả', 'Label', 'N/A',
             'Hiển thị: Tên file, "{n} dòng hợp lệ", "{n} dòng cảnh báo", "{n} dòng lỗi", số dòng Ghi đè\n'
             'Checkbox "Chỉ xem dòng lỗi/cảnh báo" → Lọc bảng chỉ còn dòng lỗi hoặc cảnh báo\n'
             'Có dòng lỗi → Hiển thị ghi chú "Dòng lỗi sẽ không được ghi và được lưu lại ở chi tiết lượt import để sửa và import lại. Có thể sửa trực tiếp trên bảng dưới đây."', '']),
        row(['12', 'Bảng dữ liệu', 'Table (Editable)', 'N/A',
             'Cột cố định bên trái khi cuộn ngang:\n'
             '- Dòng: Số dòng trên Excel\n'
             '- Kết quả: Hợp lệ (xanh) / Cảnh báo (vàng) / Lỗi (đỏ). Kèm nhãn "Thêm mới" hoặc "Ghi đè"\n'
             '- Xóa: Icon xóa dòng khỏi lượt import\n'
             'Các cột còn lại: Đúng 17 cột của file mẫu, cột bắt buộc có dấu *\n'
             'Sửa trực tiếp:\n'
             '- Ô Loại đối tượng, Loại hóa đơn, Đối tượng mua: Select\n'
             '- Ô khác: Text input\n'
             '- Sửa xong → Kiểm tra lại toàn bộ bảng (Bao gồm trùng trong file)\n'
             'Ô lỗi: Viền đỏ, message lỗi hiển thị bên dưới ô\n'
             'Ô cảnh báo: Viền vàng, message cảnh báo hiển thị bên dưới ô\n'
             'Quy tắc kiểm tra: Xem Quy tắc kiểm tra import', 'Xem Logic dữ liệu IM-1']),
        row(['13', 'Nút Chọn file khác', 'Button', 'N/A', 'Ấn → Chọn file khác, bỏ dữ liệu đang kiểm tra', '']),
        row(['14', 'Nút Ghi {n} hóa đơn', 'Button', 'N/A',
             '{n} = Số dòng hợp lệ (Bao gồm dòng cảnh báo)\nDisable khi không có dòng hợp lệ\n'
             'Ấn → Ghi các dòng hợp lệ vào invoice, tạo lượt import, lưu toàn bộ dòng (Thành công + Thất bại) → Mở Chi tiết lượt import vừa tạo\n'
             'Dòng lỗi không được ghi',
             'Xem Logic dữ liệu IM-2, IM-3, IM-4']),

        group('Chi tiết lượt import', N),
        row(['15', 'Thông tin lượt import', 'Label', 'N/A', 'Mã import, Tên file, Tổng dòng, Thành công, Lỗi, Trạng thái, Ngày tạo, Người tạo', 'invoice_import_batch']),
        row(['16', 'Tab Thất bại / Thành công', 'Tab', 'N/A',
             'Tab "Thất bại ({n})": Các dòng lỗi, mỗi ô lỗi hiển thị message lỗi\n'
             'Tab "Thành công ({n})": Các dòng đã ghi, có thêm cột ID hóa đơn và nhãn Thêm mới / Ghi đè',
             'invoice_import_line']),
        row(['17', 'Nút Sửa và import lại', 'Button', 'N/A',
             'Chỉ hiển thị ở tab Thất bại khi có dòng lỗi\n'
             'Ấn → Mở màn Kiểm tra dữ liệu với các dòng lỗi của lượt này, kiểm tra lại theo dữ liệu hiện tại\n'
             'Ghi → Tạo lượt import mới', '']),
    ]
    return '<h2>Danh sách màn hình</h2>' + table(SCREEN_HEAD, rows, SCREEN_W, 1425)


# ----------------------------------------------------------------- File mẫu
def template_section():
    rows = []
    for i, (h, req, db, note, *_r) in enumerate(tpl.COLUMNS, start=1):
        rows.append(row([str(i), h, req, db, note]))
    return ('<h2>File mẫu import</h2>'
            + blk([Raw(f'<p>File mẫu: {attach(TEMPLATE_FILE)}</p>'),
                   'Gồm 3 sheet:\n'
                   '- HoaDon: Sheet nhập dữ liệu, mỗi dòng 1 hóa đơn. Có dropdown cho Loại đối tượng, Loại hóa đơn, Đối tượng mua\n'
                   '- ViDu: 3 dòng mẫu (Đơn cứu hộ cá nhân, Gói cứu hộ doanh nghiệp, Điều chỉnh giảm)\n'
                   '- HuongDan: Hướng dẫn nhập và bảng mapping cột ↔ DB\n'
                   'Màu tiêu đề: Xanh lá = Bắt buộc, Cam = Bắt buộc theo điều kiện, Xám = Không bắt buộc'])
            + table(['#', 'Cột Excel', 'Bắt buộc', 'Cột DB (bảng invoice)', 'Quy tắc'], rows,
                    widths=[40, 190, 120, 300, 620], width=1270)
            + '<h3>Cột hệ thống tự sinh</h3>'
            + table(['Cột DB', 'Giá trị'], [
                row(['invoice_status', 'SIGNED']),
                row(['version', '1']),
                row(['sequence', 'Số hóa đơn hiện có của đối tượng + 1 (Ghi đè: giữ nguyên sequence cũ)']),
                row(['source_trans_id', '{Mã đơn / Mã mua gói}C{sequence 2 số}\nVD: RS12608200007C01']),
                row(['invoice_link', 'Để trống → https://www.meinvoice.vn/tra-cuu/?sc={Mã tra cứu}']),
                row(['org_name', 'Cá nhân để trống → Lấy theo Tên người mua']),
                row(['issued_by', 'Để trống → Người import']),
                row(['created_by / created_at', 'Người import / now()']),
                row(['source / import_batch_id', 'IMPORT / Lượt import tương ứng']),
            ], widths=[220, 740], width=960))


# ----------------------------------------------------------------- Quy tắc kiểm tra
def validation_section():
    E, W = 'Lỗi', 'Cảnh báo'
    rules = [
        group('Định dạng', 5),
        ('Cột bắt buộc', 'Bỏ trống cột bắt buộc', E, 'Bắt buộc nhập'),
        ('Loại đối tượng', 'Khác Đơn cứu hộ / Gói cứu hộ', E, 'Chỉ nhận "Đơn cứu hộ" hoặc "Gói cứu hộ"'),
        ('Loại hóa đơn', 'Khác Gốc / Điều chỉnh / Thay thế', E, 'Chỉ nhận Gốc / Điều chỉnh / Thay thế'),
        ('Đối tượng mua', 'Khác Cá nhân / Doanh nghiệp', E, 'Chỉ nhận "Cá nhân" hoặc "Doanh nghiệp"'),
        ('Số hóa đơn', 'Không phải chữ số hoặc quá 8 số\nHợp lệ → Tự thêm số 0 đằng trước cho đủ 8 số', E, 'Chỉ gồm chữ số, tối đa 8 số'),
        ('Ngày hóa đơn', 'Không đúng dd/MM/yyyy', E, 'Sai định dạng dd/MM/yyyy'),
        ('Tên đơn vị', 'Đối tượng mua = Doanh nghiệp và bỏ trống', E, 'Bắt buộc với Doanh nghiệp'),
        ('Tiền trước thuế, Thuế, Tổng tiền', 'Không phải số', E, 'Phải là số'),
        ('Tiền trước thuế, Thuế, Tổng tiền', 'Số âm và Loại hóa đơn khác Điều chỉnh', E, 'Không được âm (chỉ HĐ Điều chỉnh)'),
        ('Tổng tiền thanh toán', 'Tiền trước thuế + Thuế ≠ Tổng tiền', E, 'Phải bằng tiền trước thuế + thuế ({tổng})'),
        group('Đối chiếu hệ thống', 5),
        ('Mã đơn / Mã mua gói', 'Không tồn tại', E, 'Không tìm thấy mã trên hệ thống'),
        ('Mã đơn / Mã mua gói', 'Mã thuộc loại đối tượng khác với cột Loại đối tượng', E, 'Mã này là {Đơn cứu hộ/Gói cứu hộ}, không khớp Loại đối tượng'),
        ('Mã mua gói', 'package_purchase.status không thuộc (\'1\' ACTIVE, \'3\' EXPIRING_SOON, \'4\' EXPIRED, \'6\' PENDING_PAYMENT_TIC)', E, 'Gói {trạng thái}, chỉ nhận gói đã thanh toán'),
        ('Loại hóa đơn', 'Gốc, đối tượng đã có hóa đơn Gốc SIGNED / ADJUSTED', E, 'Đối tượng đã có hóa đơn gốc đã ký — dùng Điều chỉnh/Thay thế'),
        ('Mã đơn / Mã mua gói', 'Gốc, đối tượng có hóa đơn FAILED / DRAFT / CREATED\n→ Ghi đè hóa đơn đó (UPDATE), không thêm mới', W, 'Sẽ ghi đè hóa đơn #{invoice_id} đang {trạng thái}'),
        ('Số hóa đơn gốc', 'Điều chỉnh / Thay thế và bỏ trống', E, 'Bắt buộc với Điều chỉnh/Thay thế'),
        ('Số hóa đơn gốc', 'Không phải hóa đơn SIGNED / ADJUSTED của cùng đối tượng', E, 'Không phải hóa đơn đã ký của đơn/gói này'),
        ('Số hóa đơn gốc', 'Loại hóa đơn = Gốc nhưng có nhập\n→ Bỏ qua giá trị', W, 'Hóa đơn Gốc không cần số HĐ gốc — sẽ bỏ qua'),
        ('Tổng tiền thanh toán', 'Gốc, khác số tiền phải thu của đơn / gói', W, 'Lệch số tiền phải thu trên hệ thống ({số tiền})'),
        ('Tên người mua', 'Khác tên khách hàng trên đơn / gói (Không phân biệt dấu, hoa thường)', W, 'Khác tên khách trên hệ thống ({tên})'),
        group('Trùng trong file', 5),
        ('Số hóa đơn', 'Ký hiệu + Số hóa đơn trùng dòng phía trên', E, 'Trùng ký hiệu + số với dòng {n}'),
        ('Mã đơn / Mã mua gói', 'Có 2 dòng hóa đơn Gốc cho cùng 1 mã', E, 'Đã có hóa đơn Gốc cho mã này ở dòng {n}'),
    ]
    body, n = [], 0
    for r in rules:
        if isinstance(r, str):
            body.append(r)
            continue
        n += 1
        body.append(row([str(n), r[0], r[1], r[2], r[3]]))
    return ('<h2>Quy tắc kiểm tra import</h2>'
            + blk('Lỗi → Dòng không được ghi\nCảnh báo → Dòng vẫn được ghi, chỉ hiển thị để người dùng kiểm tra lại\n'
                  'Chuẩn hóa trước khi kiểm tra:\n'
                  '- Loại đối tượng, Loại hóa đơn, Đối tượng mua: Nhận cả nhãn tiếng Việt (Không phân biệt dấu, hoa thường) và mã (RESCUE_ORDER, NEW, INDIVIDUAL, ...)\n'
                  '- Mã đơn, Ký hiệu: Viết hoa, bỏ khoảng trắng\n'
                  '- Ngày dạng Date của Excel → dd/MM/yyyy\n'
                  '- Số tiền: Bỏ dấu phân tách hàng nghìn')
            + table(['#', 'Cột', 'Điều kiện', 'Mức', 'Message'], body, widths=[40, 200, 480, 90, 420], width=1230))


# ----------------------------------------------------------------- Logic dữ liệu
SQL_DDL = """
-- Cột bổ sung trên invoice
alter table invoice add column if not exists source varchar(20) default 'AUTO'; -- AUTO / IMPORT / BULK
alter table invoice add column if not exists import_batch_id bigint;       -- Lượt import tạo / ghi đè hóa đơn

-- Lượt import
create table invoice_import_batch (
    id            bigserial primary key,
    import_code   varchar(30) not null unique,  -- IHD{yyMMdd}-{nnn}
    file_name     varchar(255) not null,
    total_rows    int not null,
    success_rows  int not null,
    error_rows    int not null,
    rescue_order_rows int not null default 0,
    package_rows  int not null default 0,
    status        varchar(20) not null,         -- SUCCESS / PARTIAL / FAILED
    created_at    timestamp not null default now(),
    created_by    varchar(100) not null
);

-- Từng dòng của lượt import (lưu cả dòng lỗi để sửa và import lại)
create table invoice_import_line (
    id            bigserial primary key,
    batch_id      bigint not null references invoice_import_batch(id),
    excel_row     int not null,
    result        varchar(10) not null,         -- SUCCESS / FAILED
    action        varchar(10),                  -- INSERT / UPDATE
    invoice_id    bigint,
    raw_values    jsonb not null,               -- Giá trị 17 cột như trên file
    errors        jsonb                         -- {cột: message}
);
"""

SQL_TARGET = """
-- Đơn cứu hộ
select ro2.rescue_order_v2_id, ro2.rescue_order_code as code, ro2.status, ro2.rescuer_name as customer_name,
       rop.total_amount                                -- Số tiền phải thu
from rescue_order_v2 ro2
left join rescue_order_payment rop on rop.rescue_order_v2_id = ro2.rescue_order_v2_id
where ro2.rescue_order_code = any(:codes);

-- Gói cứu hộ
-- Đã thanh toán: status in ('1' ACTIVE, '3' EXPIRING_SOON, '4' EXPIRED, '6' PENDING_PAYMENT_TIC)
-- Chưa thanh toán: '2' PENDING_PAYMENT, '5' PAYMENT_FAILED; Hủy: '0'
-- Tên khách: Lấy theo customer người mua gói
select pp.purchase_id, pp.purchase_code as code, pp.status,
       pp.total_amount                                 -- Số tiền phải thu
from package_purchase pp
where pp.purchase_code = any(:codes);

-- Hóa đơn hiện có của các đối tượng trong file
select i.invoice_id, i.rescue_order_v2_id, i.purchase_id, i.invoice_kind,
       i.invoice_status, i.serial, i.invoice_code, i.sequence
from invoice i
where i.rescue_order_v2_id = any(:rescue_ids) or i.purchase_id = any(:package_ids);

"""

SQL_INSERT = """
insert into invoice (
    invoice_code, invoice_link, invoice_status, customer_name, org_name,
    amount, tax, total_amount, created_at, created_by,
    rescue_order_v2_id, purchase_id, version, invoice_kind,
    source_trans_id, sequence, serial, secure_id, payment_method,
    invoice_object_type, issued_by, source, import_batch_id
) values (
    :invoice_code, coalesce(:invoice_link, 'https://www.meinvoice.vn/tra-cuu/?sc=' || :secure_id), 'SIGNED',
    :customer_name, coalesce(:org_name, :customer_name),
    :amount, :tax, :total_amount, :invoice_date, :username,      -- created_at = Ngày hóa đơn
    :rescue_order_v2_id, :purchase_id, 1, :invoice_kind,
    :object_code || 'C' || lpad(:sequence::text, 2, '0'), :sequence, :serial, :secure_id, :payment_method,
    :invoice_object_type, coalesce(:issued_by, :username), 'IMPORT', :batch_id
);
-- :sequence = (select count(*) from invoice where <cùng đối tượng>) + 1
"""

SQL_UPDATE = """
-- Ghi đè hóa đơn tự động đang lỗi / chưa ký (giữ nguyên invoice_id, sequence, source_trans_id)
update invoice set
    invoice_code = :invoice_code,
    invoice_link = coalesce(:invoice_link, 'https://www.meinvoice.vn/tra-cuu/?sc=' || :secure_id),
    invoice_status = 'SIGNED',
    customer_name = :customer_name,
    org_name = coalesce(:org_name, :customer_name),
    amount = :amount, tax = :tax, total_amount = :total_amount,
    invoice_kind = :invoice_kind, serial = :serial, secure_id = :secure_id,
    payment_method = :payment_method, invoice_object_type = :invoice_object_type,
    issued_by = coalesce(:issued_by, :username), created_at = :invoice_date,
    source = 'IMPORT', import_batch_id = :batch_id,
    updated_at = now(), updated_by = :username
where invoice_id = :invoice_id
  and invoice_status in ('FAILED', 'DRAFT', 'CREATED');
"""


def data_logic():
    return '<h2>Logic dữ liệu import</h2>' + table(['#', 'Hạng mục', 'Bảng / Nguồn', 'Logic'], [
        group('Cấu trúc dữ liệu', 4),
        row(['IM-0', 'Bổ sung DB', 'invoice, invoice_import_batch, invoice_import_line',
             ['Ngày hóa đơn lưu vào invoice.created_at (Không bổ sung cột mới)\n'
              'Bổ sung source và import_batch_id để phân biệt hóa đơn tự động / import và truy vết lượt import\n'
              'Bổ sung 2 bảng lưu lượt import và từng dòng import',
              code('sql', SQL_DDL)]]),
        group('Đọc dữ liệu', 4),
        row(['IM-1', 'Kiểm tra dữ liệu', 'rescue_order_v2, package_purchase, invoice',
             ['BE kiểm tra lại toàn bộ khi ấn Ghi (Không tin kết quả kiểm tra ở FE)\n'
              'Lấy 1 lần cho toàn file theo danh sách mã, không query từng dòng',
              code('sql', SQL_TARGET)]]),
        group('Ghi dữ liệu', 4),
        row(['IM-2', 'Thêm mới hóa đơn', 'invoice',
             ['Áp dụng cho dòng hợp lệ có action = INSERT\n'
              'Đơn cứu hộ → rescue_order_v2_id, purchase_id = null\n'
              'Gói cứu hộ → purchase_id, rescue_order_v2_id = null',
              code('sql', SQL_INSERT)]]),
        row(['IM-3', 'Ghi đè hóa đơn lỗi', 'invoice',
             ['Áp dụng cho dòng Gốc mà đối tượng đang có hóa đơn FAILED / DRAFT / CREATED',
              code('sql', SQL_UPDATE)]]),
        row(['IM-4', 'Lưu lượt import', 'invoice_import_batch, invoice_import_line',
             'Toàn bộ thao tác ghi trong 1 transaction\n'
             'import_code = IHD{yyMMdd}-{số thứ tự lượt trong ngày, 3 số}\n'
             'status:\n- SUCCESS: error_rows = 0\n- PARTIAL: success_rows > 0 và error_rows > 0\n- FAILED: success_rows = 0\n'
             'Lưu mọi dòng vào invoice_import_line:\n- Dòng thành công: result = SUCCESS, action, invoice_id\n- Dòng lỗi: result = FAILED, errors\n'
             'Một dòng ghi lỗi ở BE (VD: Trùng số do người khác vừa ghi) → Chuyển dòng đó sang FAILED, không rollback cả lượt']),
    ], widths=[50, 180, 260, 900], width=1390)


# ----------------------------------------------------------------- Tab Hóa đơn
def invoice_tab():
    flow_t = '<h1>3. Tab Hóa đơn — Danh sách hóa đơn</h1><h2>Luồng màn hình</h2>' + table(
        ['#', 'Màn hình', 'Điều kiện vào', 'Hành động chính'], [
            row(['1', 'Danh sách hóa đơn', 'Menu Import & xuất hóa đơn → Tab "Hóa đơn"', 'Tra cứu hóa đơn theo đối tượng và nguồn, mở link tra cứu, xuất Excel']),
        ], widths=[40, 300, 330, 330], width=1000)
    rows = [
        group(TOOLBAR_GROUP, N),
        row(['1', 'Tìm kiếm nhanh', 'Select + Text', 'N',
             'Chọn trường: Mã đơn / gói (Mặc định) / Số hóa đơn\nPlaceholder: "Tìm kiếm theo {trường}"\nĐổi trường → Xóa giá trị đang nhập\n'
             'Cách tìm kiếm: Tìm kiếm tương tự, áp dụng khi ấn Tìm kiếm hoặc Enter',
             'ro2.rescue_order_code / pp.purchase_code\ninvoice.invoice_code']),
        row(['2', 'Loại đối tượng', 'Select', 'N',
             'Giá trị:\n- Tất cả đối tượng (Mặc định)\n- Đơn cứu hộ\n- Gói cứu hộ\nChọn → Lọc ngay',
             'Đơn cứu hộ: invoice.rescue_order_v2_id is not null\nGói cứu hộ: invoice.purchase_id is not null']),
        row(['3', 'Nguồn', 'Select', 'N',
             'Giá trị:\n- Tất cả nguồn (Mặc định)\n- Tự động\n- Import\n- Xuất hàng loạt\nChọn → Lọc ngay',
             'invoice.source (AUTO / IMPORT / BULK)']),
        row(['4', 'Nút Tìm kiếm', 'Button', 'N/A', 'Áp dụng giá trị tìm kiếm nhanh', '']),
        row(['5', 'Nút Xóa lọc', 'Button', 'N/A', 'Đưa ô tìm kiếm và bộ lọc về mặc định\nDisable khi chưa có điều kiện nào', '']),
        row(['6', 'Nút Xuất Excel', 'Button', 'N/A',
             'Ấn → Xuất danh sách hóa đơn đang lọc ra file Excel\nCột xuất: Giống thứ tự cột file mẫu import (Loại đối tượng, Mã đơn / Mã mua gói, Loại hóa đơn, Ký hiệu, Số hóa đơn, Ngày hóa đơn, Mã tra cứu, Link tra cứu, Đối tượng mua, Tên người mua, Tên đơn vị, Tiền trước thuế, Tiền thuế GTGT, Tổng tiền thanh toán, ...) và cột Nguồn',
             'Cùng điều kiện lọc với danh sách']),
        group('Danh sách hóa đơn', N),
        row(['7', 'Danh sách hóa đơn', 'Table', 'N/A',
             ['Tiêu đề: "Danh sách hóa đơn ({tổng số})"\nChỉ hiển thị hóa đơn có số (invoice_code not null)\nSắp xếp: Ngày tạo giảm dần\nDanh sách cột:',
              mini(['#', 'Cột', 'Mô tả', 'Data'], [
                  ['1', 'STT', '', ''],
                  ['2', 'Đối tượng', 'Dòng 1: Mã đơn / Mã mua gói\nDòng 2: Đơn cứu hộ / Gói cứu hộ', 'ro2.rescue_order_code / pp.purchase_code'],
                  ['3', 'Hóa đơn', 'Dòng 1: Ký hiệu - Số hóa đơn, icon link tra cứu\nDòng 2: Loại hóa đơn · Mã tra cứu\nẤn icon link → Mở invoice_link ở tab mới',
                   'serial, invoice_code, invoice_link, invoice_kind, secure_id'],
                  ['4', 'Ngày HĐ', 'dd/MM/yyyy', 'created_at'],
                  ['5', 'Người mua', 'Dòng 1: Tên người mua\nDòng 2: Tên đơn vị (Chỉ với Doanh nghiệp)', 'customer_name, org_name'],
                  ['6', 'Trước thuế', 'Phân tách hàng nghìn', 'amount'], ['7', 'Thuế', 'Phân tách hàng nghìn', 'tax'],
                  ['8', 'Tổng tiền', 'Phân tách hàng nghìn', 'total_amount'],
                  ['9', 'Mã giao dịch nguồn', '', 'source_trans_id'],
                  ['10', 'Nguồn', 'Badge:\n- Tự động (xám)\n- Import · {Mã import} (xanh dương)\n- Xuất hàng loạt · {Mã lượt} (tím)', 'source, import_batch_id, bulk_batch_id'],
                  ['11', 'Tạo bởi', 'Người tạo', 'created_by'],
              ])],
             'invoice']),
    ]
    return flow_t + '<h2>Danh sách màn hình</h2>' + table(SCREEN_HEAD, rows, SCREEN_W, 1425)


def open_points():
    return '<h1>Vấn đề cần chốt</h1>' + table(['#', 'Vấn đề', 'Đề xuất', 'Trả lời'], [
        row(['1', 'Bảng invoice chưa có cột Ngày hóa đơn. Script thủ công hiện dùng created_at = now()', 'Bổ sung cột issued_at (date)', 'Dùng created_at cũng được']),
        row(['2', 'Chưa phân biệt được hóa đơn tự động và hóa đơn import', 'Bổ sung cột source (AUTO / IMPORT) và import_batch_id', 'OK bổ sung']),
        row(['3', 'Ghi đè hóa đơn tự động đang FAILED / DRAFT / CREATED', 'Ghi đè giống script thủ công hiện tại. Cần dev xác nhận không ảnh hưởng job xuất hóa đơn tự động (Job không retry lại hóa đơn đã SIGNED)', 'OK không ảnh hưởng']),
        row(['4', 'Phân quyền', 'Chỉ RSA_ADMIN và RSA_KT', 'Bổ sung RSA_DOISOAT']),
        row(['5', 'Trạng thái "đã thanh toán" của package_purchase', 'Đề xuất coi status in (1, 3, 4) là đã thanh toán. Cần dev xác nhận\nMã mua gói = package_purchase.purchase_code, có nhiều tiền tố (RS3…, RSA…, RS4V…, RS2…) → Không kiểm tra theo tiền tố', '1,3,4,6 nhé']),
        *bulk.bulk_open_points(),
    ], widths=[40, 420, 520, 260], width=1240)


def page():
    rev = revision([
        ('2026-12-04', 'v.1', 'Khởi tạo tài liệu', False),
    ])
    return (rev + reference() + overview() + permission() + data_dictionary() + flow() + screen_list()
            + template_section() + validation_section() + data_logic()
            + bulk.bulk_page() + invoice_tab() + open_points())


if __name__ == '__main__':
    path = os.path.join(HERE, 'import-hoa-don.storage.xhtml')
    with open(path, 'w', encoding='utf-8') as f:
        f.write(page())
    print(path, os.path.getsize(path))
