"""Mục 5 của trang c. Import hóa đơn: Ghi nhật ký mỗi lần gọi phần mềm hóa đơn (invoice_log).
Được build.py import. Áp dụng cho XH-4 (Xuất hàng loạt), GH-5, GH-6, GH-8 (Gói) và trang 3.2.1 Điều chỉnh giảm.
"""
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, '..', 'payment-request'))
from build import code, group, mini, row, table  # noqa: E402

SQL_LOG_DDL = """alter table invoice_log add column invoice_id bigint;
create index idx_invoice_log_invoice on invoice_log (invoice_id);
create index idx_invoice_log_refer on invoice_log (refer_id);"""

SQL_LOG_FLOW = """-- Trước khi gọi
insert into invoice_log (invoice_id, refer_id, url, request, status, created_at)
values (:invoice_id, :source_trans_id, :url, :request_json, 'PROCESSING', now())
returning id;

-- Sau khi có kết quả (Thành công / Lỗi / Hết thời gian chờ)
update invoice_log
set response = :response_json, status = :status, message = :message,
    executed_time = :executed_ms, updated_at = now()
where id = :log_id;"""

SQL_LOG_LOOKUP = """-- Lịch sử gọi của 1 hóa đơn
select * from invoice_log where invoice_id = :invoice_id order by id;

-- Lịch sử gọi của 1 hóa đơn gộp nhiều gói
select * from invoice_log where refer_id = :source_trans_id order by id;"""


def log_logic():
    return '<h2>Logic ghi nhật ký</h2>' + table(['#', 'Hạng mục', 'Bảng', 'Logic'], [
        group('Cấu trúc dữ liệu', 4),
        row(['LG-0', 'Bổ sung DB', 'invoice_log',
             ['Thêm invoice_id để biết lần gọi thuộc bản ghi hóa đơn nào\n'
              'Cần thiết vì Gói cứu hộ chuyển sang lưu nhiều bản ghi (Mục 4): Cùng 1 gói có thể có bản Gốc, bản Điều chỉnh',
              code('sql', SQL_LOG_DDL)]]),

        group('Khi ghi', 4),
        row(['LG-1', 'Phạm vi', 'invoice_log',
             'Mọi lần gọi phần mềm hóa đơn để lập / ký / điều chỉnh / thay thế hóa đơn đều ghi 1 dòng, không phân biệt nguồn:\n'
             '- Xuất hàng loạt: XH-4 (Kể cả thử lại dòng Thất bại)\n'
             '- Gói cứu hộ: GH-5 Xuất Gốc 1 gói, GH-6 Xuất hóa đơn gộp, GH-8 Điều chỉnh giảm\n'
             '- Đơn cứu hộ: Các luồng xuất hiện có\n'
             'Không ghi:\n'
             '- Import hóa đơn đã xuất (Mục 1): Không gọi phần mềm hóa đơn\n'
             '- Xem trước PDF ở Tab Xuất hàng loạt: Không phát hành hóa đơn']),
        row(['LG-2', 'Thời điểm ghi', 'invoice_log',
             ['2 lần cho mỗi lần gọi:\n'
              '1. Trước khi gọi: Insert dòng log, status = PROCESSING\n'
              '2. Có kết quả: Update chính dòng đó (response, status, message, executed_time, updated_at)\n'
              'Log ghi độc lập với việc lưu hóa đơn: Xử lý hóa đơn lỗi, rollback → Dòng log vẫn còn\n'
              'Ghi log lỗi → Không chặn việc xuất hóa đơn\n'
              'Mỗi lần gọi lại (Thử lại, xuất lại, Job chạy lại) → Dòng log mới, không ghi đè dòng cũ',
              code('sql', SQL_LOG_FLOW)]]),

        group('Giá trị các cột', 4),
        row(['LG-3', 'Cột ghi', 'invoice_log',
             mini(['Cột', 'Giá trị', 'Hiện tại'], [
                 ['invoice_id', 'Bản ghi invoice được gửi đi\nHóa đơn gộp nhiều gói: Bản ghi của gói đầu tiên trong nhóm', 'Chưa có'],
                 ['refer_id', 'source_trans_id gửi phần mềm hóa đơn\nVD: RS3260801001C01, RS3260801001A01', 'Gói: reference_code (Gốc và Điều chỉnh trùng nhau)\nĐơn: source_trans_id'],
                 ['url', 'Địa chỉ gọi, theo loại:\n- Lập và ký: …/einvoice/create-sign\n- Điều chỉnh: …/einvoice/adjust/{secure_id}\n- Thay thế: …/einvoice/replace/{secure_id}', 'Điều chỉnh gói đang ghép cả invoice_link vào url'],
                 ['request', 'Nội dung gửi đi (JSON)', 'Có'],
                 ['response', 'Nội dung phần mềm hóa đơn trả về (JSON)\nLỗi có nội dung trả về → Ghi nguyên văn', 'Lỗi: Trống'],
                 ['status', 'PROCESSING → Kết quả:\n- SIGNED: Đã ký\n- CREATED: Đã lập, chưa ký (Gọi riêng bước lập)\n- FAILED: Lỗi, hết thời gian chờ', 'Đơn: Trống kể cả khi thành công'],
                 ['message', 'Lỗi: Thông báo lỗi trả ra giao diện / ghi vào dòng xuất\nThành công: Trống', 'Có'],
                 ['executed_time', 'Thời gian gọi (ms)', 'Có'],
                 ['created_at', 'Thời điểm gửi', 'Có'],
                 ['updated_at', 'Thời điểm nhận kết quả', 'Có'],
             ])]),
        row(['LG-4', 'Hết thời gian chờ / Không nhận được phản hồi', 'invoice_log, invoice',
             'Log: status = FAILED, message = "Hết thời gian chờ phần mềm hóa đơn", response trống\n'
             'Hóa đơn: Xử lý như lỗi theo từng luồng (XH-4, GH-5, GH-8)']),

        group('Tra cứu', 4),
        row(['LG-5', 'Lịch sử gọi', 'invoice_log',
             ['1 hóa đơn: Theo invoice_id\nHóa đơn gộp nhiều gói: Theo refer_id (source_trans_id chung của nhóm)',
              code('sql', SQL_LOG_LOOKUP)]]),
    ], widths=[60, 200, 180, 950], width=1390)


DD_TABLE = ('invoice_log', 'Bổ sung cột', 'Nhật ký mỗi lần gọi phần mềm hóa đơn. Chỉ liệt kê cột bổ sung', 'Tab Xuất hàng loạt, Gói cứu hộ (Mục 5)')
DD_COLUMNS = [
    ('invoice_id', 'bigint', 'Y', 'Bản ghi hóa đơn được gửi đi → invoice', 'Bổ sung'),
]


def log_page():
    return ('<h1>5. Nhật ký gọi phần mềm hóa đơn</h1>'
            + '<h2>Tổng quan</h2>' + table(['Hạng mục', 'Mô tả'], [
                row(['Mục tiêu',
                     'Mỗi lần gọi phần mềm hóa đơn đều lưu lại nội dung gửi, kết quả trả về vào bảng invoice_log\n'
                     'Dùng để tra cứu lỗi, đối soát với phần mềm hóa đơn và dựng lại dữ liệu khi cần']),
                row(['Hiện trạng',
                     '- Chưa biết lần gọi thuộc bản ghi hóa đơn nào\n'
                     '- Gói cứu hộ: refer_id là Mã tham chiếu gói, bản Gốc và bản Điều chỉnh không phân biệt được\n'
                     '- Đơn cứu hộ: status không được cập nhật khi thành công\n'
                     '- Lỗi: Không lưu nội dung phần mềm hóa đơn trả về']),
            ], widths=[200, 1000], width=1200)
            + log_logic())
