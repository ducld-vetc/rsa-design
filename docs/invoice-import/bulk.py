"""Phần "Xuất hóa đơn hàng loạt" của trang c. Import hóa đơn (v.2).
Được build.py import và nối vào cuối trang.
"""
import importlib.util
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, '..', 'payment-request'))
from build import Raw, blk, code, group, mini, row, table  # noqa: E402

TOOLBAR_GROUP = 'Thanh công cụ'

_spec = importlib.util.spec_from_file_location(
    'bulk_tpl', os.path.join(HERE, '..', 'templates', 'generate-invoice-bulk-issue-files.py'))
# Script sinh file chạy ngay khi import → chỉ đọc COLUMNS bằng cách parse, không exec cả file
_src = open(_spec.origin, encoding='utf-8').read()
_cols_src = _src[_src.index('COLUMNS = ['):_src.index(']\n\nGREEN')] + ']'
_ns = {}
exec(_cols_src, _ns)
BULK_COLUMNS = _ns['COLUMNS']

BULK_TEMPLATE_FILE = 'mau_xuat_hoa_don_hang_loat.xlsx'
BULK_DEMO_FILE = 'demo_xuat_hoa_don_hang_loat.xlsx'
SCREEN_HEAD = ['#', 'Field name', 'Component', 'Mandatory', 'Description', 'Data']
SCREEN_W = [45, 160, 120, 100, 760, 240]
N = 6


def attach(name):
    return f'<ac:link><ri:attachment ri:filename="{name}" /><ac:plain-text-link-body><![CDATA[{name}]]></ac:plain-text-link-body></ac:link>'


# ----------------------------------------------------------------- Tổng quan + luồng
def bulk_overview():
    return ('<h1>2. Tab Xuất hàng loạt — Xuất hóa đơn hàng loạt</h1><h2>Tổng quan</h2>' + table(['Hạng mục', 'Mô tả'], [
        row(['Tính năng', 'Xuất hóa đơn hàng loạt từ danh sách Đơn cứu hộ / Gói cứu hộ']),
        row(['Mô tả',
             'Kế toán import danh sách đơn/gói cần xuất hóa đơn Gốc, hệ thống kiểm tra rồi cho phép xuất từng dòng hoặc xuất tất cả.\n'
             'Khác với Import hóa đơn đã xuất: Ở đây hệ thống gửi sang phần mềm hóa đơn điện tử để ký và phát hành, không nhập số hóa đơn có sẵn.']),
        row(['Các bước',
             '1. Import dữ liệu: Tải file danh sách đơn/gói → Đẩy vào hệ thống, tạo lượt xuất\n'
             '2. Xem dữ liệu: Xem lại toàn bộ dữ liệu đã đẩy vào\n'
             '3. Kiểm tra: Kiểm tra từng dòng. Có lỗi → Sửa trên màn hình, ấn "Lấy thông tin" để điền từ đơn/gói, hoặc tải file lỗi về sửa rồi tải lại\n'
             '4. Xuất hóa đơn: Hết lỗi mới sang được bước này. Chọn từng dòng để xuất hoặc xuất tất cả']),
        row(['Thời hạn xuất',
             'Tính từ lúc kiểm tra xong (Ấn Tiếp tục ở bước 3) → 24 giờ\n'
             'Dòng Chờ xuất / Thất bại khi hết hạn → Tự chuyển Hết hạn (EXPIRED), không xuất được nữa, phải import lại ở lượt mới\n'
             'Trong thời hạn, đơn/gói của lượt được giữ chỗ: Lượt khác không kiểm tra qua được đơn/gói đó']),
        row(['Kiểm tra khi xuất',
             'Khi ấn Xuất, hệ thống kiểm tra lại với bảng invoice theo đúng logic như Import hóa đơn (Gốc)\n'
             'Dòng không đạt hoặc phần mềm hóa đơn trả lỗi → Chuyển Thất bại kèm lý do\n'
             'Dòng Thất bại được thử lại (Xuất lại) trong thời hạn của lượt']),
        row(['Số tiền', 'Không nhập trên file\nHệ thống lấy Số tiền phải thu của đơn/gói khi kiểm tra (XH-2), tự tính tiền trước thuế và thuế GTGT']),
        row(['Xem trước, chỉnh sửa',
             'Bước 4: Từng dòng có nút Xem trước, giống Xuất hóa đơn trên chi tiết Đơn cứu hộ (Quản lý đơn cứu hộ)\n'
             'Kế toán sửa thông tin người mua, dòng hàng, số tiền → Preview file hóa đơn → Xuất hóa đơn']),
        row(['Loại hóa đơn', 'Chỉ hóa đơn Gốc (NEW). Điều chỉnh / Thay thế vẫn làm từ chi tiết đơn/gói']),
    ], widths=[200, 760], width=960))


def bulk_flow():
    return '<h2>Luồng màn hình</h2>' + table(['#', 'Màn hình', 'Điều kiện vào', 'Hành động chính'], [
        row(['1', 'Danh sách lượt xuất', 'Menu Import & xuất hóa đơn → Tab "Xuất hàng loạt"', 'Tra cứu lượt xuất, mở lượt, bắt đầu lượt mới']),
        row(['2', 'Bước 1 · Import dữ liệu', 'Ấn nút "Xuất hóa đơn hàng loạt" trên màn 1', 'Chọn / kéo thả file danh sách đơn/gói']),
        row(['3', 'Bước 2 · Xem dữ liệu', 'Đọc file thành công ở màn 2\nHoặc mở lượt đang ở bước 2', 'Xem dữ liệu đã đẩy vào, chọn file khác, sang bước Kiểm tra']),
        row(['4', 'Bước 3 · Kiểm tra', 'Ấn "Kiểm tra dữ liệu" ở màn 3\nHoặc mở lượt đang ở bước 3', 'Sửa dữ liệu, Lấy thông tin, tải file lỗi, tải lại file, sang bước Xuất']),
        row(['5', 'Bước 4 · Xuất hóa đơn', 'Ấn "Tiếp tục" ở màn 4 khi không còn dòng lỗi\nHoặc mở lượt đã kiểm tra xong', 'Chọn dòng để xuất / Xuất tất cả, xem trước và chỉnh sửa từng dòng, xem kết quả xuất']),
        row(['6', 'Popup Xem trước hóa đơn', 'Ấn icon Xem trước của 1 dòng ở màn 5', 'Sửa thông tin hóa đơn, Preview file, xuất dòng đó']),
    ], widths=[40, 300, 330, 330], width=1000)


# ----------------------------------------------------------------- Danh sách màn hình
def bulk_screen_list():
    rows = [
        group(TOOLBAR_GROUP, N),
        row(['1', 'Tìm kiếm nhanh', 'Select + Text', 'N', 'Chọn trường: Mã lượt (Mặc định) / Tên file\nPlaceholder: "Tìm kiếm theo {trường}"\nĐổi trường → Xóa giá trị đang nhập\nCách tìm kiếm: Tìm kiếm tương tự, áp dụng khi ấn Tìm kiếm hoặc Enter', 'invoice_bulk_batch.batch_code / file_name']),
        row(['2', 'Trạng thái', 'Select', 'N',
             'Giá trị:\n- Tất cả trạng thái (Mặc định)\n- Đang kiểm tra: Lượt ở bước 2 hoặc 3\n- Chờ xuất: Đã kiểm tra xong, còn dòng chờ xuất, chưa hết hạn\n'
             '- Hoàn tất: Không còn dòng chờ xuất\n- Hết hạn: Quá 24 giờ, còn dòng chưa xuất\nChọn → Lọc ngay',
             'invoice_bulk_batch.status (CHECKING / READY / DONE / EXPIRED)']),
        row(['3', 'Nút Tìm kiếm', 'Button', 'N/A', 'Áp dụng giá trị tìm kiếm nhanh', '']),
        row(['4', 'Nút Xóa lọc', 'Button', 'N/A', 'Đưa ô tìm kiếm và bộ lọc về mặc định\nDisable khi chưa có điều kiện nào', '']),
        row(['5', 'Nút Xuất hóa đơn hàng loạt', 'Button', 'N/A', 'Ấn → Mở Bước 1 · Import dữ liệu', '']),
        row(['6', 'Nút Tải file mẫu', 'Button', 'N/A', f'Ấn → Tải file mẫu {BULK_TEMPLATE_FILE}', '']),
        group('Danh sách lượt xuất', N),
        row(['7', 'Danh sách lượt xuất', 'Table', 'N/A',
             ['Sắp xếp: Ngày tạo giảm dần\nThao tác: Ấn icon Xem hoặc Mã lượt → Mở lượt ở đúng bước hiện tại\nDanh sách cột:',
              mini(['#', 'Cột', 'Mô tả'], [
                  ['1', 'STT', ''], ['2', 'Thao tác', 'Icon Xem'],
                  ['3', 'Mã lượt', 'Định dạng XHD{yyMMdd}-{số thứ tự 3 số}\nVD: XHD261204-001\nLượt đang kiểm tra: Dòng 2 hiển thị "Bước {n}: {tên bước}"'],
                  ['4', 'Tên file', 'Tên file Excel đã tải lên (Lần tải gần nhất)'],
                  ['5', 'Tổng dòng', 'Số dòng của lượt'],
                  ['6', 'Đã xuất', 'Số dòng ISSUED'], ['7', 'Chờ xuất', 'Số dòng READY + ISSUING'],
                  ['8', 'Thất bại', 'Số dòng FAILED'], ['9', 'Hết hạn', 'Số dòng EXPIRED'],
                  ['10', 'Trạng thái', 'Badge: Đang kiểm tra (xám), Chờ xuất (xanh dương), Hoàn tất (xanh lá), Hết hạn (đỏ)'],
                  ['11', 'Hạn xuất', 'Dòng 1: dd/MM/yyyy HH:mm\nDòng 2 (Chỉ khi Chờ xuất): "Còn hh:mm:ss", đếm ngược\nChưa kiểm tra xong: "Chưa kiểm tra xong"'],
                  ['12', 'Ngày tạo', 'Dòng 1: dd/MM/yyyy HH:mm\nDòng 2: Người tạo'],
              ])],
             'invoice_bulk_batch, invoice_bulk_line']),

        group('Chung cho các bước', N),
        row(['8', 'Thanh bước', 'Stepper', 'N/A',
             '4 bước: Import dữ liệu → Xem dữ liệu → Kiểm tra → Xuất hóa đơn\nBước hiện tại: Nền xanh lá. Bước đã qua: Icon tích. Bước sau: Xám\n'
             'Tiêu đề: "Xuất hóa đơn hàng loạt · {Mã lượt}", dòng phụ: Tên file · Số dòng · Ngày tạo, người tạo', '']),
        row(['9', 'Nút Quay lại danh sách', 'Link', 'N/A', 'Ấn → Về danh sách lượt xuất. Dữ liệu lượt được giữ nguyên, mở lại sẽ vào đúng bước đang làm', '']),

        group('Bước 1 · Import dữ liệu', N),
        row(['10', 'Vùng tải file', 'Upload', 'Y',
             'Cho phép ấn nút "Chọn file" hoặc kéo thả file vào vùng tải\n'
             'Hint: ".xlsx, .xls · tối đa 1000 dòng · đọc sheet "XuatHoaDon" (nếu không có thì sheet đầu tiên)"\n'
             'Kiểm tra file: Giống Import hóa đơn (Sai định dạng, thiếu cột, không có dòng, vượt 1000 dòng, file hỏng)\n'
             'Đọc thành công → Tạo lượt xuất (status CHECKING), lưu toàn bộ dòng (status PENDING) → Sang Bước 2',
             'Xem Logic dữ liệu XH-1']),
        row(['11', 'Nút Tải file mẫu, File demo', 'Button', 'N/A', f'Tải {BULK_TEMPLATE_FILE} / {BULK_DEMO_FILE}', '']),
        row(['12', 'Lưu ý', 'Label', 'N/A',
             '- Mỗi dòng là 1 đơn/gói cần xuất hóa đơn Gốc. Có thể chỉ nhập Loại đối tượng + Mã, rồi ấn "Lấy thông tin" ở bước Kiểm tra.\n'
             '- Không nhập số tiền. Hệ thống lấy theo số tiền phải thu của đơn/gói, tự tính tiền trước thuế và thuế GTGT.\n'
             '- Cần chỉnh thông tin / số tiền trên hóa đơn → Ấn Xem trước ở bước Xuất hóa đơn, sửa rồi xuất.\n'
             '- Kiểm tra xong (sang bước Xuất) thì có 24 giờ để xuất. Dòng chưa xuất sẽ tự chuyển Hết hạn.', '']),

        group('Bước 2 · Xem dữ liệu', N),
        row(['13', 'Bảng dữ liệu', 'Table', 'N/A',
             'Chỉ xem, không sửa\nCột: Dòng (Số dòng trên Excel, cố định khi cuộn ngang) + 10 cột của file mẫu\nÔ trống hiển thị "—"',
             'invoice_bulk_line.raw_values']),
        row(['14', 'Nút Chọn file khác', 'Button', 'N/A', 'Ấn → Chọn file mới, thay toàn bộ dòng của lượt (Giữ Mã lượt)', '']),
        row(['15', 'Nút Kiểm tra dữ liệu', 'Button', 'N/A', 'Ấn → Sang Bước 3, chạy kiểm tra toàn bộ dòng', '']),

        group('Bước 3 · Kiểm tra', N),
        row(['16', 'Tổng hợp kết quả', 'Label', 'N/A',
             '"{n} dòng hợp lệ", "{n} dòng lỗi", "{n} dòng cảnh báo", "{n} dòng chưa kiểm tra"\n'
             'Ấn "{n} dòng lỗi" / "{n} dòng chưa kiểm tra" → Tích chọn sẵn các dòng đó\n'
             'Checkbox "Chỉ xem dòng lỗi/cảnh báo/chưa kiểm tra"\n'
             'Ghi chú:\n- Còn lỗi hoặc chưa kiểm tra: "Còn dòng lỗi hoặc chưa kiểm tra thì chưa sang được bước Xuất. …"\n'
             '- Hết lỗi: "Dữ liệu hợp lệ. Ấn Tiếp tục để sang bước Xuất — từ lúc này có 24 giờ để xuất."', '']),
        row(['17', 'Bảng kiểm tra', 'Table (Editable)', 'N/A',
             'Cột cố định bên trái:\n'
             '- Checkbox: Chọn dòng để thao tác hàng loạt. Checkbox tiêu đề = Chọn tất cả dòng đang hiển thị. Dòng được chọn tô nền xanh nhạt\n'
             '- Dòng\n- Kết quả: Hợp lệ (xanh) / Cảnh báo (vàng) / Lỗi (đỏ) / Chưa kiểm tra (xám). Hợp lệ, Cảnh báo kèm nhãn "Thêm mới" hoặc "Ghi đè"\n'
             '- Thao tác: 3 icon, có tooltip:\n'
             '  + Lấy thông tin (icon đũa phép, xanh dương)\n'
             '  + Kiểm tra dữ liệu dòng (icon khiên, xanh lá; vàng khi dòng đã sửa chưa kiểm tra lại)\n'
             '  + Xóa dòng (icon thùng rác, đỏ)\n'
             'Các cột còn lại: 10 cột file mẫu (Sửa trực tiếp, Select cho Loại đối tượng và Đối tượng mua) + Tổng tiền (Hệ thống), Trước thuế (tự tính), Thuế GTGT (tự tính)\n'
             'Tổng tiền (Hệ thống): Số tiền phải thu của đơn/gói, chỉ xem. Hiển thị khi dòng đã kiểm tra và tìm được mã, còn lại "—"\n'
             'Kết quả kiểm tra lưu theo từng dòng:\n'
             '- Vào bước 3 (Ấn Kiểm tra dữ liệu ở bước 2) → Kiểm tra toàn bộ\n'
             '- Sửa 1 ô → Dòng chuyển "Chưa kiểm tra", ẩn lỗi cũ, phải ấn Kiểm tra lại\n'
             'Ô lỗi viền đỏ, ô cảnh báo viền vàng, message hiển thị dưới ô',
             'Xem Quy tắc kiểm tra xuất hàng loạt']),
        row(['18', 'Icon Lấy thông tin (Từng dòng)', 'Icon button', 'N/A',
             'Tìm đơn/gói theo cột Mã đơn / Mã mua gói, ghi đè toàn bộ cột của dòng bằng thông tin xuất hóa đơn trên đơn/gói, sau đó tự kiểm tra lại dòng.\n'
             'Cách lấy thông tin:\n'
             '- Đơn cứu hộ → Gọi API suggest thông tin hóa đơn api/v2/rescue-orders/{id} (Lâm làm - Hỏi thêm)\n'
             '- Gói cứu hộ → Lấy từ bảng invoice của gói (Dữ liệu API xuất hóa đơn gói hiện tại đã ghi)\n'
             'Chi tiết từng cột: Xem Logic dữ liệu XH-2\n'
             'Kết quả hiển thị dưới icon:\n- Thành công: "Đã lấy thông tin từ đơn cứu hộ / gói cứu hộ"\n- Mã trống: "Nhập Mã đơn / Mã mua gói trước"\n- Không tìm thấy: "Không tìm thấy mã trên hệ thống"\n- Gói chưa có hóa đơn: "Gói chưa có thông tin xuất hóa đơn, vui lòng nhập tay"',
             'Xem Logic dữ liệu XH-2']),
        row(['19', 'Icon Kiểm tra dữ liệu (Từng dòng)', 'Icon button', 'N/A',
             'Kiểm tra dòng theo Quy tắc kiểm tra (Bao gồm trùng mã với các dòng khác trong lượt)\n→ Cập nhật cột Kết quả và lỗi từng ô của dòng đó', '']),
        row(['20', 'Thanh thao tác hàng loạt', 'Toolbar', 'N/A',
             'Nằm trên bảng. Chưa chọn: "Tích chọn dòng để thao tác hàng loạt", các nút disable. Đã chọn: "Đã chọn {n} dòng", nền xanh nhạt\n'
             'Nút:\n- Lấy thông tin: Lấy thông tin + kiểm tra các dòng đã chọn. Thông báo "Đã lấy thông tin và kiểm tra {thành công}/{tổng} dòng."\n'
             '- Kiểm tra: Kiểm tra các dòng đã chọn. Thông báo "Đã kiểm tra {n} dòng: {a} hợp lệ, {b} lỗi."\n'
             '- Xóa: Xóa các dòng đã chọn khỏi lượt\n- Bỏ chọn\n'
             '- Kiểm tra tất cả (bên phải): Kiểm tra toàn bộ dòng, không phụ thuộc dòng đang chọn', '']),
        row(['21', 'Nút Tải file lỗi', 'Button', 'N/A',
             'Tải file {tên file}_loi.xlsx, sheet XuatHoaDon\nGồm toàn bộ dòng của lượt theo đúng cột file mẫu + 2 cột cuối:\n- Kết quả kiểm tra: Lỗi / Cảnh báo / Hợp lệ\n- Chi tiết lỗi: "{Cột}: {message}", mỗi lỗi 1 dòng, cảnh báo có tiền tố [Cảnh báo]\n'
             'File tải về sửa xong có thể tải lại ngay (2 cột cuối được bỏ qua khi đọc)\nDisable khi không có dòng lỗi', '']),
        row(['22', 'Nút Tải lại file đã sửa', 'Button', 'N/A', 'Ấn → Chọn file, thay toàn bộ dòng của lượt → Quay về Bước 2', '']),
        row(['23', 'Nút Tiếp tục ({n} dòng)', 'Button', 'N/A',
             'Disable khi còn dòng lỗi, dòng chưa kiểm tra, hoặc lượt không còn dòng nào\n'
             'Ấn → BE kiểm tra lại toàn bộ, đạt thì: Lưu checked_at = now(), expires_at = now() + 24h, các dòng chuyển READY → Sang Bước 4\n'
             'Thông báo: "Kiểm tra xong {n} dòng. Có 24 giờ để xuất, hết hạn lúc {dd/MM/yyyy HH:mm}."',
             'Xem Logic dữ liệu XH-3']),

        group('Bước 4 · Xuất hóa đơn', N),
        row(['24', 'Thanh thời hạn', 'Banner', 'N/A',
             'Chờ xuất (xanh dương): "Còn {hh:mm:ss} để xuất · hết hạn lúc {dd/MM/yyyy HH:mm}. Quá hạn, các dòng chưa xuất tự chuyển Hết hạn." Đếm ngược theo giây\n'
             'Hết hạn (đỏ): "Lượt đã hết hạn lúc {…}. Dòng chưa xuất đã chuyển Hết hạn — import lại để xuất."\n'
             'Hoàn tất (xanh lá): "Lượt đã hoàn tất, không còn dòng chờ xuất hoặc thất bại."\n'
             'Bên phải: Badge số dòng theo trạng thái (Chờ xuất, Đang xuất, Đã xuất, Thất bại, Hết hạn)', 'invoice_bulk_batch.expires_at']),
        row(['25', 'Bảng xuất', 'Table', 'N/A',
             ['Mỗi thông tin 1 cột (Trải phẳng, không gộp 2 dòng trong 1 ô). Cột Checkbox và Thao tác cố định bên trái khi cuộn ngang\nDanh sách cột:',
              mini(['#', 'Cột', 'Mô tả'], [
                  ['1', 'Checkbox', 'Chỉ chọn được dòng Chờ xuất và Thất bại. Checkbox tiêu đề = Chọn tất cả dòng Chờ xuất và Thất bại'],
                  ['2', 'Thao tác', '2 icon:\n- Xem trước (xanh dương):\n  + Chờ xuất / Thất bại: Icon tài liệu, tooltip "Xem trước, chỉnh sửa và xuất hóa đơn" → Popup Xem trước hóa đơn, có nút Xuất hóa đơn\n  + Đang xuất / Hết hạn: Icon tài liệu, tooltip "Xem trước hóa đơn" → Popup Xem trước hóa đơn, chỉ Preview, không có nút Xuất\n  + Đã xuất: Icon mắt, tooltip "Mở hóa đơn đã xuất" → Mở invoice_link ở tab mới\n- Xuất hóa đơn (icon gửi, xanh lá): Bật với dòng Chờ xuất, dòng Thất bại (Tooltip "Thử lại") → Popup xác nhận'],
                  ['3', 'Dòng', 'Số dòng trên Excel'],
                  ['4', 'Trạng thái', 'Badge: Chờ xuất / Đang xuất / Đã xuất / Thất bại / Hết hạn'],
                  ['5', 'Mã đơn / Mã mua gói', ''],
                  ['6', 'Loại đối tượng', 'Đơn cứu hộ / Gói cứu hộ'],
                  ['7', 'Hành động', 'Thêm mới / Ghi đè HĐ lỗi #{invoice_id}'],
                  ['8', 'Đối tượng mua', 'Cá nhân / Doanh nghiệp'],
                  ['9', 'Tên người mua', ''],
                  ['10', 'Tên đơn vị', 'Cá nhân: —'], ['11', 'Mã số thuế', 'Cá nhân: —'],
                  ['12', 'Địa chỉ', ''], ['13', 'Email nhận hóa đơn', ''], ['14', 'Số điện thoại', ''], ['15', 'Hình thức thanh toán', ''],
                  ['16', 'Trước thuế', 'Phân tách hàng nghìn'], ['17', 'Thuế GTGT', 'Phân tách hàng nghìn'], ['18', 'Tổng tiền', 'Phân tách hàng nghìn, in đậm\nTiền 3 cột: Theo nội dung đã chỉnh trên Xem trước, chưa chỉnh → Theo Số tiền phải thu'],
                  ['19', 'Số hóa đơn', 'Đã xuất: Ký hiệu · Số + icon link tra cứu'],
                  ['20', 'ID hóa đơn', '#invoice_id'],
                  ['21', 'Thời gian xuất', 'dd/MM/yyyy HH:mm'], ['22', 'Người xuất', ''],
                  ['23', 'Ghi chú', 'Đang xuất: "Đang chờ phần mềm hóa đơn ký…"\nThất bại: Lý do\nHết hạn: "Quá 24 giờ chưa xuất"\nChờ xuất đã chỉnh trên Xem trước: "Đã chỉnh sửa trên Xem trước"'],
                  ['—', 'Ô không có dữ liệu', 'Hiển thị —'],
              ])],
             'invoice_bulk_line, invoice']),
        row(['26', 'Nút Xuất đã chọn ({n})', 'Button', 'N/A', 'Xuất các dòng đã chọn (Chờ xuất và Thất bại)\nDisable khi chưa chọn dòng nào hoặc lượt không ở trạng thái Chờ xuất\nẤn → Popup xác nhận', '']),
        row(['27', 'Nút Xuất tất cả ({n})', 'Button', 'N/A', '{n} = Số dòng Chờ xuất (Không gồm dòng Thất bại)\nDisable khi n = 0\nẤn → Popup xác nhận', '']),
        row(['28', 'Popup Xác nhận xuất hóa đơn', 'Popup', 'N/A',
             'Nội dung:\n- "Xuất {n} hóa đơn Gốc, tổng tiền {tổng} đ." ({tổng} = Tổng cột Tổng tiền của các dòng)\n- Có dòng ghi đè: "{n} dòng sẽ ghi đè hóa đơn tự động đang lỗi."\n'
             '- "Hóa đơn được gửi sang phần mềm hóa đơn điện tử để ký và phát hành, không hủy được từ màn hình này. Dòng không qua kiểm tra lại sẽ chuyển Thất bại."\n'
             'Nút Hủy → Đóng popup\nNút Xuất hóa đơn → Gửi xuất\n'
             'Thông báo: "Đã gửi xuất {n} hóa đơn" (+ " — {m} dòng không qua kiểm tra lại, chuyển Thất bại.")',
             'Xem Logic dữ liệu XH-4']),

        group('Popup Xem trước hóa đơn (Giống Xuất hóa đơn trên chi tiết Đơn cứu hộ)', N),
        row(['29', 'Tiêu đề', 'Label', 'N/A',
             'Chờ xuất / Thất bại: "Xuất hóa đơn điện tử". Còn lại: "Xem trước hóa đơn điện tử"\n'
             'Dòng phụ: "Lượt {Mã lượt} · Dòng {n} · {Mã đơn / Mã mua gói} — Sửa thông tin → Preview → Xuất hóa đơn"\n'
             'Chỉ xem: Đoạn cuối dòng phụ thay bằng trạng thái dòng', '']),
        row(['30', 'Giá trị ban đầu', 'N/A', 'N/A',
             'Dòng đã chỉnh trước đó → Nội dung đã lưu\n'
             'Chưa chỉnh:\n- Người mua: Theo các cột của dòng\n'
             '- 1 dòng hàng: Tên dịch vụ theo loại đối tượng (Giống luồng xuất hóa đơn hiện tại của đơn/gói), SL = 1, Đơn giá = Tổng tiền / 1,08, Thuế suất = 8%',
             'invoice_bulk_line.invoice_content, raw_values, payable_amount']),
        row(['31', 'Người mua hàng', 'Text', 'N/A',
             'Các ô: Họ tên người mua (Bắt buộc), Số CCCD, Tên đơn vị, Mã số thuế, Mã QHNS, Điện thoại, Hình thức thanh toán, Địa chỉ\n'
             'Đối tượng mua giữ theo dòng, không đổi trên popup', '']),
        row(['32', 'Email nhận hóa đơn', 'Text', 'Y', 'Nhiều email cách nhau bằng dấu ;', '']),
        row(['33', 'Hàng hóa / dịch vụ', 'Table (Editable)', 'Y',
             'Cột: STT, Tên hàng hóa / dịch vụ (Bắt buộc), ĐVT, Số lượng, Đơn giá, Thuế suất (%), Thành tiền, Tiền thuế, Tổng (3 cột cuối tự tính)\n'
             'Nút Thêm dòng. Icon Xóa dòng (Còn 1 dòng thì disable)\n'
             'Dưới bảng: Cộng tiền hàng, Tiền thuế GTGT, Tổng tiền thanh toán', '']),
        row(['34', 'Nút Preview', 'Button', 'N/A',
             'Kiểm tra: Họ tên người mua, Email, Tên hàng hóa từng dòng không trống. Lỗi → Hiển thị message trên popup\n'
             'Đạt → Gửi nội dung đang nhập sang phần mềm hóa đơn sinh file xem trước (PDF) → Hiển thị file bên phải popup, có nút Mở link file\n'
             'Đang tạo: "Đang gen..."\nKhông phát hành hóa đơn, không ghi invoice', 'Xem Logic dữ liệu XH-7']),
        row(['35', 'Nút Xuất hóa đơn', 'Button', 'N/A',
             'Chỉ có với dòng Chờ xuất / Thất bại\n'
             'Disable khi chưa Preview thành công, hoặc đã sửa nội dung sau lần Preview gần nhất. Tooltip: "Bắt buộc Preview thành công trước khi tiếp tục"\n'
             'Ấn → Lưu nội dung lên dòng → Xuất ngay dòng đó (Không qua Popup xác nhận) → Đóng popup\n'
             'Kết quả hiển thị trên bảng xuất như xuất thường', 'Xem Logic dữ liệu XH-7']),
        row(['36', 'Nút Đóng (X)', 'Icon button', 'N/A', 'Đóng popup, không lưu nội dung đang sửa', '']),
    ]
    return '<h2>Danh sách màn hình</h2>' + table(SCREEN_HEAD, rows, SCREEN_W, 1425)


# ----------------------------------------------------------------- File mẫu
def bulk_template():
    rows = [row([str(i), h, req, src, note]) for i, (h, req, src, note, *_r) in enumerate(BULK_COLUMNS, start=1)]
    return ('<h2>File mẫu xuất hàng loạt</h2>'
            + blk([Raw(f'<p>File mẫu: {attach(BULK_TEMPLATE_FILE)}</p>'
                       f'<p>File demo 26 dòng: {attach(BULK_DEMO_FILE)}</p>'),
                   'Gồm 3 sheet:\n'
                   '- XuatHoaDon: Sheet nhập dữ liệu, mỗi dòng 1 đơn/gói. Có dropdown cho Loại đối tượng, Đối tượng mua\n'
                   '- ViDu: 3 dòng mẫu (Cá nhân đủ thông tin, Doanh nghiệp đủ thông tin, Chỉ có Loại + Mã)\n'
                   '- HuongDan: Hướng dẫn nhập và bảng cột\n'
                   'Không có cột số tiền: Hệ thống lấy Số tiền phải thu của đơn/gói\n'
                   'File demo: 16 dòng hợp lệ, 4 dòng chỉ có Mã, 1 Doanh nghiệp thiếu MST + địa chỉ, 1 email sai, 1 ghi đè HĐ lỗi, 1 đơn đã có HĐ, 1 trùng mã, 1 đơn đang xử lý (Hợp lệ, không kiểm tra trạng thái đơn)\n'
                   '→ Sau khi ấn "Lấy thông tin dòng lỗi" chỉ còn 2 lỗi phải xóa dòng (Trùng mã, đã có HĐ)'])
            + table(['#', 'Cột Excel', 'Bắt buộc', 'Lấy thông tin từ', 'Quy tắc'], rows,
                    widths=[40, 190, 120, 280, 560], width=1190)
            + '<h3>Giá trị hệ thống tự tính khi xuất</h3>'
            + table(['Cột invoice', 'Giá trị'], [
                row(['amount / tax / total_amount', 'Theo nội dung hóa đơn của dòng:\n'
                     '- Đã chỉnh trên Xem trước: amount = Σ SL × Đơn giá, tax = Σ tiền thuế từng dòng hàng, total_amount = amount + tax\n'
                     '- Chưa chỉnh: total_amount = Số tiền phải thu (payable_amount), thuế suất 8%: amount = round(total / 1.08), tax = total − amount']),
                row(['invoice_kind', 'NEW']),
                row(['serial / invoice_code / secure_id / invoice_link', 'Phần mềm hóa đơn trả về sau khi ký']),
                row(['invoice_status', 'CREATED khi gửi → SIGNED / FAILED theo kết quả phần mềm hóa đơn']),
                row(['sequence, source_trans_id', 'Giống Import: Số hóa đơn hiện có của đối tượng + 1, {Mã}C{sequence 2 số}. Ghi đè → Giữ nguyên']),
                row(['invoice_object_type, customer_name, org_name, tax_code, customer_address, email, phone, payment_method', 'Theo cột Đối tượng mua, Tên người mua, Tên đơn vị, Mã số thuế, Địa chỉ, Email, SĐT, Hình thức thanh toán của dòng (Đã gồm phần chỉnh trên Xem trước)\nCác cột này đã có sẵn trên invoice']),
                row(['issued_by / created_at', 'Người ấn Xuất / Thời điểm xuất (created_at là Ngày hóa đơn, giống Import)']),
                row(['source / bulk_batch_id', 'BULK / Lượt xuất tương ứng']),
            ], widths=[300, 760], width=1060))


# ----------------------------------------------------------------- Quy tắc kiểm tra
def bulk_validation():
    E, W = 'Lỗi', 'Cảnh báo'
    rules = [
        group('Định dạng', 5),
        ('Cột bắt buộc', 'Bỏ trống Loại đối tượng, Mã, Đối tượng mua, Tên người mua', E, 'Bắt buộc nhập'),
        ('Loại đối tượng', 'Khác Đơn cứu hộ / Gói cứu hộ', E, 'Chỉ nhận "Đơn cứu hộ" hoặc "Gói cứu hộ"'),
        ('Đối tượng mua', 'Khác Cá nhân / Doanh nghiệp', E, 'Chỉ nhận "Cá nhân" hoặc "Doanh nghiệp"'),
        ('Tên đơn vị, Mã số thuế, Địa chỉ', 'Đối tượng mua = Doanh nghiệp và bỏ trống', E, 'Bắt buộc với Doanh nghiệp'),
        ('Mã số thuế', 'Không đúng 10 số hoặc 10 số-3 số', E, 'Sai định dạng (10 số hoặc 10 số-3 số)'),
        ('Số điện thoại', 'Không đúng 10–11 số bắt đầu bằng 0 (Bỏ khoảng trắng, dấu chấm)', E, 'Sai định dạng số điện thoại'),
        ('Email nhận hóa đơn', 'Có email (Tách theo dấu ;) sai định dạng', E, 'Sai định dạng email'),
        group('Đối chiếu hệ thống (Giống Import hóa đơn)', 5),
        ('Mã đơn / Mã mua gói', 'Không tồn tại', E, 'Không tìm thấy mã trên hệ thống'),
        ('Mã đơn / Mã mua gói', 'Mã thuộc loại đối tượng khác cột Loại đối tượng', E, 'Mã này là {Đơn cứu hộ/Gói cứu hộ}, không khớp Loại đối tượng'),
        ('Mã mua gói', 'package_purchase.status không thuộc (\'1\', \'3\', \'4\', \'6\')', E, 'Gói {trạng thái}, chỉ nhận gói đã thanh toán'),
        ('Mã đơn / Mã mua gói', 'Đối tượng đã có hóa đơn Gốc SIGNED / ADJUSTED', E, 'Đã có hóa đơn Gốc đã ký ({ký hiệu} · {số})'),
        ('Mã đơn / Mã mua gói', 'Đang nằm ở dòng READY / ISSUING của lượt xuất khác chưa hết hạn', E, 'Đang chờ xuất ở lượt {Mã lượt} (hết hạn {dd/MM/yyyy HH:mm})'),
        ('Mã đơn / Mã mua gói', 'Đối tượng có hóa đơn FAILED / DRAFT / CREATED\n→ Khi xuất ghi đè hóa đơn đó (UPDATE), không thêm mới', W, 'Sẽ ghi đè hóa đơn #{invoice_id} đang {trạng thái}'),
        ('Mã đơn / Mã mua gói', 'Không lấy được Số tiền phải thu của đơn / gói (Cách lấy theo XH-2)', E, 'Đơn chưa có số tiền phải thu / Gói chưa có số tiền thanh toán'),
        group('Trùng trong file', 5),
        ('Mã đơn / Mã mua gói', 'Mã trùng dòng phía trên', E, 'Trùng mã với dòng {n}'),
    ]
    body, n = [], 0
    for r in rules:
        if isinstance(r, str):
            body.append(r)
            continue
        n += 1
        body.append(row([str(n), r[0], r[1], r[2], r[3]]))
    return ('<h2>Quy tắc kiểm tra xuất hàng loạt</h2>'
            + blk('Áp dụng ở 3 thời điểm:\n'
                  '- Bước 3: Kiểm tra trên màn hình mỗi lần sửa\n'
                  '- Ấn Tiếp tục: BE kiểm tra lại toàn bộ, còn lỗi thì không cho sang bước 4\n'
                  '- Ấn Xuất: BE kiểm tra lại từng dòng được chọn với bảng invoice hiện tại (Mục Đối chiếu hệ thống). Dòng không đạt → FAILED, message = "{Cột}: {lỗi đầu tiên}"\n'
                  'Lỗi → Không sang được bước 4. Cảnh báo → Vẫn xuất được\n'
                  'Chuẩn hóa trước khi kiểm tra: Giống Import hóa đơn')
            + table(['#', 'Cột', 'Điều kiện', 'Mức', 'Message'], body, widths=[40, 200, 480, 90, 420], width=1230))


# ----------------------------------------------------------------- Logic dữ liệu
SQL_DDL = """
-- Lượt xuất hàng loạt
create table invoice_bulk_batch (
    id            bigserial primary key,
    batch_code    varchar(30) not null unique,  -- XHD{yyMMdd}-{nnn}
    file_name     varchar(255) not null,
    step          smallint not null default 2,  -- 2 Xem dữ liệu, 3 Kiểm tra, 4 Xuất
    status        varchar(20) not null,         -- CHECKING / READY / DONE / EXPIRED
    checked_at    timestamp,                    -- Lúc kiểm tra xong (sang bước 4)
    expires_at    timestamp,                    -- checked_at + 24h
    created_at    timestamp not null default now(),
    created_by    varchar(100) not null
);

-- Từng dòng của lượt xuất
create table invoice_bulk_line (
    id                  bigserial primary key,
    batch_id            bigint not null references invoice_bulk_batch(id),
    excel_row           int not null,
    raw_values          jsonb not null,         -- 10 cột như trên file (đã sửa trên màn hình)
    rescue_order_v2_id  bigint,
    purchase_id         bigint,
    action              varchar(10),            -- INSERT / UPDATE
    update_invoice_id   bigint,                 -- Hóa đơn lỗi sẽ ghi đè
    payable_amount      bigint,                 -- Số tiền phải thu của đơn/gói, lấy lúc kiểm tra
    invoice_content     jsonb,                  -- Nội dung đã chỉnh trên Xem trước (Người mua + dòng hàng)
    status              varchar(20) not null,   -- PENDING / READY / ISSUING / ISSUED / FAILED / EXPIRED
    message             text,                   -- Lý do thất bại
    invoice_id          bigint,
    issued_at           timestamp,
    issued_by           varchar(100)
);

-- 1 đơn/gói chỉ được giữ chỗ ở 1 lượt còn hạn
create unique index uq_bulk_line_rescue on invoice_bulk_line (rescue_order_v2_id)
    where status in ('READY', 'ISSUING', 'FAILED');
create unique index uq_bulk_line_package on invoice_bulk_line (purchase_id)
    where status in ('READY', 'ISSUING', 'FAILED');

-- Truy vết hóa đơn sinh từ lượt xuất
alter table invoice add column if not exists bulk_batch_id bigint;  -- source = 'BULK'
"""

SQL_FETCH = """
-- Gói cứu hộ: Hóa đơn gần nhất của gói (Do API xuất hóa đơn gói hiện tại ghi)
select pp.purchase_id, pp.purchase_code as code, pp.status,
       i.invoice_object_type, i.customer_name, i.org_name, i.tax_code,
       i.customer_address, i.email, i.phone, i.total_amount, i.payment_method
from package_purchase pp
left join lateral (
    select * from invoice i
    where i.purchase_id = pp.purchase_id
    order by i.invoice_id desc
    limit 1
) i on true
where pp.purchase_code = any(:codes);
"""

SQL_EXPIRE = """
-- Job chạy mỗi 5 phút
update invoice_bulk_line l set status = 'EXPIRED'
from invoice_bulk_batch b
where l.batch_id = b.id and l.status in ('READY', 'FAILED') and b.expires_at < now();

update invoice_bulk_batch b set status = 'EXPIRED'
where b.status = 'READY' and b.expires_at < now()
  and exists (select 1 from invoice_bulk_line l where l.batch_id = b.id and l.status = 'EXPIRED');
"""


def bulk_data_logic():
    return '<h2>Logic dữ liệu xuất hàng loạt</h2>' + table(['#', 'Hạng mục', 'Bảng / Nguồn', 'Logic'], [
        group('Cấu trúc dữ liệu', 4),
        row(['XH-0', 'Bổ sung DB', 'invoice_bulk_batch, invoice_bulk_line, invoice',
             ['2 bảng lưu lượt xuất và từng dòng\nUnique index giữ chỗ: 1 đơn/gói chỉ ở 1 dòng READY / ISSUING / FAILED (Dòng Thất bại giữ chỗ để thử lại)\ninvoice bổ sung bulk_batch_id, source thêm giá trị BULK',
              code('sql', SQL_DDL)]]),
        group('Bước 1 – 3', 4),
        row(['XH-1', 'Tạo lượt', 'invoice_bulk_batch, invoice_bulk_line',
             'Đọc file thành công → Tạo batch (status CHECKING, step 2) + toàn bộ dòng (status PENDING, raw_values)\n'
             'batch_code = XHD{yyMMdd}-{số thứ tự lượt trong ngày, 3 số}\n'
             'Chọn file khác / Tải lại file đã sửa → Xóa dòng cũ, thêm dòng mới, giữ batch, step = 2']),
        row(['XH-2', 'Lấy thông tin', 'API api/v2/rescue-orders/{id}, package_purchase, invoice',
             ['Theo mã trên dòng, trả về 10 cột để FE ghi đè lên dòng + Số tiền phải thu (Không ghi lên cột nào của file)\nLấy thông tin nhiều dòng: Gọi 1 lần cho danh sách mã\n'
              'Đơn cứu hộ: Gọi API suggest thông tin hóa đơn api/v2/rescue-orders/{id} (Lâm làm - Hỏi thêm field trả về)\n'
              'Gói cứu hộ: Lấy hóa đơn gần nhất của gói trên bảng invoice. Gói chưa có hóa đơn → Báo "Gói chưa có thông tin xuất hóa đơn, vui lòng nhập tay"',
              mini(['Cột Excel', 'Đơn cứu hộ (API)', 'Gói cứu hộ (invoice)'], [
                  ['Loại đối tượng', 'Đơn cứu hộ', 'Gói cứu hộ'],
                  ['Đối tượng mua', 'Theo API', 'invoice_object_type\nTrống → Có tax_code là Doanh nghiệp, không có là Cá nhân'],
                  ['Tên người mua', 'Theo API', 'customer_name'],
                  ['Tên đơn vị', 'Theo API', 'org_name'],
                  ['Mã số thuế', 'Theo API', 'tax_code'],
                  ['Địa chỉ', 'Theo API', 'customer_address'],
                  ['Số điện thoại', 'Theo API', 'phone'],
                  ['Email nhận hóa đơn', 'Theo API', 'email'],
                  ['Hình thức thanh toán', 'Theo API', 'payment_method'],
                  ['Số tiền phải thu (Không phải cột Excel)', 'Theo API (Số tiền khách phải trả của đơn)', 'total_amount\nCách tính giữ như luồng xuất hóa đơn gói hiện tại (Voucher, quà tặng)'],
              ]),
              'Số tiền phải thu được lấy cả khi không ấn Lấy thông tin: Mỗi lần kiểm tra dòng tìm được mã → Lấy lại, lưu vào payable_amount',
              code('sql', SQL_FETCH)]]),
        row(['XH-3', 'Kiểm tra xong (Tiếp tục)', 'invoice_bulk_batch, invoice_bulk_line',
             'BE kiểm tra lại toàn bộ dòng (Không tin kết quả FE). Còn lỗi → Trả danh sách lỗi, không đổi trạng thái\n'
             'Đạt → Trong 1 transaction:\n'
             '- Cập nhật từng dòng: raw_values, rescue_order_v2_id / purchase_id, payable_amount, action, update_invoice_id, status = READY\n'
             '- Batch: step = 4, status = READY, checked_at = now(), expires_at = now() + interval \'24 hours\'\n'
             'Vi phạm unique index giữ chỗ (Lượt khác vừa giữ cùng mã) → Rollback, trả lỗi "Đang chờ xuất ở lượt …" cho dòng đó']),
        group('Bước 4', 4),
        row(['XH-4', 'Xuất hóa đơn', 'invoice, invoice_bulk_line',
             'Chặn nếu now() > expires_at → "Lượt xuất đã hết hạn, không thể xuất."\n'
             'Với từng dòng được chọn có status in (READY, FAILED):\n'
             '1. Kiểm tra lại theo Quy tắc kiểm tra (Đối chiếu hệ thống) với invoice hiện tại. Không đạt → status = FAILED, message\n'
             '2. Đạt:\n- action = INSERT → Insert invoice (invoice_status = CREATED, invoice_kind = NEW, source = BULK, bulk_batch_id, amount / tax / total_amount, thông tin người mua)\n'
             '  - Tiền: Theo invoice_content nếu đã chỉnh trên Xem trước, không có → Theo payable_amount, thuế suất 8% (Xem Giá trị hệ thống tự tính khi xuất)\n'
             '- action = UPDATE → Update hóa đơn update_invoice_id về CREATED với thông tin mới (Giữ invoice_id, sequence, source_trans_id)\n'
             '- Dòng: status = ISSUING, invoice_id\n'
             '3. Gọi service xuất hóa đơn điện tử hiện có (Giống xuất hóa đơn cho khách hàng), gửi kèm Mã số thuế, Địa chỉ, Email, SĐT\n'
             '- Dòng hàng: Theo invoice_content nếu đã chỉnh, không có → 1 dòng hàng mặc định (Giống giá trị ban đầu của Popup Xem trước)\n'
             '- Ghi invoice_log theo Mục 5 (invoice_id = Hóa đơn của dòng)\n'
             '4. Kết quả:\n- Ký thành công → invoice SIGNED + serial, invoice_code, secure_id, invoice_link; dòng ISSUED, issued_at, issued_by\n'
             '- Lỗi → invoice FAILED; dòng FAILED, message = lỗi phần mềm hóa đơn\n'
             'Thử lại dòng FAILED: Chạy lại từ bước 1. Dòng đã có invoice_id (Lỗi phần mềm hóa đơn) → Ghi đè hóa đơn đó (action = UPDATE, update_invoice_id = invoice_id)']),
        row(['XH-5', 'Trạng thái lượt', 'invoice_bulk_batch',
             'Sau mỗi lần xuất / nhận kết quả:\n- Không còn dòng READY / ISSUING / FAILED → DONE\n- Còn → READY']),
        row(['XH-6', 'Hết hạn', 'invoice_bulk_batch, invoice_bulk_line',
             ['Job định kỳ chuyển dòng READY / FAILED quá hạn → EXPIRED và batch → EXPIRED\nDòng ISSUING không bị hết hạn (Đã gửi đi, chờ kết quả)\n'
              'FE và BE vẫn tự so sánh expires_at với thời gian hiện tại, không phụ thuộc job đã chạy hay chưa', code('sql', SQL_EXPIRE)]]),
        group('Xem trước hóa đơn', 4),
        row(['XH-7', 'Xem trước, chỉnh sửa và xuất 1 dòng', 'invoice_bulk_line, invoice',
             'Mở popup:\n'
             '- Có invoice_content → Hiển thị nội dung đã lưu\n'
             '- Không có → Dựng mặc định: Người mua theo raw_values, 1 dòng hàng (SL 1, Đơn giá = payable_amount / 1,08, Thuế suất 8%)\n'
             'Ấn Preview:\n'
             '- Gửi nội dung đang nhập sang phần mềm hóa đơn sinh file xem trước (PDF), trả link file\n'
             '- Không phát hành hóa đơn, không ghi invoice, không ghi invoice_log (Mục 5)\n'
             'Ấn Xuất hóa đơn (Dòng READY / FAILED):\n'
             '1. Chặn nếu lượt hết hạn → "Lượt xuất đã hết hạn, không thể xuất."\n'
             '2. Lưu lên dòng:\n'
             '- invoice_content = Nội dung popup (Người mua + danh sách dòng hàng)\n'
             '- raw_values: Cập nhật Tên người mua, Tên đơn vị, Mã số thuế, Địa chỉ, Số điện thoại, Email, Hình thức thanh toán theo popup\n'
             '3. Xuất dòng đó theo XH-4 (Gồm kiểm tra lại theo Quy tắc kiểm tra với thông tin mới)\n'
             'Dòng Thất bại xuất lại (Icon gửi / Xuất đã chọn) → Dùng invoice_content đã lưu']),
    ], widths=[50, 180, 260, 900], width=1390)


def bulk_page():
    return bulk_overview() + bulk_flow() + bulk_screen_list() + bulk_template() + bulk_validation() + bulk_data_logic()
