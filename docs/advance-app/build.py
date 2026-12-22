"""Sinh storage XHTML cho trang Confluence "4.8 Quản lý ứng tiền" (102856610) — app VETC Cứu hộ.
Chạy: python3 build.py → quan-ly-ung-tien.storage.xhtml
Ảnh màn hình: node capture.mjs → img/*.png (upload làm attachment cùng tên).
"""
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'payment-request'))
from build import Raw, RED, anchors, blk, code, group, revision, row, table, td, th  # noqa: E402

HERE = os.path.dirname(os.path.abspath(__file__))


def img(name, width=280):
    return Raw(f'<p><ac:image ac:width="{width}"><ri:attachment ri:filename="{name}.png" /></ac:image></p>')


def link_page(title):
    return Raw(f'<p><ac:link><ri:page ri:content-title="{title}" /></ac:link></p>')


HEAD = ['#', 'Field', 'Component', 'Mandatory', 'Description']
W = [45, 190, 150, 100, 700]


def screen(title, images, rows):
    """Bảng mô tả màn hình: cột ảnh bên trái (1 ô), bảng field bên phải."""
    ui = ''.join(str(img(n)) for n in images)
    body = ''.join(rows)
    return (f'<h3>{anchors(title)}</h3>'
            '<table class="relative-table wrapped"><colgroup><col style="width: 300px;" /><col style="width: 1185px;" /></colgroup>'
            f'<tbody><tr>{th("UI")}{th("Mô tả")}</tr><tr>'
            f'<td style="text-align: left;vertical-align: top;"><div class="content-wrapper">{ui}</div></td>'
            '<td style="text-align: left;vertical-align: top;"><div class="content-wrapper">'
            + table(HEAD, [body], widths=W) + '</div></td></tr></tbody></table>')


def f(n, field, comp, mand, desc, hl=False):
    return row([str(n), field, comp, mand, desc], hl)


# ----------------------------------------------------------------- Đầu trang
def reference():
    return '<h1>Reference</h1>' + table(['Name', 'Link'], [
        row(['Design', Raw('<p><a href="https://rsa-workfield-v2.vercel.app/advances">https://rsa-workfield-v2.vercel.app/advances</a></p>')]),
        row(['Tạo yêu cầu tạm ứng (CMS)', link_page('n. Yêu cầu tạm ứng')]),
        row(['Đề nghị thanh toán (CMS)', link_page('b. Tạo đề nghị thanh toán')]),
    ], widths=[200, 560], width=760)


def permission():
    return '<h1>Permission</h1>' + table(['Vai trò', 'Chức năng', 'Phân quyền dữ liệu'], [
        row(['RSA_ADMIN', 'Xem\nXử lý yêu cầu ("Hoàn thành" / "Từ chối")',
             'Chỉ lấy yêu cầu được giao cho bản thân: rescue_advance_request.advancer_code = username đăng nhập\n'
             '{{Riêng username = hungnq2 và thuytt4 thấy toàn bộ yêu cầu tạm ứng}}']),
    ], widths=[150, 280, 520], width=950)


def overview():
    return ('<h1>Tổng quan</h1>' + blk(
        'Người tạm ứng (vai trò RSA_ADMIN) dùng app VETC Cứu hộ để xử lý các yêu cầu tạm ứng do OSA/ADMIN tạo trên CMS (Chi tiết đơn → Tab Thông tin phí → Mục Tạm ứng).\n'
        'Các bước trên app:\n'
        '- Nhận thông báo "Yêu cầu ứng tiền mới"\n'
        '- Xem chi tiết yêu cầu, copy thông tin chuyển khoản, quét QR chuyển khoản\n'
        '- Chuyển khoản ngoài app (app ngân hàng)\n'
        '- Quay lại app → Ấn "Hoàn thành" và chụp ủy nhiệm chi, hoặc ấn "Từ chối" và chọn lý do') +
        anchors('<h2>[[#trang-thai]]Trạng thái yêu cầu trên app</h2>') + table(['Mã (status)', 'Hiển thị trên app', 'Màu badge', 'Mô tả'], [
            row(['PENDING', '"Chờ xử lý"', 'Vàng', 'Vừa tạo trên CMS, chờ Người tạm ứng xử lý\nĐược phép "Hoàn thành" / "Từ chối"']),
            row(['CONFIRMED', '"Đã tạm ứng"', 'Xanh lá', 'Người tạm ứng đã chuyển tiền và tải ảnh ủy nhiệm chi']),
            row(['REJECTED', '"Từ chối"', 'Đỏ', 'Người tạm ứng từ chối, có lý do']),
            row(['CANCELLED', '"Đã hủy"', 'Xám', 'OSA/ADMIN hủy trên CMS khi còn PENDING\nKhông hiển thị trong Danh sách\nMở từ thông báo cũ → Hiển thị Chi tiết với badge "Đã hủy", không có thao tác']),
        ], widths=[130, 170, 110, 520], width=930) +
        blk('Tên trạng thái giống bảng Danh sách tạm ứng trên CMS (trang "n. Yêu cầu tạm ứng")') +
        '<h2>Danh mục giá trị</h2>' + table(['Trường', 'Giá trị DB', 'Hiển thị trên app'], [
            row(['Loại yêu cầu (purpose), Người hoàn ứng (reimburse_by)', 'CMS lưu mặc định refund_customer, accountant', 'Không hiển thị (CMS không cho chọn)']),
            row(['Lý do từ chối', 'Lưu text vào reject_reason',
                 '"Không đủ số dư để ứng"\n"Sai thông tin thụ hưởng"\n"Yêu cầu trùng hoặc đã ứng"\n"Không thuộc phạm vi được ứng"\n"Lý do khác" (nhập tay)']),
        ], widths=[230, 250, 450], width=930))


def flow():
    return '<h2>Luồng màn hình</h2>' + table(['#', 'Tên màn hình', 'Mở từ'], [
        row(['1', 'Thông báo yêu cầu ứng tiền mới', 'Hệ thống gửi khi OSA/ADMIN tạo yêu cầu trên CMS']),
        row(['2', 'Tài khoản → Menu "Yêu cầu ứng tiền"', 'Tab Tài khoản']),
        row(['3', 'Yêu cầu ứng tiền - Danh sách', 'Menu "Yêu cầu ứng tiền"']),
        row(['4', 'Yêu cầu ứng tiền - Bộ lọc', 'Nút Lọc trên Danh sách']),
        row(['5', 'Chi tiết yêu cầu ứng tiền', 'Danh sách / Thông báo / Popup "Xem yêu cầu"']),
        row(['6', 'Từ chối ứng tiền', 'Nút "Từ chối" trên Chi tiết']),
        row(['7', 'Chụp ủy nhiệm chi', 'Nút "Hoàn thành" trên Chi tiết']),
    ], widths=[45, 330, 450], width=830)


# ----------------------------------------------------------------- Màn hình
def s_notify():
    return screen('[[#thong-bao]]1. Thông báo yêu cầu ứng tiền mới', ['01-thong-bao-popup', '13-muc-thong-bao'], [
        f(1, 'Push notification', 'Notification', 'N/A',
          'Gửi cho Người tạm ứng (advancer_code) ngay khi yêu cầu được tạo trên CMS\n'
          'Bố cục kiểu thông báo iOS, nền mờ, bo góc:\n'
          '- Dòng đầu: Icon ví + tên app "VETC CỨU HỘ", thời gian bên phải ("bây giờ"), nút X đóng\n'
          '- Title: "Yêu cầu ứng tiền mới" (in đậm)\n'
          '- Dòng 2: "{Mã đơn} · {Biển số}"\n'
          '- Dòng 3: "{Người yêu cầu}" bên trái, Số yêu cầu bên phải trong nhãn xanh (VD: "200.000 đ")\n'
          'Ví dụ: "RS12602020002 · 30F-42275" / "Nguyễn Thị Lan · OSA" / "200.000 đ"\n'
          'Push hệ điều hành (app chạy nền): Title "Yêu cầu ứng tiền mới", Body "{Mã đơn} · {Biển số} · {Số yêu cầu}"\n'
          'Thao tác: Ấn → Mở Chi tiết yêu cầu ứng tiền'),
        f(2, 'Popup trong app', 'Dialog', 'N/A',
          'Hiển thị khi user đang mở app và có yêu cầu mới\n'
          'Nội dung:\n'
          '- Kicker: "Thông báo"\n'
          '- Title: "Có yêu cầu ứng tiền mới"\n'
          '- Tóm tắt: "{Mã đơn} · Số yêu cầu {Số tiền}"\n'
          '- Dòng phụ: "{Biển số} · {Người yêu cầu}"\n'
          '- Hint: "Đã thêm vào mục Thông báo."\n'
          'Thao tác:\n'
          '- Ấn "Để sau" hoặc ấn ra ngoài → Đóng popup\n'
          '- Ấn "Xem yêu cầu" → Đóng popup, mở Chi tiết yêu cầu ứng tiền'),
        f(3, 'Mục Thông báo', 'List item', 'N/A',
          'Thêm 1 dòng vào tab Thông báo, trạng thái chưa đọc\n'
          'Title: "Yêu cầu ứng tiền mới"\n'
          'Body: "{Mã đơn} · Số yêu cầu {Số tiền}. {Người yêu cầu} vừa gửi yêu cầu."\n'
          'Thời gian: Giờ tạo yêu cầu (HH:mm), quá ngày hiển thị "Hôm qua" / ngày\n'
          'Thao tác: Ấn → Đánh dấu đã đọc, mở Chi tiết yêu cầu ứng tiền'),
        f(4, '[[#thong-bao-sua]]Thông báo yêu cầu đã được chỉnh sửa', 'Notification\nList item', 'N/A',
          'Gửi cho Người tạm ứng mỗi khi OSA/ADMIN lưu chỉnh sửa trên CMS (yêu cầu PENDING hoặc CONFIRMED)\n'
          'Title: "Yêu cầu ứng tiền đã được chỉnh sửa"\n'
          'Body:\n'
          '- PENDING, có đổi số tiền → "{Mã đơn} · Số yêu cầu {Số cũ} → {Số mới}. Kiểm tra lại trước khi chuyển khoản."\n'
          '- PENDING, chỉ đổi thông tin khác → "{Mã đơn} · Thông tin yêu cầu đã được cập nhật. Kiểm tra lại trước khi chuyển khoản."\n'
          '- CONFIRMED, có đổi số tiền → "{Mã đơn} · Số thực chi {Số cũ} → {Số mới}. Kiểm tra lại với ủy nhiệm chi."\n'
          '- CONFIRMED, chỉ đổi thông tin khác → "{Mã đơn} · Thông tin yêu cầu đã được cập nhật. Kiểm tra lại với ủy nhiệm chi."\n'
          'Gửi push và thêm 1 dòng chưa đọc vào mục Thông báo\n'
          'Thao tác: Ấn → Mở Chi tiết yêu cầu ứng tiền', True),
    ])


def s_account():
    return screen('2. Tài khoản - Menu Yêu cầu ứng tiền', ['02-tai-khoan'], [
        f(1, 'Menu "Yêu cầu ứng tiền"', 'List row', 'N/A',
          'Icon ví, nằm sau menu "Quản lý nhân sự"\n'
          'Chỉ hiển thị với RSA_ADMIN\n'
          'Thao tác: Ấn → Mở Danh sách yêu cầu ứng tiền'),
    ])


def s_list():
    return screen('[[#danh-sach]]3. Yêu cầu ứng tiền - Danh sách', ['03-danh-sach', '05-danh-sach-da-loc'], [
        f(1, 'Header', 'Text\nButton', 'N/A',
          'Title: "Yêu cầu ứng tiền"\n'
          'Button Back: Ấn → Quay lại màn hình Tài khoản'),
        f(2, 'Nút Lọc', 'Button', 'N/A',
          'Ấn → Mở bottom sheet "Lọc yêu cầu"\n'
          'Khi đang áp dụng bộ lọc → Nút chuyển màu xanh và hiển thị badge số tiêu chí'),
        f(3, 'Tab Trạng thái', 'Chips', 'N/A',
          'Chọn 1 giá trị:\n'
          '- "Tất cả" (Mặc định)\n'
          '- "Chờ xử lý": status = PENDING\n'
          '- "Đã tạm ứng": status = CONFIRMED\n'
          '- "Từ chối": status = REJECTED\n'
          'Cuối mỗi chip hiển thị số yêu cầu theo trạng thái, đã áp dụng bộ lọc\n'
          'Tab không tính vào số tiêu chí lọc'),
        f(4, 'Thanh kết quả lọc', 'Line\nButton', 'N/A',
          'Chỉ hiển thị khi đang áp dụng bộ lọc\n'
          'Nội dung: "Đang lọc theo {n} tiêu chí · {m} yêu cầu"\n'
          '- n: Số điều kiện lọc đang chọn (khoảng Thời gian tạo tính là 1)\n'
          '- m: Số yêu cầu đang hiển thị (theo tab đang chọn)\n'
          'Thao tác: Ấn "Xoá lọc" → Bỏ toàn bộ điều kiện lọc, giữ nguyên tab'),
        f(5, 'Danh sách yêu cầu', 'List', 'N/A',
          'Sắp xếp: Thời gian tạo mới nhất lên trên\n'
          'Không hiển thị yêu cầu CANCELLED\n'
          'Mỗi dòng gồm:\n'
          '- Mã đơn cứu hộ + Badge trạng thái\n'
          '- Biển số xe\n'
          '- Người yêu cầu: "{Họ tên} · {Vai trò}"\n'
          '- "Chủ tài khoản · {Tên chủ tài khoản}"\n'
          '- Thời gian yêu cầu (dd/MM/yyyy HH:mm)\n'
          '- Số yêu cầu, màu xanh, định dạng "200.000 đ"\n'
          'Thao tác: Ấn 1 dòng → Mở Chi tiết yêu cầu ứng tiền'),
        f(6, 'Trạng thái trống', 'Text', 'N/A',
          'Chưa có yêu cầu → "Chưa có yêu cầu ứng tiền."\n'
          'Đang lọc nhưng không có kết quả → "Không tìm thấy yêu cầu phù hợp."'),
    ])


def s_filter():
    return screen('[[#bo-loc]]4. Yêu cầu ứng tiền - Bộ lọc', ['04-bo-loc'], [
        f(1, 'Header', 'Text\nButton', 'N/A',
          'Title: "Lọc yêu cầu"\n'
          'Button X: Ấn → Đóng bottom sheet, không áp dụng thay đổi'),
        f(2, 'Thời gian tạo', 'Date Picker (Từ / Đến)', 'N',
          'Lọc theo ngày tạo yêu cầu (created_at)\n'
          'Mặc định: Trống\n'
          'Từ → Tính từ 00:00:00, Đến → Tính đến 23:59:59\n'
          'Cho phép chỉ nhập 1 trong 2'),
        f(3, 'Mã đơn hàng', 'Search field', 'N',
          'Placeholder: "Mã đơn hàng"\n'
          'Tìm kiếm like, không phân biệt hoa thường, trim khoảng trắng'),
        f(4, 'Người yêu cầu', 'Single Droplist (có tìm kiếm)', 'N',
          'Danh sách: Người tạo của các yêu cầu user được xem, hiển thị "{Họ tên} · {Vai trò}"\n'
          'Mặc định: "Tất cả"\n'
          'Sheet chọn: Title "Chọn người yêu cầu", placeholder tìm kiếm "Tìm người yêu cầu"'),
        f(5, 'Nút Xoá bộ lọc', 'Button', 'N/A',
          'Ấn → Bỏ toàn bộ điều kiện, đóng bottom sheet, tải lại danh sách'),
        f(6, 'Nút Áp dụng', 'Button', 'N/A',
          'Ấn → Lọc danh sách theo điều kiện đã chọn, đóng bottom sheet'),
    ])


def s_detail():
    return screen('[[#chi-tiet]]5. Chi tiết yêu cầu ứng tiền',
                  ['06-chi-tiet-cho-ung', '07-chi-tiet-cho-ung-cuoi', '15-chi-tiet-da-chinh-sua', '11-chi-tiet-thanh-cong', '12-chi-tiet-thanh-cong-cuoi', '16-chi-tiet-dntt-da-duyet', '14-chi-tiet-da-huy'], [
        f(1, 'Header', 'Text\nButton', 'N/A',
          'Title: Mã đơn cứu hộ + Badge trạng thái\n'
          'Subtitle: "{Biển số} · {Thời gian yêu cầu dd/MM/yyyy HH:mm}"\n'
          'Button Back: Ấn → Quay lại Danh sách'),
        group('Mục Yêu cầu', 5),
        f(2, 'Người yêu cầu', 'Text', 'N/A', '"{Họ tên} · {Vai trò}" của người tạo yêu cầu trên CMS'),
        f(3, 'Thời gian yêu cầu', 'Text', 'N/A', 'created_at, định dạng dd/MM/yyyy HH:mm'),
        f(4, 'Thời gian cập nhật', 'Text', 'N/A', 'updated_at, định dạng dd/MM/yyyy HH:mm'),
        group('Mục Chuyển khoản (ấn từng dòng để copy)', 5),
        f(5, 'Tên chủ tài khoản', 'Text + Copy', 'N/A', 'Tên chủ tài khoản nhận tiền (account_holder) do người tạo nhập trên CMS'),
        f(6, 'Nội dung', 'Text + Copy', 'N/A',
          'Nội dung chuyển khoản gợi ý, in đậm: "{Mã đơn} TAM UNG"\n'
          'Ví dụ: "RS12602020002 TAM UNG"'),
        f(7, 'Số yêu cầu', 'Text + Copy', 'N/A',
          'requested_amount, in đậm, định dạng "200.000 đ"\n'
          'Copy: Chỉ copy số, không dấu chấm và không "đ" (VD: 200000)'),
        f(8, 'Thao tác copy', 'N/A', 'N/A',
          'Ấn vào dòng → Copy giá trị vào clipboard\n'
          'Icon copy đổi thành dấu tích trong 1,2 giây rồi trở lại'),
        group('Mục Ghi chú và chứng từ', 5),
        f(9, 'Ghi chú', 'Text', 'N/A', 'Ghi chú người tạo nhập trên CMS\nKhông có → Hiển thị "—"'),
        f(10, 'QR chuyển khoản', 'Image', 'N/A',
          'Ảnh QR tải lên ở CMS, dùng để lấy ngân hàng và số tài khoản nhận tiền\n'
          'Không có ảnh → Ẩn\n'
          'Ấn ảnh → Xem toàn màn hình, ấn bất kỳ để đóng'),
        f(11, 'CCCD', 'Image (2 ảnh)', 'N/A',
          'Ảnh CCCD mặt trước, mặt sau tải lên ở CMS (nếu có)\n'
          'Không có ảnh nào → Ẩn mục\n'
          'Ấn ảnh → Xem toàn màn hình'),
        group('Mục Kết quả (theo trạng thái)', 5),
        f('11a', '[[#canh-bao-sua]]Yêu cầu đã được chỉnh sửa', 'Section (cảnh báo)', 'N/A',
          'Chỉ hiển thị khi yêu cầu được sửa trên CMS ở chính trạng thái hiện tại (PENDING hoặc CONFIRMED)\n'
          'Sửa lúc PENDING, sau đó đã Hoàn thành → Không hiển thị nữa\n'
          'Vị trí: Trên cùng, trước mục Yêu cầu\n'
          'Nội dung:\n'
          '- PENDING → "Số yêu cầu: {Số cũ} → {Số mới}. Cập nhật lúc {Thời gian}. Kiểm tra lại trước khi chuyển khoản."\n'
          '- CONFIRMED → "Số thực chi: {Số cũ} → {Số mới}. Cập nhật lúc {Thời gian}. Kiểm tra lại với ủy nhiệm chi."\n'
          '- Lần sửa gần nhất không đổi số tiền → Bỏ câu đầu', True),
        f(12, 'Đã tạm ứng', 'Section', 'N/A',
          'Chỉ hiển thị khi CONFIRMED\n'
          'Nội dung:\n'
          '- Số thực chi (actual_amount)\n'
          '- Ủy nhiệm chi: Ảnh đã tải, ấn để xem toàn màn hình'),
        f('12a', '[[#doi-anh]]Nút Đổi ảnh', 'Button', 'N/A',
          'Dùng khi Người tạm ứng tải nhầm ảnh ủy nhiệm chi\n'
          'Chỉ hiển thị khi CONFIRMED và Đề nghị thanh toán của đơn chưa duyệt:\n'
          '- Chưa tạo, Nháp, Chờ phê duyệt, Từ chối → Hiển thị nút\n'
          '- Đã duyệt (Chờ thanh toán, Đã thanh toán) → Ẩn nút, hiển thị "Đề nghị thanh toán đã duyệt, không thể đổi ủy nhiệm chi."\n'
          'Ấn → Mở màn hình Chụp ủy nhiệm chi\n'
          'Không sửa Số thực chi trên app. Sai số tiền → Liên hệ OSA/ADMIN sửa trên CMS', True),
        f(13, 'Lý do từ chối', 'Section', 'N/A',
          'Chỉ hiển thị khi REJECTED\n'
          'Nội dung: reject_reason'),
        f(14, 'Đã hủy', 'Section', 'N/A',
          'Chỉ hiển thị khi CANCELLED (mở từ thông báo cũ)\n'
          'Nội dung: "Người tạo đã hủy yêu cầu trên CMS."'),
        group('Footer', 5),
        f(15, 'Nút Từ chối', 'Button', 'N/A',
          'Chỉ hiển thị khi PENDING\n'
          'Ấn → Mở bottom sheet "Lý do từ chối"'),
        f(16, 'Nút Hoàn thành', 'Button', 'N/A',
          'Chỉ hiển thị khi PENDING\n'
          'Ấn → Mở màn hình Chụp ủy nhiệm chi'),
    ])


def s_reject():
    return screen('[[#tu-choi]]6. Từ chối ứng tiền', ['08-tu-choi', '09-tu-choi-ly-do-khac'], [
        f(1, 'Header', 'Text\nButton', 'N/A',
          'Title: "Lý do từ chối"\n'
          'Button X: Ấn → Đóng bottom sheet, giữ nguyên trạng thái'),
        f(2, 'Lý do', 'Radio list', 'Y',
          'Chọn 1 trong các giá trị:\n'
          '- "Không đủ số dư để ứng"\n'
          '- "Sai thông tin thụ hưởng"\n'
          '- "Yêu cầu trùng hoặc đã ứng"\n'
          '- "Không thuộc phạm vi được ứng"\n'
          '- "Lý do khác"\n'
          'Mặc định: Không chọn'),
        f(3, 'Nhập lý do', 'Textarea', 'Y (khi chọn "Lý do khác")',
          'Chỉ hiển thị khi chọn "Lý do khác"\n'
          'Placeholder: "Nhập lý do..."\n'
          'Trim khoảng trắng, không được để trống'),
        f(4, 'Nút Xác nhận', 'Button', 'N/A',
          'Disable khi chưa chọn lý do, hoặc chọn "Lý do khác" mà chưa nhập\n'
          'Ấn →\n'
          '- Cập nhật yêu cầu: status = REJECTED, reject_reason = lý do đã chọn / đã nhập\n'
          '- Đóng bottom sheet, Chi tiết hiển thị badge "Từ chối" và mục Lý do từ chối\n'
          '- Ẩn nút "Từ chối" / "Hoàn thành"'),
    ])


def s_proof():
    return anchors('<h3>[[#chup-unc]]7. Chụp ủy nhiệm chi</h3>') + table(HEAD, [
        f(1, 'Header', 'Text\nButton', 'N/A',
          'Title: "Ủy nhiệm chi"\n'
          'Tiến độ: "1/1"\n'
          'Hint: "Chụp ủy nhiệm chi hoặc chọn ảnh từ thư viện"\n'
          'Button X: Ấn → Quay lại Chi tiết, không thay đổi trạng thái'),
        f(2, 'Camera', 'Camera', 'Y',
          'Giống màn chụp ảnh cứu hộ, khung hướng dẫn dạng biên lai\n'
          'Cho phép chụp mới hoặc chọn ảnh từ thư viện\n'
          'Chưa cấp quyền camera → Hiển thị thông báo kiểm tra quyền truy cập camera, nút "Đóng"'),
        f(3, 'Xác nhận ảnh', 'Button', 'N/A',
          'Sau khi chụp / chọn ảnh → Xác nhận\n'
          'Hệ thống:\n'
          '- Upload ảnh → Lưu proof_file_id\n'
          '- Cập nhật status = CONFIRMED, actual_amount = requested_amount\n'
          '- Quay lại Chi tiết: Badge "Đã tạm ứng", hiển thị mục "Đã tạm ứng"'),
        f(4, 'Điều kiện mở', 'N/A', 'N/A',
          'Mở được khi:\n'
          '- PENDING (từ nút "Hoàn thành")\n'
          '- CONFIRMED và Đề nghị thanh toán của đơn chưa duyệt (từ nút "Đổi ảnh")\n'
          'Trường hợp khác → Quay về Danh sách', True),
        f(5, 'Xác nhận khi Đổi ảnh', 'Button', 'N/A',
          'Upload ảnh mới → Thay proof_file_id\n'
          'Giữ nguyên status = CONFIRMED và actual_amount\n'
          'Đề nghị thanh toán được duyệt trong lúc đang chụp → Không lưu, hiển thị "Đề nghị thanh toán đã duyệt, không thể đổi ủy nhiệm chi."\n'
          'Quay lại Chi tiết, hiển thị ảnh mới', True),
        f(6, '[[#chan-du-lieu-cu]]Yêu cầu bị sửa trong lúc xử lý', 'Message', 'N/A',
          'OSA/ADMIN sửa yêu cầu sau khi app đã tải Chi tiết → Không cho hoàn thành\n'
          'Message: "Yêu cầu vừa được chỉnh sửa. Vui lòng kiểm tra lại số tiền và thông tin chuyển khoản."\n'
          'Quay lại Chi tiết với dữ liệu mới, trạng thái vẫn "Chờ xử lý"\n'
          'Đã lỡ chuyển theo số cũ → Liên hệ OSA/ADMIN sửa lại Số tiền đúng số đã chuyển, sau đó mới "Hoàn thành"', True),
    ], widths=W)


# ----------------------------------------------------------------- Logic dữ liệu
SQL_LIST = """
-- Danh sách yêu cầu ứng tiền của user đăng nhập
-- :username, :is_super (true khi username in ('hungnq2','thuytt4'))
-- Bộ lọc: :from_date, :to_date, :order_code, :requester, :status (tab)
select r.id,
       ro2.rescue_order_code              as order_code,
       ro2.plate,
       r.account_holder,
       r.requested_amount,
       r.actual_amount,
       r.status,
       r.created_at,
       r.updated_at,
       r.created_by,
       s.full_name                        as requester_name,
       s.role                             as requester_role
from rescue_advance_request r
join rescue_order_v2 ro2 on ro2.id = r.rescue_order_v2_id
left join staff s        on s.username = r.created_by
where r.status <> 'CANCELLED'
  and (:is_super or r.advancer_code = :username)
  and (:from_date  is null or r.created_at >= :from_date::date)
  and (:to_date    is null or r.created_at <  :to_date::date + interval '1 day')
  and (:order_code is null or ro2.rescue_order_code ilike '%' || trim(:order_code) || '%')
  and (:requester    is null or r.created_by   = :requester)
  and (:status       is null or r.status       = :status)
order by r.created_at desc;
"""

SQL_COUNT = """
-- Số đếm trên tab Trạng thái (cùng điều kiện lọc, bỏ điều kiện :status)
select count(*)                                       as total,
       count(*) filter (where r.status = 'PENDING')   as pending,
       count(*) filter (where r.status = 'CONFIRMED') as confirmed,
       count(*) filter (where r.status = 'REJECTED')  as rejected
from rescue_advance_request r
join rescue_order_v2 ro2 on ro2.id = r.rescue_order_v2_id
where r.status <> 'CANCELLED'
  and (:is_super or r.advancer_code = :username);
  -- + các điều kiện bộ lọc như SQL danh sách
"""

SQL_DETAIL = """
select r.*,
       ro2.rescue_order_code as order_code,
       ro2.plate,
       s.full_name           as requester_name,
       s.role                as requester_role,
       fq.url  as qr_url,
       ff.url  as id_card_front_url,
       fb.url  as id_card_back_url,
       fp.url  as proof_url
from rescue_advance_request r
join rescue_order_v2 ro2 on ro2.id = r.rescue_order_v2_id
left join staff s on s.username = r.created_by
left join file fq on fq.id = r.qr_file_id
left join file ff on ff.id = r.id_card_front_file_id
left join file fb on fb.id = r.id_card_back_file_id
left join file fp on fp.id = r.proof_file_id
where r.id = :id
  and (:is_super or r.advancer_code = :username);
-- Cho phép mở cả yêu cầu CANCELLED (từ thông báo cũ) để hiển thị "Đã hủy"
"""

SQL_CONFIRM = """
-- Hoàn thành: chỉ cập nhật khi còn PENDING (chặn trường hợp OSA vừa hủy)
-- và dữ liệu app đang xem là mới nhất (chặn trường hợp OSA vừa sửa)
-- :seen_updated_at = updated_at app nhận được khi tải Chi tiết
update rescue_advance_request
set status        = 'CONFIRMED',
    actual_amount = requested_amount,
    proof_file_id = :proof_file_id,
    updated_by    = :username,
    updated_at    = now()
where id = :id
  and status = 'PENDING'
  and updated_at = :seen_updated_at
  and (:is_super or advancer_code = :username);
-- 0 dòng:
--   Không còn PENDING → Trả lỗi "Yêu cầu đã được xử lý hoặc đã hủy"
--   Còn PENDING       → Trả lỗi "Yêu cầu vừa được chỉnh sửa. Vui lòng kiểm tra lại số tiền và thông tin chuyển khoản."
"""

SQL_REPLACE_PROOF = """
-- Đổi ảnh ủy nhiệm chi: Chỉ khi ĐNTT mới nhất của đơn chưa duyệt
-- order_payment_request.status: 2 = Chờ thanh toán, 3 = Đã thanh toán (đều là đã duyệt)
update rescue_advance_request r
set proof_file_id = :proof_file_id,
    updated_by    = :username,
    updated_at    = now()
where id = :id
  and status = 'CONFIRMED'
  and (:is_super or advancer_code = :username)
  and coalesce((
    select opr.status
    from order_payment_request opr
    where opr.rescue_order_v2_id = r.rescue_order_v2_id
    order by opr.created_at desc, opr.id desc
    limit 1
  ), -1) not in (2, 3);
-- 0 dòng do ĐNTT đã duyệt → Trả lỗi "Đề nghị thanh toán đã duyệt, không thể đổi ủy nhiệm chi."
"""

SQL_REJECT = """
update rescue_advance_request
set status        = 'REJECTED',
    reject_reason = trim(:reject_reason),
    updated_by    = :username,
    updated_at    = now()
where id = :id
  and status = 'PENDING'
  and (:is_super or advancer_code = :username);
-- 0 dòng → Trả lỗi "Yêu cầu đã được xử lý hoặc đã hủy"
"""


def data_logic():
    return (anchors('<h1>[[#logic]]Logic dữ liệu</h1>') + table(['#', 'Chức năng', 'Logic', 'Bảng / Trường'], [
        row(['1', 'Danh sách + Bộ lọc', [
            'Nguồn: rescue_advance_request, join rescue_order_v2 lấy mã đơn và biển số, join staff lấy tên người yêu cầu\n'
            'Phân quyền: advancer_code = username đăng nhập (trừ hungnq2, thuytt4)\n'
            'Không lấy CANCELLED', code('sql', SQL_LIST)],
             'rescue_advance_request\nrescue_order_v2.rescue_order_code, plate\nstaff.username, full_name, role']),
        row(['2', 'Số đếm tab Trạng thái', ['Đếm theo status, cùng điều kiện lọc', code('sql', SQL_COUNT)], 'rescue_advance_request.status']),
        row(['3', 'Danh sách Người yêu cầu (bộ lọc)', 'Distinct created_by của các yêu cầu user được xem (không lấy CANCELLED)\nHiển thị theo staff.full_name, staff.role',
             'rescue_advance_request.created_by\nstaff']),
        row(['4', 'Chi tiết', ['Ảnh lấy theo các cột file id', code('sql', SQL_DETAIL)],
             'rescue_advance_request\nfile']),
        row(['5', 'Nội dung chuyển khoản', 'Ghép chuỗi, không lưu DB: "{rescue_order_code} TAM UNG"', 'rescue_order_v2.rescue_order_code']),
        row(['6', 'Hoàn thành', ['Upload ảnh ủy nhiệm chi trước → Lấy proof_file_id\nSau đó cập nhật trạng thái', code('sql', SQL_CONFIRM)],
             'rescue_advance_request.status, actual_amount, proof_file_id, updated_by, updated_at'], hl=True),
        row(['7', 'Từ chối', code('sql', SQL_REJECT), 'rescue_advance_request.status, reject_reason, updated_by, updated_at']),
        row(['8', 'Gửi thông báo', 'Khi tạo yêu cầu trên CMS (status = PENDING):\n'
             '- Người nhận: staff có username = advancer_code\n'
             '- Gửi push + lưu vào mục Thông báo của app, gắn id yêu cầu để mở Chi tiết\n'
             '- Nội dung: Xem màn hình 1',
             'rescue_advance_request.advancer_code\nnotification_*']),
        row(['9', 'Ảnh hưởng tới luồng khác', 'Sau khi CONFIRMED:\n'
             '- Số dư người tạm ứng giảm theo actual_amount (xem trang "n. Yêu cầu tạm ứng")\n'
             '- Khoản có reimburse_by = accountant được auto fill vào mục Người tạm ứng khi tạo Đề nghị thanh toán\n'
             'Còn yêu cầu PENDING trên đơn → Chặn tạo Đề nghị thanh toán',
             'rescue_advance_request']),
        row(['10', 'Đổi ảnh ủy nhiệm chi', ['Upload ảnh mới trước → Lấy proof_file_id\nẢnh cũ giữ lại trên S3 để tra cứu\nGhi lịch sử: Người đổi, thời gian, file cũ, file mới\nĐNTT đọc ảnh từ proof_file_id → Ảnh mới tự hiển thị trên ĐNTT chưa duyệt', code('sql', SQL_REPLACE_PROOF)],
             'rescue_advance_request.proof_file_id, updated_by, updated_at\norder_payment_request.status\naction_audit, action_audit_detail'], hl=True),
        row(['11', 'Yêu cầu đã được chỉnh sửa', 'Nguồn: Lần chỉnh sửa gần nhất của yêu cầu trong lịch sử chỉnh sửa, lấy thời gian, số tiền cũ và trạng thái lúc sửa\nLuồng chỉnh sửa: Xem trang "n. Yêu cầu tạm ứng"',
             'action_audit, action_audit_detail'], hl=True),
    ], widths=[40, 200, 760, 300]))


def questions():
    return (anchors('<h1>[[#cau-hoi]]Câu hỏi cần xác nhận</h1>') + table(['#', 'Nội dung', 'Đề xuất'], [
        row(['1', '{{Khi Từ chối / Hoàn thành có gửi thông báo lại cho người tạo (OSA/ADMIN) trên CMS không?}}',
             '{{Có, gửi thông báo CMS cho created_by}}']),
        row(['2', '{{Số thực chi luôn bằng số yêu cầu, hay cho Người tạm ứng sửa (≤ số yêu cầu) khi Hoàn thành?}}',
             '{{Giữ như UI hiện tại: actual_amount = requested_amount}}']),
        row(['3', '{{Nội dung chuyển khoản gợi ý dùng "{Mã đơn} TAM UNG" có phù hợp với đối soát của Kế toán không?}}',
             '{{Giữ "{Mã đơn} TAM UNG"}}']),
    ], widths=[40, 560, 500]))


def page():
    return ''.join([
        revision([
            ('2026-11-26', 'v.1', 'Khởi tạo tài liệu', False),
            ('2026-12-03', 'v.2', 'Viết lại theo UI mới của app, đồng nhất với CMS Admin:\n- [[>trang-thai::Trường thông tin và tên trạng thái giống form/bảng Tạm ứng trên CMS]]\n- [[>thong-bao::Thông báo]], [[>danh-sach::Danh sách]], [[>bo-loc::Bộ lọc]], [[>chi-tiet::Chi tiết]], [[>tu-choi::Từ chối]], [[>chup-unc::Chụp ủy nhiệm chi]]\n- Bổ sung [[>logic::Logic dữ liệu]] và [[>cau-hoi::Câu hỏi cần xác nhận]]', False),
            ('2026-12-21', 'v.3', 'Bổ sung luồng chỉnh sửa yêu cầu tạm ứng:\n- [[>thong-bao-sua::Thông báo]] và [[>canh-bao-sua::cảnh báo]] khi OSA/ADMIN sửa yêu cầu trên CMS\n- [[>chan-du-lieu-cu::Chặn "Hoàn thành" khi dữ liệu trên app đã cũ]]\n- [[>doi-anh::Cho phép đổi ảnh ủy nhiệm chi tải nhầm]]\nPhần mới được bôi vàng', True),
            ('2026-12-21', 'v.4', '[[>doi-anh::Đổi ảnh ủy nhiệm chi: Khóa khi Đề nghị thanh toán của đơn đã duyệt (Chờ thanh toán, Đã thanh toán)]]', True),
            ('2026-12-22', 'v.5', 'OSA/ADMIN sửa được cả yêu cầu Đã tạm ứng trên CMS:\n- Bổ sung [[>thong-bao-sua::thông báo]] và [[>canh-bao-sua::cảnh báo]] cho trường hợp Đã tạm ứng', True),
            ('2026-12-22', 'v.6', 'Gắn link trong Revision History: Ấn vào nội dung thay đổi → Tự cuộn xuống đúng mục', True),
        ]),
        reference(),
        permission(),
        overview(),
        '<h1>Screen Description</h1>',
        flow(),
        '<h2>Mô tả màn hình</h2>',
        s_notify(), s_account(), s_list(), s_filter(), s_detail(), s_reject(), s_proof(),
        data_logic(),
        questions(),
    ])


if __name__ == '__main__':
    out = os.path.join(HERE, 'quan-ly-ung-tien.storage.xhtml')
    open(out, 'w', encoding='utf-8').write(page())
    print('wrote', out, os.path.getsize(out))
