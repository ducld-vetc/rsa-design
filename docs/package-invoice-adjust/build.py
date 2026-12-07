"""Sinh storage XHTML cho trang "3.2.1. Điều chỉnh giảm hóa đơn" (v.2: Hóa đơn gói lưu nhiều bản ghi).
Chạy: python3 build.py → dieu-chinh-giam.storage.xhtml
Giữ bố cục v.1 (Nghiệp vụ, Ảnh hưởng), dòng thay đổi ở v.2 được bôi màu.
"""
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, '..', 'payment-request'))
from build import HL, TD, Raw, blk, code, mini, revision, row, table  # noqa: E402


def page_link(title, anchor_text=None):
    body = f'<ac:plain-text-link-body><![CDATA[{anchor_text}]]></ac:plain-text-link-body>' if anchor_text else ''
    return f'<ac:link><ri:page ri:content-title="{title}" />{body}</ac:link>'


def cell(content, hl=False, rowspan=None):
    rs = f' rowspan="{rowspan}"' if rowspan else ''
    h = f' {HL}' if hl else ''
    return f'<td{h}{rs} {TD}><div class="content-wrapper">{blk(content)}</div></td>'


def th(text):
    return f'<th {TD}><p><strong>{text}</strong></p></th>'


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

CONDITION = ('package_purchase:\n'
             '- status = 0 (Đã hủy)\n'
             '- invoice_cancelled = true\n'
             'invoice:\n'
             '- Gói có bản ghi invoice_status = SIGNED (Hóa đơn hiện hành)\n'
             '- Bản ghi đó có invoice_code và secure_id (Dữ liệu cũ chưa có secure_id → Có invoice_link)')

IMPACT = ('package_purchase (Update):\n'
          '- Thành công: invoice_cancelled = false\n'
          '- Lỗi: invoice_cancelled = true\n'
          'invoice (Insert) — Bản ghi Điều chỉnh:\n'
          '- invoice_kind = ADJUST, purchase_id = Gói\n'
          '- sequence, source_trans_id = {Mã mua gói}A{sequence 2 số}\n'
          '- invoice_status, invoice_code, serial, secure_id, invoice_link = Kết quả hóa đơn điều chỉnh\n'
          '- amount, tax, total_amount = Số âm (Giảm 100%)\n'
          '- Thông tin người mua: Lấy theo bản gốc\n'
          '- created_at = now(), created_by, issued_by = username (Thủ công) / SYSTEM (Job quét)\n'
          'invoice (Update) — Bản gốc:\n'
          '- Thành công: invoice_status = ADJUSTED, updated_at = now(), updated_by = username / SYSTEM\n'
          '- Không đổi invoice_code, invoice_link, tiền của bản gốc\n'
          'invoice_log (Insert → Update) — Mỗi lần gọi điều chỉnh:\n'
          '- Trước khi gọi: invoice_id = Bản Điều chỉnh, refer_id = source_trans_id, url, request, status = PROCESSING\n'
          '- Có kết quả: response, status = SIGNED / FAILED, message, executed_time, updated_at\n'
          '- Chi tiết: Logic xử lý mục 7')


def business():
    head = ''.join(th(x) for x in ['No', 'Name', 'Điều kiện', 'Description', 'Tác động sau update'])
    r1 = ('<tr>' + cell('1') + cell('API điều chỉnh giảm hóa đơn')
          + cell(CONDITION, hl=True, rowspan=2)
          + cell('Điều chỉnh giảm hóa đơn theo từng gói cứu hộ đã chuyển về trạng thái Hủy.')
          + cell(IMPACT, hl=True, rowspan=2) + '</tr>')
    r2 = ('<tr>' + cell('2') + cell('Job điều chỉnh giảm hóa đơn')
          + cell('Job quét điều chỉnh giảm hàng loạt gói cứu hộ thỏa mãn điều kiện\nTần suất: 24h/lần vào 00:00\nMỗi lần tối đa 10 gói') + '</tr>')
    return ('<h1>Nghiệp vụ</h1><table class="relative-table wrapped" style="width: 1500px;"><colgroup>'
            '<col style="width: 60px;" /><col style="width: 200px;" /><col style="width: 360px;" />'
            '<col style="width: 280px;" /><col style="width: 600px;" /></colgroup><tbody>'
            f'<tr>{head}</tr>{r1}{r2}</tbody></table>')


def logic():
    return '<h1>Logic xử lý</h1>' + table(['#', 'Hạng mục', 'Logic'], [
        row(['1', 'Nguyên tắc',
             ['Hóa đơn gói lưu nhiều bản ghi, giống Đơn cứu hộ\n'
              'Điều chỉnh giảm tạo bản ghi Điều chỉnh (ADJUST) riêng, không ghi đè lên bản gốc',
              Raw(f'<p>Chi tiết mô hình: {page_link("c. Import hóa đơn")} → Mục 4. Hóa đơn Gói cứu hộ — Lưu nhiều bản ghi</p>')]], hl=True),
        row(['2', 'Chọn gói (Job)',
             ['Gói đã hủy, cờ invoice_cancelled = true, có hóa đơn SIGNED\n'
              'Nhận gói → Đặt ngay invoice_cancelled = false. Gói xử lý lỗi → Đặt lại true để lần sau chạy tiếp',
              code('sql', SQL_JOB)]], hl=True),
        row(['3', 'Điều chỉnh 1 gói',
             '1. Bản gốc = Hóa đơn hiện hành của gói (Bản SIGNED mới nhất)\n'
             '- Không có → Báo "Không tìm thấy hóa đơn cần giảm cho gói: {mã mua gói}"\n'
             '2. Lấy bản ghi Điều chỉnh chưa ký / lỗi của gói:\n'
             '- Có (Lần trước lỗi) → Dùng lại, giữ sequence, source_trans_id\n'
             '- Không có → Tạo bản ghi ADJUST mới, invoice_status = CREATED (Các cột như mục Tác động sau update)\n'
             '3. Gửi phần mềm hóa đơn điều chỉnh giảm theo secure_id của bản gốc, ngày điều chỉnh = Hôm nay\n'
             '- Bản gốc chưa có secure_id (Dữ liệu cũ) → Lấy từ invoice_link: Phần sau "/p/" hoặc giá trị "sc="\n'
             '- Ghi invoice_log theo mục 7\n'
             '4. Kết quả:\n'
             '- Thành công: Bản ADJUST SIGNED, bản gốc ADJUSTED, invoice_cancelled = false\n'
             '- Lỗi: Bản ADJUST FAILED, bản gốc giữ SIGNED, invoice_cancelled = true'], hl=True),
        row(['4', 'Mã giao dịch',
             'Hiện tại: Mã mua gói (Cắt 12 ký tự) + "_ADJUST"\n'
             'Thay đổi: {Mã mua gói}A{sequence 2 số}. VD: RS3260801001A01\n'
             'Mã mua gói quá dài so với giới hạn phần mềm hóa đơn → P{purchase_id}A{sequence 2 số}'], hl=True),
        row(['5', 'Gói thuộc hóa đơn gộp',
             'Áp dụng: Gói Doanh nghiệp, Quà tặng đối tác (Nhiều gói chung 1 hóa đơn)\n'
             'Điều chỉnh theo secure_id của hóa đơn gộp, số tiền chỉ của gói bị hủy\n'
             'Chỉ bản ghi của gói bị hủy chuyển ADJUSTED. Bản ghi các gói khác trong nhóm giữ SIGNED'], hl=True),
        row(['6', 'Số tiền điều chỉnh',
             'Giữ như hiện tại: Dựng lại số tiền như hóa đơn gốc rồi đổi dấu (Số lượng, tiền trước thuế, tiền thuế, tổng tiền đều âm)\n'
             'Thuế suất lấy theo gói']),
        row(['7', 'Nhật ký gọi phần mềm hóa đơn (invoice_log)',
             ['Mỗi lần gọi điều chỉnh (Thủ công, Job, chạy lại sau lỗi) ghi 1 dòng mới, không ghi đè dòng cũ\n'
              'Ghi 2 lần:\n'
              '- Trước khi gọi: Insert, status = PROCESSING\n'
              '- Có kết quả: Update chính dòng đó\n'
              'Log ghi độc lập với việc lưu hóa đơn: Xử lý lỗi, rollback → Dòng log vẫn còn. Ghi log lỗi → Không chặn điều chỉnh\n'
              'Giá trị:',
              mini(['Cột', 'Giá trị', 'Hiện tại'], [
                  ['invoice_id (Bổ sung)', 'Bản ghi Điều chỉnh (ADJUST)', 'Chưa có'],
                  ['refer_id', 'source_trans_id của bản Điều chỉnh. VD: RS3260801001A01', 'Mã tham chiếu gói, trùng với lần xuất Gốc'],
                  ['url', '…/einvoice/adjust/{secure_id của bản gốc}', 'Ghép cả invoice_link vào url → Phần mềm hóa đơn trả 404'],
                  ['request', 'Nội dung gửi đi (JSON)', 'Có'],
                  ['response', 'Nội dung trả về (JSON), kể cả khi lỗi', 'Lỗi: Trống'],
                  ['status', 'PROCESSING → SIGNED (Thành công) / FAILED (Lỗi, hết thời gian chờ)', 'Có'],
                  ['message', 'Lỗi: Thông báo trả ra giao diện. Hết thời gian chờ: "Hết thời gian chờ phần mềm hóa đơn"', 'Có'],
                  ['executed_time, created_at, updated_at', 'Thời gian gọi (ms), thời điểm gửi, thời điểm nhận kết quả', 'Có'],
              ]),
              'Quy tắc chung: c. Import hóa đơn → Mục 5. Nhật ký gọi phần mềm hóa đơn']], hl=True),
    ], widths=[45, 220, 900], width=1165)


def impact():
    return '<h1>Ảnh hưởng</h1>' + table(['No', 'Name', 'Description'], [
        row(['1', 'Bổ sung thêm nút Điều chỉnh giảm trên màn hình Quản lý mua gói', 'Enable khi đủ điều kiện']),
        row(['2', 'API điều chỉnh giảm lỗi',
             'Lưu dữ liệu vào invoice_log (Logic xử lý mục 7)\nTrả message lỗi ra giao diện\n'
             'Lỗi "chưa được TCT tiếp nhận" → Trả "Hóa đơn chưa được TCT tiếp nhận/ chấp nhận!"\n'
             'Bản ghi Điều chỉnh FAILED được dùng lại ở lần điều chỉnh sau'], hl=True),
        row(['3', 'Hiển thị hóa đơn của gói',
             'App, đối tác, màn Quản lý mua gói: Hiển thị Hóa đơn hiện hành (Sau điều chỉnh là hóa đơn Điều chỉnh)\n'
             'Chi tiết gói: Hiển thị cả hóa đơn gốc (ADJUSTED) và hóa đơn Điều chỉnh'], hl=True),
        row(['4', 'Báo cáo, đối soát doanh thu',
             'Cộng tất cả bản ghi SIGNED và ADJUSTED của gói (Bản Điều chỉnh mang số âm)'], hl=True),
        row(['5', 'Dữ liệu cũ đã bị ghi đè',
             'Gói đã điều chỉnh trước thay đổi: Bản ghi invoice đang chứa hóa đơn điều chỉnh\n'
             '→ Đổi thành ADJUST, tiền âm; dựng lại bản gốc (ADJUSTED) từ invoice_log'], hl=True),
    ], widths=[45, 300, 760], width=1105)


def page():
    rev = revision([
        ('2025-08-22', 'v.1', 'Khởi tạo tài liệu', False),
        ('2026-12-07', 'v.2', 'Hóa đơn gói lưu nhiều bản ghi: Điều chỉnh giảm tạo bản ghi Điều chỉnh (ADJUST) riêng, bản gốc chuyển ADJUSTED, không ghi đè. Bổ sung Logic xử lý (Gồm ghi nhật ký invoice_log) và Ảnh hưởng', True),
    ])
    return rev + business() + logic() + impact()


if __name__ == '__main__':
    path = os.path.join(HERE, 'dieu-chinh-giam.storage.xhtml')
    with open(path, 'w', encoding='utf-8') as f:
        f.write(page())
    print(path, os.path.getsize(path))
