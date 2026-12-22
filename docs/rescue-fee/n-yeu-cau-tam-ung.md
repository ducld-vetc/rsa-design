# Revision History

| Date time | Version | Created by | Description | Author by |
| --- | --- | --- | --- | --- |
| 2026-12-03 | v.1 | Hung Ngo Quang (HO.RSA) | Khởi tạo tài liệu<br>[[>man-hinh::Bổ sung chức năng Yêu cầu tạm ứng trên màn hình Chi tiết đơn cứu hộ]] | Hung Ngo Quang (HO.RSA) |
| 2026-12-03 | v.2 | Hung Ngo Quang (HO.RSA) | [[>so-do-luong::Cập nhật luồng xử lý]]<br>[[>cau-hinh::Bổ sung Cấu hình người tạm ứng]] | Hung Ngo Quang (HO.RSA) |
| 2026-12-03 | v.3 | Hung Ngo Quang (HO.RSA) | Trình bày lại: Xuống dòng theo từng ý, dạng list dùng dot point | Hung Ngo Quang (HO.RSA) |
| 2026-12-03 | v.4 | Hung Ngo Quang (HO.RSA) | Giới hạn phạm vi: Chỉ mô tả bước tạo Yêu cầu tạm ứng trên CMS Admin<br>[[>cau-hinh::Cấu hình người tạm ứng chuyển sang app_param (không có giao diện)]]<br>[[>so-du::Bổ sung cách tính Số dư người tạm ứng]] | Hung Ngo Quang (HO.RSA) |
| 2026-12-03 | v.5 | Hung Ngo Quang (HO.RSA) | [[>trang-thai::Giá trị Trạng thái viết hoa (PENDING, CONFIRMED, REJECTED, CANCELLED)]]<br>Dùng font mặc định cho text thường, font code chỉ cho câu lệnh SQL<br>[[>so-do-luong::Business Flow: Thay bảng bằng placeholder để đính kèm sơ đồ luồng]] | Hung Ngo Quang (HO.RSA) |
| 2026-12-03 | v.6 | Hung Ngo Quang (HO.RSA) | [[>validate::Bỏ hạn mức của đơn: Không giới hạn số tiền tạm ứng]]<br>[[>du-lieu::Đổi order_id → rescue_order_v2_id]]<br>[[>luu-file::Bổ sung logic lưu trữ file QR chuyển khoản, CCCD 2 mặt]] | Hung Ngo Quang (HO.RSA) |
| 2026-12-03 | v.7 | Hung Ngo Quang (HO.RSA) | [[>du-lieu::Đổi tên cột: cccd_front_file_id → id_card_front_file_id, cccd_back_file_id → id_card_back_file_id]] | Hung Ngo Quang (HO.RSA) |
| 2026-12-03 | v.8 | Hung Ngo Quang (HO.RSA) | [[>so-do-luong::Bổ sung sơ đồ Business Flow (4 bước)]] | Hung Ngo Quang (HO.RSA) |
| 2026-12-03 | v.9 | Hung Ngo Quang (HO.RSA) | [[>so-du::Cách tính số dư: Bổ sung query cho Số tiền cấu hình, Số tiền tạm ứng chưa được thanh toán, Số dư và ví dụ kiểm tra]]<br>[[>luu-file::Lưu trữ file đính kèm: Rút gọn]] | Hung Ngo Quang (HO.RSA) |
| !HL 2026-12-21 | v.10 | Hung Ngo Quang (HO.RSA) | Bổ sung luồng chỉnh sửa yêu cầu tạm ứng khi nhập sai tiền hoặc tải sai ảnh:<br>- [[>nut-sua::Nút Sửa trên bảng Danh sách]]<br>- [[>form-sua::Form Chỉnh sửa]]<br>- [[>nut-xoa-anh::Nút Xóa ảnh]]<br>- [[>luong-sua::Mục Luồng chỉnh sửa yêu cầu tạm ứng]]<br>Phần mới được bôi vàng | Hung Ngo Quang (HO.RSA) |
| !HL 2026-12-21 | v.11 | Hung Ngo Quang (HO.RSA) | [[>sua-da-tam-ung::Ủy nhiệm chi: Không đổi được ảnh khi Đề nghị thanh toán đã duyệt]] | Hung Ngo Quang (HO.RSA) |
| !HL 2026-12-22 | v.12 | Hung Ngo Quang (HO.RSA) | [[>sua-da-tam-ung::Cho phép chỉnh sửa cả yêu cầu Đã tạm ứng (CONFIRMED) khi đơn chưa khóa]]:<br>- [[>sua-so-tien::Số thực chi đổi theo số tiền mới]]<br>- [[>sua-unc::Đổi được ảnh ủy nhiệm chi trên CMS]] |
| !HL 2026-12-22 | v.13 | Hung Ngo Quang (HO.RSA) | Gắn link trong Revision History: Ấn vào nội dung thay đổi → Tự cuộn xuống đúng mục | Hung Ngo Quang (HO.RSA) | Hung Ngo Quang (HO.RSA) |

# Reference

| File name | Link |
| --- | --- |
| Tài liệu tổng | <https://docs.vetc.com.vn/x/bSpJAw> |
| Đề nghị thanh toán | <https://docs.vetc.com.vn/pages/viewpage.action?pageId=78415244> |
| Prototype CMS Admin | rsa-design:<br>- shared/AdvanceRequestSection.tsx |

# Mô tả chung

Cho phép OSA/ADMIN tạo **Yêu cầu ứng tiền** trên đơn cứu hộ khi cần chi tiền trước khi chốt thanh toán (VD: Hoàn tiền cho khách).

Tài liệu này mô tả bước tạo, chỉnh sửa và hủy yêu cầu trên CMS Admin.

Các bước xử lý tiếp theo (Người tạm ứng xử lý trên app VETC Cứu hộ, Đề nghị thanh toán, Duyệt đề nghị thanh toán) được mô tả ở tài liệu riêng.

- Vị trí: Chi tiết đơn cứu hộ → Tab **Thông tin phí** → Mục **Tạm ứng** (dưới bảng phí dịch vụ)
- Actor: OSA / ADMIN
- Đơn đã tạo Đề nghị thanh toán → Khóa chức năng tạm ứng trên đơn (không tạo mới, không chỉnh sửa, không hủy)

# [[#so-do-luong]]Business Flow

!image:advance-request-flow.png

# [[#trang-thai]]Trạng thái yêu cầu tạm ứng

| Mã | Hiển thị | Màu badge | Mô tả |
| --- | --- | --- | --- |
| PENDING | Chờ xử lý | Vàng | Vừa tạo, chờ Người tạm ứng xử lý |
| CONFIRMED | Đã tạm ứng | Xanh lá | Người tạm ứng đã chuyển tiền<br>Có ảnh ủy nhiệm chi |
| REJECTED | Từ chối | Đỏ | Người tạm ứng từ chối<br>Hiển thị lý do dưới badge |
| CANCELLED | Đã hủy | Xám | OSA/ADMIN hủy khi đang Chờ xử lý<br>Không hiển thị trong danh sách |

# [[#man-hinh]]Screen Description

| Thông tin | Data Type | Component | Mandatory Field | View Mode | Edit mode | Description |
| --- | --- | --- | --- | --- | --- | --- |
| !! Khối tổng quan |
| Yêu cầu ứng tiền | Number | Read-only text | N/A | Hiển thị | Hiển thị | Tổng requested_amount của các yêu cầu **Chờ xử lý**<br>Format có dấu phẩy ngăn cách (VD: 100,000)<br>Hint màu cam dưới ô:<br>- "{n} yêu cầu đang chờ" → Khi n > 0<br>- "Đã tạo đề nghị thanh toán" → Khi đơn đã khóa |
| Nút Yêu cầu | N/A | Button (toggle) | N/A | Hiển thị | Hiển thị | Ấn → Mở/đóng form tạo yêu cầu ngay bên dưới (không dùng modal)<br>Trạng thái nút:<br>- Form đang mở → Nút viền xanh<br>- Form đóng → Nút nền xanh<br>Disable khi đơn đã tạo Đề nghị thanh toán |
| Đã ứng tiền | Number | Read-only text | N/A | Hiển thị | Hiển thị | Tổng actual_amount của các yêu cầu **Đã tạm ứng**<br>Hiển thị màu xanh dương |
| Nút Danh sách | N/A | Button (toggle) | N/A | Hiển thị | Hiển thị | Ấn → Mở/đóng bảng Danh sách tạm ứng |
| !! Form Tạo yêu cầu tạm ứng (khung riêng, 4 trường/dòng) |
| Người tạm ứng | String | Select (có tìm kiếm) | Yes | N/A | Cho phép chọn | Lấy từ app_param nhóm RESCUE_ADVANCE_USER, status = '1' (xem mục Cấu hình người tạm ứng)<br>Label: "{Họ tên} · Số dư {Số dư}"<br>Số dư: Xem mục Cách tính số dư người tạm ứng<br>Số dư chỉ hiển thị, không dùng để validate Số tiền<br>Mặc định chọn người đầu tiên |
| Tên chủ tài khoản | String | Textbox | Yes | N/A | Cho phép nhập | Tên chủ tài khoản nhận tiền<br>Trim khoảng trắng khi lưu |
| Số tiền | Number | Textbox (số) | Yes | N/A | Cho phép nhập | Chỉ nhận chữ số, tự format dấu phẩy, căn phải<br>Không giới hạn số tiền tối đa |
| Ghi chú | String | Textbox | No | N/A | Cho phép nhập | Nội dung/lý do tạm ứng<br>Hiển thị cho Người tạm ứng trên app |
| QR chuyển khoản | Image (S3) | Upload ảnh | No | N/A | Cho phép upload | Chỉ nhận file ảnh<br>Sau khi tải:<br>- Hiển thị thumbnail, ấn để xem ảnh lớn<br>- Nút đổi thành "Đổi ảnh"<br>Lưu vào qr_file_id |
| CCCD mặt trước | Image (S3) | Upload ảnh | No | N/A | Cho phép upload | Như QR chuyển khoản<br>Lưu vào id_card_front_file_id |
| CCCD mặt sau | Image (S3) | Upload ảnh | No | N/A | Cho phép upload | Như QR chuyển khoản<br>Lưu vào id_card_back_file_id |
| Nút Tạo mới | N/A | Button | N/A | N/A | Hiển thị | Ấn → Validate:<br>- Không hợp lệ → Hiển thị lỗi dưới từng trường, giữ nguyên form<br>- Hợp lệ → Tạo yêu cầu **Chờ xử lý**<br>Sau khi tạo:<br>- Gửi thông báo cho Người tạm ứng<br>- Reset và đóng form<br>- Mở bảng Danh sách |
| !HL [[#nut-xoa-anh]]Nút Xóa ảnh | N/A | Button | N/A | N/A | Hiển thị | Áp dụng cho cả 3 ô ảnh: QR chuyển khoản, CCCD mặt trước, CCCD mặt sau<br>Chỉ hiển thị khi ô đã có ảnh<br>Ấn → Bỏ ảnh khỏi form, chỉ lưu khi ấn "Tạo mới" / "Lưu thay đổi" |
| !! Form Chỉnh sửa yêu cầu tạm ứng (dùng chung khung với form Tạo) |
| !HL [[#form-sua]]Tiêu đề form | String | Text | N/A | N/A | Hiển thị | "Chỉnh sửa yêu cầu tạm ứng"<br>Mở từ nút Sửa trên bảng Danh sách<br>Điền sẵn dữ liệu hiện tại của yêu cầu, gồm cả ảnh đã tải<br>Yêu cầu **Đã tạm ứng** → Hiển thị cảnh báo màu cam dưới tiêu đề: "Yêu cầu đã tạm ứng: Số thực chi sẽ đổi theo Số tiền mới. Kiểm tra Số tiền khớp với ủy nhiệm chi." |
| !HL Người tạm ứng | String | Select | Yes | N/A | Chỉ xem | Không cho đổi<br>Chọn sai người khi **Chờ xử lý** → Hủy yêu cầu và tạo yêu cầu mới |
| !HL Tên chủ tài khoản, Số tiền, Ghi chú | String / Number | Textbox | Như form Tạo | N/A | Cho phép sửa | Validate và message như form Tạo<br>Yêu cầu **Đã tạm ứng**: Sửa Số tiền → Cập nhật cả requested_amount và actual_amount |
| !HL QR chuyển khoản, CCCD mặt trước, CCCD mặt sau | Image (S3) | Upload ảnh | No | N/A | Cho phép sửa | Ấn "Đổi ảnh" → Thay ảnh mới<br>Ấn "Xóa ảnh" → Bỏ ảnh |
| !HL [[#sua-unc]]Ủy nhiệm chi | Image (S3) | Upload ảnh | Yes | N/A | Cho phép sửa | Chỉ hiển thị khi yêu cầu **Đã tạm ứng**<br>Ấn "Đổi ảnh" → Thay ảnh mới<br>Không có nút "Xóa ảnh"<br>Lưu vào proof_file_id |
| !HL Nút Lưu thay đổi | N/A | Button | N/A | N/A | Hiển thị | Disable khi chưa thay đổi gì<br>Ấn → Validate:<br>- Không hợp lệ → Hiển thị lỗi dưới từng trường, giữ nguyên form<br>- Hợp lệ → Cập nhật yêu cầu, giữ nguyên trạng thái (**Chờ xử lý** / **Đã tạm ứng**)<br>Sau khi lưu:<br>- Gửi thông báo cho Người tạm ứng<br>- Đóng form, mở bảng Danh sách<br>- Tổng Yêu cầu ứng tiền, Đã ứng tiền tính lại theo số mới |
| !HL Nút Đóng | N/A | Button | N/A | N/A | Hiển thị | Ấn → Đóng form, không lưu thay đổi |
| !! Bảng Danh sách tạm ứng (không hiển thị yêu cầu Đã hủy) |
| Người tạm ứng | String | Text | N/A | Hiển thị | N/A | Họ tên người tạm ứng |
| Số yêu cầu | Number | Text | N/A | Hiển thị | N/A | requested_amount |
| Số thực chi | Number | Text | N/A | Hiển thị | N/A | actual_amount<br>Chưa xử lý → Hiển thị "—" |
| Trạng thái | Enum | Badge | N/A | Hiển thị | N/A | Theo bảng Trạng thái<br>Từ chối → Hiển thị lý do màu đỏ dưới badge |
| Thời gian yêu cầu | Datetime | Text | N/A | Hiển thị | N/A | created_at<br>Format: dd/MM/yyyy HH:mm |
| Thời gian cập nhật | Datetime | Text | N/A | Hiển thị | N/A | updated_at<br>Trống → Lấy created_at |
| File đính kèm | Image (S3) | Link | N/A | Hiển thị | N/A | Ấn "Xem" → Mở preview ảnh ủy nhiệm chi<br>Không có file → Hiển thị "—" |
| !HL [[#nut-sua]]Nút Sửa | N/A | Button | N/A | Hiển thị | N/A | Chỉ hiển thị khi:<br>- Trạng thái **Chờ xử lý** hoặc **Đã tạm ứng**<br>- Đơn chưa khóa<br>Ấn → Mở form Chỉnh sửa yêu cầu tạm ứng |
| Nút Hủy | N/A | Button | N/A | Hiển thị | N/A | Chỉ hiển thị khi:<br>- Trạng thái **Chờ xử lý**<br>- Đơn chưa khóa<br>Ấn → Trạng thái **Đã hủy** |

# [[#luong-sua]]Luồng chỉnh sửa yêu cầu tạm ứng

Dùng khi OSA/ADMIN nhập sai số tiền, sai tên chủ tài khoản hoặc tải sai ảnh. Không cần hủy và tạo lại.

| Trạng thái | Được chỉnh sửa | Cách xử lý khi sai |
| --- | --- | --- |
| !HL PENDING | Có, khi đơn chưa khóa:<br>- Tên chủ tài khoản, Số tiền, Ghi chú<br>- QR chuyển khoản, CCCD 2 mặt | OSA/ADMIN ấn Sửa trên CMS |
| !HL [[#sua-da-tam-ung]]CONFIRMED | Có, khi đơn chưa khóa:<br>- Các trường như PENDING<br>- Ủy nhiệm chi | OSA/ADMIN ấn Sửa trên CMS<br>Riêng ảnh ủy nhiệm chi: Người tạm ứng cũng tự đổi được, ấn "Đổi ảnh" trên app (xem trang 4.8 Quản lý ứng tiền)<br>Đề nghị thanh toán đã duyệt (Chờ thanh toán, Đã thanh toán) → Không đổi được ảnh nữa |
| !HL REJECTED | Không | Tạo yêu cầu mới |
| !HL CANCELLED | Không | Tạo yêu cầu mới |

Đơn khóa khi Đề nghị thanh toán mới nhất ở trạng thái Chờ phê duyệt (1), Chờ thanh toán (2), Đã thanh toán (3).

Cần sửa số tiền khi đơn đã khóa → Kế toán Từ chối Đề nghị thanh toán → Đơn mở khóa → Sửa yêu cầu → Trình duyệt lại.

[[#sua-so-tien]]Ảnh hưởng khi sửa số tiền của yêu cầu CONFIRMED:

- Số thực chi (actual_amount) = Số tiền mới
- Tổng Đã ứng tiền của đơn và Số dư người tạm ứng tính lại theo actual_amount mới
- Đơn có Đề nghị thanh toán Nháp hoặc Từ chối → Số tiền hoàn ứng đã lưu trên bản ghi cũ không tự đổi, cần kiểm tra và cập nhật lại trước khi Trình duyệt

Các bước xử lý khi ấn Lưu thay đổi:

- BE kiểm tra lại: Yêu cầu còn PENDING / CONFIRMED, chưa bị thay đổi từ lúc mở form, đơn chưa khóa
- Không thỏa mãn → Không lưu, hiển thị "Yêu cầu vừa được cập nhật hoặc đơn đã khóa. Vui lòng tải lại và kiểm tra."
- Thỏa mãn → Cập nhật yêu cầu, ghi lịch sử, gửi thông báo cho Người tạm ứng

```sql
-- :seen_updated_at = updated_at CMS nhận được khi mở form
-- Chặn trường hợp Người tạm ứng vừa Hoàn thành / Từ chối trong lúc OSA đang sửa
update rescue_advance_request r
set account_holder        = trim(:account_holder),
    requested_amount      = :requested_amount,
    actual_amount         = case when status = 'CONFIRMED' then :requested_amount else actual_amount end,
    proof_file_id         = case when status = 'CONFIRMED' then :proof_file_id else proof_file_id end,
    note                  = trim(:note),
    qr_file_id            = :qr_file_id,
    id_card_front_file_id = :id_card_front_file_id,
    id_card_back_file_id  = :id_card_back_file_id,
    updated_by            = :username,
    updated_at            = now()
where id = :id
  and status in ('PENDING', 'CONFIRMED')
  and updated_at = :seen_updated_at
  and coalesce((
    select opr.status
    from order_payment_request opr
    where opr.rescue_order_v2_id = r.rescue_order_v2_id
    order by opr.created_at desc, opr.id desc
    limit 1
  ), -1) not in (1, 2, 3);
-- 0 dòng → Trả lỗi "Yêu cầu vừa được cập nhật hoặc đơn đã khóa. Vui lòng tải lại và kiểm tra."
```

Lịch sử chỉnh sửa:

- Mỗi lần lưu ghi lại: Người sửa, thời gian, giá trị cũ và giá trị mới của từng trường thay đổi
- Ảnh cũ giữ lại trên S3 để tra cứu
- Lưu vào action_audit, action_audit_detail

Thông báo cho Người tạm ứng:

- Title: "Yêu cầu ứng tiền đã được chỉnh sửa"
- PENDING, có đổi số tiền → "{Mã đơn} · Số yêu cầu {Số cũ} → {Số mới}. Kiểm tra lại trước khi chuyển khoản."
- PENDING, chỉ đổi thông tin khác → "{Mã đơn} · Thông tin yêu cầu đã được cập nhật. Kiểm tra lại trước khi chuyển khoản."
- CONFIRMED, có đổi số tiền → "{Mã đơn} · Số thực chi {Số cũ} → {Số mới}. Kiểm tra lại với ủy nhiệm chi."
- CONFIRMED, chỉ đổi thông tin khác → "{Mã đơn} · Thông tin yêu cầu đã được cập nhật. Kiểm tra lại với ủy nhiệm chi."

Chống chi nhầm theo số cũ:

- Người tạm ứng đang mở Chi tiết trên app trong lúc OSA/ADMIN sửa → Khi ấn "Hoàn thành", BE so sánh updated_at app đang giữ với updated_at trong DB
- Khác nhau → Không hoàn thành, app tải lại dữ liệu mới và yêu cầu kiểm tra lại
- Người tạm ứng đã lỡ chuyển theo số cũ → Liên hệ OSA/ADMIN sửa lại Số tiền đúng số đã chuyển, sau đó mới "Hoàn thành"

# [[#cau-hinh]]Cấu hình người tạm ứng (app_param)

Danh sách Người tạm ứng được cấu hình trong bảng app_param, không cần giao diện.

Mỗi người tạm ứng là 1 dòng trong nhóm RESCUE_ADVANCE_USER.

| Cột | Giá trị | Mô tả |
| --- | --- | --- |
| app_group | RESCUE_ADVANCE_USER | Nhóm cấu hình người tạm ứng |
| code | Username tài khoản (VD: annv) | Tài khoản của Người tạm ứng (vai trò ADMIN trên app VETC Cứu hộ)<br>Dùng để:<br>- Lấy họ tên hiển thị từ bảng staff<br>- Gửi thông báo khi có yêu cầu mới<br>Không trùng trong cùng nhóm |
| value | Số tiền (VD: 2500000) | **Số tiền cấu hình**: Hạn mức tạm ứng của người đó<br>Kiểu số nguyên, đơn vị VNĐ, ≥ 0 |
| status | 1 / 0 | - 1 → Hoạt động, hiển thị trong dropdown Người tạm ứng<br>- 0 → Ngưng, không hiển thị trong dropdown<br>Yêu cầu đã tạo trước đó giữ nguyên |

Cách lấy danh sách:

```sql
select * from app_param where app_group = 'RESCUE_ADVANCE_USER' and status = '1'
```

Ví dụ:

| app_group | code | value | status |
| --- | --- | --- | --- |
| RESCUE_ADVANCE_USER | annv | 2500000 | 1 |
| RESCUE_ADVANCE_USER | binhtt | 1800000 | 1 |

# [[#so-du]]Cách tính số dư người tạm ứng

**Số dư** = Số tiền cấu hình − Số tiền tạm ứng chưa được thanh toán

Trong đó:

- :advancer_code = app_param.code của người tạm ứng đang tính
- Đã thanh toán = order_payment_request.status = 3 (PAYMENT_COMPLETED)
- Đề nghị thanh toán gắn với đơn qua order_payment_request.rescue_order_v2_id

**1. Số tiền cấu hình**

Lấy app_param.value của người tạm ứng (chỉ lấy dòng đang hoạt động):

```sql
select cast(ap.value as numeric) as configured_amount
from app_param ap
where ap.app_group = 'RESCUE_ADVANCE_USER'
  and ap.code = :advancer_code
  and ap.status = '1';
```

**2. Số tiền tạm ứng chưa được thanh toán**

Tổng actual_amount của các yêu cầu thỏa mãn:

- Người tạm ứng = :advancer_code
- Trạng thái CONFIRMED (Đã tạm ứng)
- Đơn chưa có Đề nghị thanh toán ở trạng thái Đã thanh toán (gồm cả: chưa tạo ĐNTT, ĐNTT đang chờ duyệt/chờ thanh toán, ĐNTT bị từ chối)

```sql
select coalesce(sum(r.actual_amount), 0) as unpaid_amount
from rescue_advance_request r
where r.advancer_code = :advancer_code
  and r.status = 'CONFIRMED'
  and not exists (
    select 1
    from order_payment_request opr
    where opr.rescue_order_v2_id = r.rescue_order_v2_id
      and opr.status = 3
  );
```

**3. Số dư**

Query gộp, trả về Số dư của toàn bộ người tạm ứng đang hoạt động (dùng cho dropdown Người tạm ứng):

```sql
select ap.code as advancer_code,
       cast(ap.value as numeric) as configured_amount,
       coalesce(u.unpaid_amount, 0) as unpaid_amount,
       cast(ap.value as numeric) - coalesce(u.unpaid_amount, 0) as balance
from app_param ap
left join (
  select r.advancer_code, sum(r.actual_amount) as unpaid_amount
  from rescue_advance_request r
  where r.status = 'CONFIRMED'
    and not exists (
      select 1
      from order_payment_request opr
      where opr.rescue_order_v2_id = r.rescue_order_v2_id
        and opr.status = 3
    )
  group by r.advancer_code
) u on u.advancer_code = ap.code
where ap.app_group = 'RESCUE_ADVANCE_USER'
  and ap.status = '1'
order by ap.code;
```

**Ví dụ kiểm tra**

| Dữ liệu | Giá trị |
| --- | --- |
| Số tiền cấu hình (app_param.value) của annv | 2,500,000 |
| Yêu cầu A · CONFIRMED · 400,000 · Đơn chưa tạo ĐNTT | Tính vào chưa thanh toán |
| Yêu cầu B · CONFIRMED · 300,000 · ĐNTT status = 2 (Chờ thanh toán) | Tính vào chưa thanh toán |
| Yêu cầu C · CONFIRMED · 200,000 · ĐNTT status = 3 (Đã thanh toán) | Không tính |
| Yêu cầu D · PENDING · 500,000 | Không tính (chưa chi tiền) |
| Yêu cầu E · REJECTED / CANCELLED | Không tính |
| **Số tiền tạm ứng chưa được thanh toán** | 400,000 + 300,000 = 700,000 |
| **Số dư** | 2,500,000 − 700,000 = **1,800,000** |

Hiển thị và cập nhật:

- Số dư hiển thị trong dropdown Người tạm ứng: "{Họ tên} · Số dư {Số dư}"
- Số dư chỉ để tham khảo: Không chặn khi Số tiền yêu cầu > Số dư của người tạm ứng
- Số dư có thể âm khi tổng tạm ứng chưa thanh toán vượt Số tiền cấu hình → Hiển thị đúng giá trị âm
- ĐNTT chuyển sang Đã thanh toán (status = 3) → Khoản tạm ứng của đơn không còn tính vào → Số dư tăng lại

# [[#luu-file]]Lưu trữ file đính kèm

Ảnh QR chuyển khoản, CCCD mặt trước, CCCD mặt sau gắn trực tiếp vào 1 rescue_advance_request qua các cột qr_file_id, id_card_front_file_id, id_card_back_file_id (FK bảng file).

# [[#validate]]Validate & Message

| Trường | Điều kiện | Message |
| --- | --- | --- |
| Người tạm ứng | Chưa chọn | Chọn người tạm ứng. |
| Tên chủ tài khoản | Trống | Nhập tên chủ tài khoản. |
| Số tiền | ≤ 0 | Nhập số tiền lớn hơn 0. |
| !HL Lưu thay đổi | Yêu cầu đã thay đổi từ lúc mở form, hoặc đơn đã khóa | Yêu cầu vừa được cập nhật hoặc đơn đã khóa. Vui lòng tải lại và kiểm tra. |

- Lỗi hiển thị màu đỏ dưới trường; viền và label chuyển đỏ
- Sửa trường → Xóa lỗi của trường đó
- Không validate số tiền tối đa (không theo hạn mức của đơn, không theo số dư người tạm ứng)
- BE validate lại trạng thái khóa của đơn trước khi lưu

# [[#du-lieu]]DATA DESCRIPTION

| Table | Description |
| --- | --- |
| rescue_advance_request (mới) | Lưu yêu cầu tạm ứng theo đơn:<br>- id, rescue_order_v2_id (FK rescue_order_v2)<br>- advancer_code (= app_param.code của người tạm ứng)<br>- purpose (mặc định refund_customer)<br>- reimburse_by (mặc định accountant)<br>- requested_amount, actual_amount<br>- status: PENDING / CONFIRMED / REJECTED / CANCELLED<br>- note, reject_reason<br>- qr_file_id, id_card_front_file_id, id_card_back_file_id (FK file)<br>- proof_file_id (FK file, ủy nhiệm chi)<br>- account_holder<br>- created_by, created_at, updated_by, updated_at |
| file | Lưu thông tin file đã upload lên S3<br>Dùng chung với các chức năng khác, không thay đổi cấu trúc |
| app_param | Bổ sung nhóm RESCUE_ADVANCE_USER: Cấu hình người tạm ứng và số tiền cấu hình |
| rescue_order_v2 | Xác định đơn đã tạo Đề nghị thanh toán → Khóa tạm ứng |
| !HL action_audit, action_audit_detail | Lưu lịch sử chỉnh sửa yêu cầu tạm ứng |
