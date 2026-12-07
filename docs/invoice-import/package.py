"""Mục 4 của trang c. Import hóa đơn: Hóa đơn Gói cứu hộ lưu nhiều bản ghi (Giống Đơn cứu hộ).
Được build.py import. Bản phân tích đầy đủ (có phần kỹ thuật): rsa-docs/docs/package/analysis-package-invoice-multi-record.md
"""
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, '..', 'payment-request'))
from build import Raw, blk, code, group, row, table  # noqa: E402,F401


def page_link(title):
    return f'<ac:link><ri:page ri:content-title="{title}" /></ac:link>'


PKG_COLUMNS = [
    ('invoice_kind', 'NEW (Gốc) / ADJUST (Điều chỉnh) / REPLACE (Dự phòng)', 'Luôn NEW'),
    ('invoice_status', 'Trống (Chưa xuất) / CREATED / SIGNED / FAILED / ADJUSTED', 'Không có ADJUSTED'),
    ('sequence', 'Số thứ tự theo gói + Loại hóa đơn', 'Không ghi'),
    ('source_trans_id', 'Mã giao dịch gửi phần mềm hóa đơn', 'Không ghi'),
    ('serial', 'Ký hiệu hóa đơn', 'Không ghi'),
    ('secure_id', 'Mã tra cứu, dùng khi điều chỉnh', 'Không ghi'),
    ('invoice_code, invoice_link', 'Số hóa đơn, Link tra cứu', 'Bị ghi đè khi điều chỉnh'),
    ('invoice_object_type', 'Có tax_code → CORPORATE, không có → INDIVIDUAL', 'Không ghi'),
    ('payment_method', 'Hình thức thanh toán đã gửi (Hiện cố định "Chuyển khoản/Tiền mặt")', 'Không ghi'),
    ('issued_by', 'Người thao tác, không có thì SYSTEM', 'Không ghi'),
    ('amount, tax, total_amount', 'Tiền trước thuế, Tiền thuế, Tổng tiền\nHóa đơn điều chỉnh giảm: Số âm\ntax luôn là tiền thuế (Thuế suất lấy theo gói)', 'tax lúc là thuế suất (%), lúc là tiền thuế'),
]


def pkg_overview():
    return '<h2>Tổng quan</h2>' + table(['Hạng mục', 'Mô tả'], [
        row(['Hiện trạng',
             'Mỗi gói cứu hộ chỉ có 1 bản ghi invoice\n'
             'Mọi lần xuất lại, điều chỉnh đều ghi đè lên bản ghi đó\n'
             'Hệ quả:\n'
             '- Gói hủy sau khi điều chỉnh giảm → Mất số, link hóa đơn gốc trên hệ thống\n'
             '- Bản ghi đang chứa hóa đơn điều chỉnh nhưng Loại hóa đơn vẫn là Gốc (NEW)\n'
             '- Không tra được lịch sử hóa đơn của gói, khó đối soát với phần mềm hóa đơn\n'
             '- Không lưu Mã tra cứu → Khi điều chỉnh phải cắt từ Link tra cứu\n'
             '  - Link đang thuộc nhiều domain khác nhau nên cắt sai, điều chỉnh không thành công']),
        row(['Mục tiêu',
             'Hóa đơn gói lưu theo mô hình giống Đơn cứu hộ:\n'
             '- Mỗi hóa đơn phát hành là 1 bản ghi riêng\n'
             '- Hóa đơn đã ký không bị ghi đè\n'
             '- Lưu đủ Loại hóa đơn, Ký hiệu, Mã tra cứu, Mã giao dịch để tra cứu và đối soát']),
        row(['Phạm vi',
             '- Tạo bản ghi khi mua gói\n- Xuất hóa đơn Gốc cho 1 gói, xuất lại khi lỗi\n- Xuất 1 hóa đơn gộp nhiều gói (Doanh nghiệp, Quà tặng đối tác)\n'
             '- Điều chỉnh giảm khi hủy gói\n- Chuyển đổi dữ liệu cũ']),
        row(['Liên quan Mục 1, 2',
             'Import hóa đơn và Xuất hóa đơn hàng loạt cho Gói cứu hộ áp dụng cùng quy tắc:\n'
             '- Thêm mới → Bản ghi mới, sequence và source_trans_id theo GH-3\n'
             '- Ghi đè → Chỉ ghi đè bản ghi chưa ký / lỗi (FAILED / DRAFT / CREATED), không ghi đè bản SIGNED']),
        row(['Không thay đổi',
             '- Điều kiện được xuất hóa đơn, cách tính số tiền, nội dung dòng hàng\n'
             '- Thời điểm kích hoạt xuất hóa đơn (Xác nhận thanh toán, đối tác thanh toán, tái tục, gói theo chuyến, xuất lại trên portal)\n'
             '- Xuất hóa đơn gói vẫn lập và ký trong 1 bước, không có bước nháp như Đơn cứu hộ\n'
             '- Chưa làm Thay thế hóa đơn cho gói']),
    ], widths=[200, 760], width=960)


def pkg_principles():
    return '<h2>Nguyên tắc</h2>' + table(['Nội dung', 'Hiện tại (Gói)', 'Thay đổi (Giống Đơn cứu hộ)'], [
        row(['Số bản ghi invoice / gói', '1', 'Nhiều. Mỗi hóa đơn phát hành là 1 bản ghi']),
        row(['Loại hóa đơn', 'Không phân biệt (Luôn NEW)', 'NEW (Gốc) / ADJUST (Điều chỉnh)\nREPLACE (Thay thế): Dự phòng']),
        row(['Hóa đơn đã ký (SIGNED)', 'Bị ghi đè khi điều chỉnh', 'Không bao giờ ghi đè\nCó hóa đơn điều chỉnh ký thành công → Chuyển ADJUSTED, giữ nguyên số, link, tiền']),
        row(['Hóa đơn chưa ký / lỗi', 'Ghi đè', 'Ghi đè bản ghi chưa ký / lỗi cùng loại']),
        row(['Mã giao dịch gửi phần mềm hóa đơn', 'Gốc: Mã mua gói\nĐiều chỉnh: Mã mua gói (Cắt 12 ký tự) + "_ADJUST"', 'Mã mua gói + C / A / R + Số thứ tự 2 số\nVD: RS3260801001C01, RS3260801001A01']),
        row(['Mã tra cứu', 'Không lưu, cắt từ Link tra cứu', 'Lưu secure_id theo kết quả phần mềm hóa đơn trả về']),
        row(['Tiền hóa đơn điều chỉnh giảm', 'Ghi đè lên bản gốc', 'Bản ghi riêng, tiền ghi số âm']),
    ], widths=[240, 320, 460], width=1020)


SQL_JOB = """
select pp.*
from package_purchase pp
where pp.status = '0'
  and pp.invoice_cancelled = true
  and pp.activated_at >= '2026-01-01'
  and exists (select 1 from invoice i
              where i.purchase_id = pp.purchase_id
                and i.invoice_status = 'SIGNED')
limit 10;
"""


def pkg_data_logic():
    return '<h2>Logic dữ liệu hóa đơn gói</h2>' + table(['#', 'Hạng mục', 'Bảng', 'Logic'], [
        group('Quy tắc chung', 4),
        row(['GH-1', 'Ràng buộc bản ghi', 'invoice',
             'Mỗi gói:\n'
             '- Tối đa 1 bản ghi chưa ký / lỗi cho mỗi Loại hóa đơn (invoice_status trống, CREATED, DRAFT, FAILED)\n'
             '- Tối đa 1 bản ghi SIGNED tại một thời điểm\n'
             'Hóa đơn gộp nhiều gói vẫn thỏa: Mỗi gói 1 bản ghi riêng, cùng số hóa đơn']),
        row(['GH-2', 'Hóa đơn hiện hành', 'invoice',
             'Bản ghi SIGNED mới nhất của gói\n'
             'Không có bản SIGNED → Bản ghi mới nhất của gói (Đang chờ xuất hoặc lỗi)']),
        row(['GH-3', 'Số thứ tự, Mã giao dịch', 'invoice.sequence, source_trans_id',
             'sequence: Đếm riêng theo gói + Loại hóa đơn, bắt đầu từ 1\n'
             '- Bản ghi mới → sequence = Số lớn nhất hiện có của gói + loại đó + 1\n'
             '- Xuất lại bản ghi lỗi → Giữ nguyên sequence và source_trans_id\n'
             'source_trans_id:\n'
             '- Gốc: {Mã mua gói}C{sequence 2 số}\n'
             '- Điều chỉnh: {Mã mua gói}A{sequence 2 số}\n'
             '- Thay thế (Dự phòng): {Mã mua gói}R{sequence 2 số}\n'
             '- Hóa đơn gộp nhiều gói: Giữ như hiện tại (Mã yêu cầu / mã sinh tự động), các gói trong nhóm cùng giá trị\n'
             'Mã mua gói dài 10–27 ký tự, vượt giới hạn độ dài của phần mềm hóa đơn → Dùng P{purchase_id}{C/A/R}{sequence 2 số}\n'
             'Không cắt Mã mua gói vì có thể trùng giữa 2 gói']),

        group('Xuất hóa đơn', 4),
        row(['GH-4', 'Tạo bản ghi khi mua gói', 'invoice',
             'Giữ các luồng tạo hiện tại\n'
             'Ghi thêm: invoice_kind = NEW, invoice_status trống\n'
             'sequence, source_trans_id để trống, chỉ ghi khi gửi phần mềm hóa đơn']),
        row(['GH-5', 'Xuất hóa đơn Gốc 1 gói', 'invoice',
             'Áp dụng: Xác nhận thanh toán, đối tác thanh toán, gói theo chuyến, tái tục, xuất lại trên portal\n'
             '1. Kiểm tra Hóa đơn hiện hành:\n'
             '- Đã có bản Gốc SIGNED → Không xuất lại\n'
             '  - Xác nhận thanh toán: Trả số + link hiện có\n'
             '  - Xuất lại trên portal: Báo "Hóa đơn đã tồn tại với mã: {số hóa đơn}"\n'
             '- Gói đã có hóa đơn Điều chỉnh → Không xuất Gốc, báo "Gói đã điều chỉnh hóa đơn"\n'
             '2. Lấy bản ghi Gốc chưa ký / lỗi của gói. Không có → Tạo bản ghi NEW mới, thông tin người mua lấy theo bản ghi gần nhất của gói\n'
             '3. Bản ghi chưa có sequence → Gán sequence, source_trans_id theo GH-3\n'
             '4. Gửi phần mềm hóa đơn lập và ký\n'
             '5. Ghi kết quả lên chính bản ghi đó:\n'
             '- Thành công: invoice_status, invoice_code, serial, secure_id, invoice_link, invoice_object_type, payment_method, issued_by, amount, tax, total_amount, updated_at, updated_by\n'
             '- Lỗi: invoice_status = FAILED, invoice_code và invoice_link trống. Giữ sequence, source_trans_id để xuất lại']),
        row(['GH-6', 'Xuất 1 hóa đơn gộp nhiều gói', 'invoice',
             'Áp dụng: Xuất hóa đơn gói Doanh nghiệp, xác nhận Quà tặng đối tác\n'
             'Kiểm tra giữ như hiện tại. Điều kiện "Gói đã xuất hóa đơn" đổi thành: Hóa đơn hiện hành của gói đã SIGNED\n'
             'Mỗi gói trong danh sách:\n'
             '- Lấy / tạo bản ghi Gốc chưa ký như GH-5 bước 2\n'
             '- source_trans_id = Mã của hóa đơn gộp, giống nhau cho cả nhóm\n'
             'Kết quả:\n'
             '- Thành công → Mọi bản ghi của nhóm cùng invoice_code, serial, secure_id, invoice_link, invoice_status\n'
             '- Lỗi → Mọi bản ghi của nhóm FAILED\n'
             'Nhận biết hóa đơn gộp: Các bản ghi cùng serial + invoice_code']),

        group('Điều chỉnh giảm khi hủy gói', 4),
        row(['GH-7', 'Chọn gói cần điều chỉnh', 'package_purchase, invoice',
             ['Cách kích hoạt và cờ invoice_cancelled giữ như hiện tại (Job hằng ngày + thao tác thủ công trên portal)\n'
              'Đổi điều kiện:\n'
              '- Hiện tại: Bản ghi invoice có invoice_link\n'
              '- Thay đổi: Gói có bản ghi invoice SIGNED',
              code('sql', SQL_JOB)]]),
        row(['GH-8', 'Điều chỉnh 1 gói', 'invoice, package_purchase',
             '1. Bản gốc = Hóa đơn hiện hành (SIGNED). Không có → Báo "Không tìm thấy hóa đơn cần giảm cho gói: {mã mua gói}"\n'
             '2. Lấy bản ghi Điều chỉnh chưa ký / lỗi của gói:\n'
             '- Có (Lần trước lỗi) → Dùng lại, giữ sequence, source_trans_id\n'
             '- Không có → Tạo bản ghi mới:\n'
             '  - invoice_kind = ADJUST, invoice_status = CREATED\n'
             '  - sequence, source_trans_id = {Mã mua gói}A{nn} theo GH-3\n'
             '  - Thông tin người mua lấy theo bản gốc\n'
             '  - amount, tax, total_amount = Số âm của phần giảm (Cách tính giữ như hiện tại, giảm 100%)\n'
             '3. Gửi phần mềm hóa đơn điều chỉnh theo secure_id của bản gốc, ngày điều chỉnh = Hôm nay\n'
             '- Bản gốc chưa có secure_id (Dữ liệu cũ) → Lấy từ invoice_link: Phần sau "/p/" hoặc giá trị "sc="\n'
             '4. Kết quả:\n'
             '- Thành công:\n'
             '  - Bản Điều chỉnh: SIGNED + số, ký hiệu, secure_id, link của hóa đơn điều chỉnh\n'
             '  - Bản gốc: invoice_status = ADJUSTED. Không đổi số, link, tiền\n'
             '  - package_purchase.invoice_cancelled = false\n'
             '- Lỗi: Bản Điều chỉnh FAILED, bản gốc giữ SIGNED, invoice_cancelled = true']),
        row(['GH-9', 'Gói thuộc hóa đơn gộp', 'invoice',
             'Điều chỉnh theo secure_id của hóa đơn gộp, số tiền chỉ của gói bị hủy (Giữ như hiện tại)\n'
             'Chỉ bản ghi của gói bị hủy chuyển ADJUSTED. Bản ghi các gói khác trong nhóm giữ SIGNED']),

        group('Khác', 4),
        row(['GH-10', 'Thay thế hóa đơn', 'invoice',
             'Chưa làm\nDữ liệu đã sẵn sàng: invoice_kind = REPLACE, source_trans_id = {Mã mua gói}R{nn}\n'
             'Thay thế ký thành công → Bản trước chuyển ADJUSTED (Giống Đơn cứu hộ)']),
        row(['GH-11', 'Hiển thị hóa đơn của gói', 'invoice',
             '- Trả hóa đơn cho app, đối tác: Hóa đơn hiện hành\n'
             '- Màn tìm kiếm xuất hóa đơn gói Doanh nghiệp, lọc Đã xuất / Lỗi / Chưa xuất: Theo Hóa đơn hiện hành\n'
             '- Chi tiết gói trên portal: Hóa đơn hiện hành + Danh sách toàn bộ hóa đơn của gói\n'
             '- Báo cáo, đối soát doanh thu: Cộng tất cả bản ghi SIGNED và ADJUSTED (Bản điều chỉnh mang số âm)']),
    ], widths=[60, 200, 230, 900], width=1390)


def pkg_migration():
    return '<h2>Chuyển đổi dữ liệu cũ</h2>' + table(['#', 'Dữ liệu', 'Cách chuyển'], [
        row(['1', 'secure_id', 'Lấy từ invoice_link: Phần sau "/p/" hoặc giá trị "sc="\nLink không hợp lệ → Để trống, xuất danh sách cho kế toán kiểm tra']),
        row(['2', 'sequence, source_trans_id', 'Bản ghi đã gửi phần mềm hóa đơn: sequence = 1, source_trans_id = Mã mua gói (Giá trị đã gửi, giữ nguyên để đối soát)']),
        row(['3', 'invoice_object_type, issued_by', 'invoice_object_type: Có tax_code → CORPORATE, không có → INDIVIDUAL\nissued_by = updated_by']),
        row(['4', 'Gói đã bị ghi đè do điều chỉnh',
             'Điều kiện: Gói đã hủy (status = 0), invoice_cancelled = false, có invoice_link\n'
             '→ Bản ghi đang giữ hóa đơn điều chỉnh:\n'
             '- Đổi bản ghi đó thành invoice_kind = ADJUST, tiền đổi thành số âm\n'
             '- Dựng lại bản Gốc (ADJUSTED) từ nhật ký gọi phần mềm hóa đơn: Lần xuất Gốc thành công gần nhất của gói\n'
             'Cần đếm số gói thuộc trường hợp này trên production trước khi chuyển']),
        row(['5', 'serial', 'Lấy từ nhật ký gọi phần mềm hóa đơn nếu có, không có để trống']),
    ], widths=[45, 260, 860], width=1165)


def pkg_data_note():
    return ('<h2>Dữ liệu</h2>'
            + blk('Không thêm bảng, không thêm cột\nBảng invoice: Các cột bắt đầu ghi / đổi cách ghi cho Gói cứu hộ (purchase_id có giá trị)')
            + table(['#', 'Cột', 'Thay đổi', 'Hiện tại'],
                    [row([str(i), c, d, now]) for i, (c, d, now) in enumerate(PKG_COLUMNS, start=1)],
                    widths=[45, 240, 560, 300], width=1145))


def package_page():
    return ('<h1>4. Hóa đơn Gói cứu hộ — Lưu nhiều bản ghi</h1>'
            + pkg_overview() + pkg_principles() + pkg_data_logic() + pkg_migration() + pkg_data_note())
