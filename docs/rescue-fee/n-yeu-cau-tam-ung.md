# Revision History

| Date time | Version | Created by | Description | Author by |
| --- | --- | --- | --- | --- |
| 2026-12-03 | v.1 | Hung Ngo Quang (HO.RSA) | Khởi tạo tài liệu<br>Bổ sung chức năng Yêu cầu tạm ứng trên màn hình Chi tiết đơn cứu hộ | Hung Ngo Quang (HO.RSA) |
| 2026-12-03 | v.2 | Hung Ngo Quang (HO.RSA) | Cập nhật luồng xử lý<br>Bổ sung Cấu hình người tạm ứng | Hung Ngo Quang (HO.RSA) |
| 2026-12-03 | v.3 | Hung Ngo Quang (HO.RSA) | Trình bày lại: Xuống dòng theo từng ý, dạng list dùng dot point | Hung Ngo Quang (HO.RSA) |
| 2026-12-03 | v.4 | Hung Ngo Quang (HO.RSA) | Giới hạn phạm vi: Chỉ mô tả bước tạo Yêu cầu tạm ứng trên CMS Admin<br>Cấu hình người tạm ứng chuyển sang app_param (không có giao diện)<br>Bổ sung cách tính Số dư người tạm ứng | Hung Ngo Quang (HO.RSA) |
| 2026-12-03 | v.5 | Hung Ngo Quang (HO.RSA) | Giá trị Trạng thái viết hoa (PENDING, CONFIRMED, REJECTED, CANCELLED)<br>Dùng font mặc định cho text thường, font code chỉ cho câu lệnh SQL<br>Business Flow: Thay bảng bằng placeholder để đính kèm sơ đồ luồng | Hung Ngo Quang (HO.RSA) |
| 2026-12-03 | v.6 | Hung Ngo Quang (HO.RSA) | Bỏ hạn mức của đơn: Không giới hạn số tiền tạm ứng<br>Đổi order_id → rescue_order_v2_id<br>Bổ sung logic lưu trữ file QR chuyển khoản, CCCD 2 mặt | Hung Ngo Quang (HO.RSA) |

# Reference

| File name | Link |
| --- | --- |
| Tài liệu tổng | <https://docs.vetc.com.vn/x/bSpJAw> |
| Đề nghị thanh toán | <https://docs.vetc.com.vn/pages/viewpage.action?pageId=78415244> |
| Prototype CMS Admin | rsa-design:<br>- shared/AdvanceRequestSection.tsx |

# Mô tả chung

Cho phép OSA/ADMIN tạo **Yêu cầu ứng tiền** trên đơn cứu hộ khi cần chi tiền trước khi chốt thanh toán (VD: Hoàn tiền cho khách).

Tài liệu này chỉ mô tả bước tạo yêu cầu trên CMS Admin.

Các bước xử lý tiếp theo (Người tạm ứng xử lý trên app VETC Cứu hộ, Đề nghị thanh toán, Duyệt đề nghị thanh toán) được mô tả ở tài liệu riêng.

- Vị trí: Chi tiết đơn cứu hộ → Tab **Thông tin phí** → Mục **Tạm ứng** (dưới bảng phí dịch vụ)
- Actor: OSA / ADMIN
- Đơn đã tạo Đề nghị thanh toán → Khóa chức năng tạm ứng trên đơn (không tạo mới, không hủy)

# Business Flow

**[Đính kèm sơ đồ luồng]**

# Trạng thái yêu cầu tạm ứng

| Mã | Hiển thị | Màu badge | Mô tả |
| --- | --- | --- | --- |
| PENDING | Chờ xử lý | Vàng | Vừa tạo, chờ Người tạm ứng xử lý |
| CONFIRMED | Đã tạm ứng | Xanh lá | Người tạm ứng đã chuyển tiền<br>Có ảnh ủy nhiệm chi |
| REJECTED | Từ chối | Đỏ | Người tạm ứng từ chối<br>Hiển thị lý do dưới badge |
| CANCELLED | Đã hủy | Xám | OSA/ADMIN hủy khi đang Chờ xử lý<br>Không hiển thị trong danh sách |

# Screen Description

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
| QR chuyển khoản | Image (S3) | Upload ảnh | No | N/A | Cho phép upload | Chỉ nhận file ảnh<br>Sau khi tải:<br>- Hiển thị thumbnail, ấn để xem ảnh lớn<br>- Nút đổi thành "Đổi ảnh"<br>Lưu vào qr_file_id (xem mục Lưu trữ file đính kèm) |
| CCCD mặt trước | Image (S3) | Upload ảnh | No | N/A | Cho phép upload | Như QR chuyển khoản<br>Lưu vào cccd_front_file_id |
| CCCD mặt sau | Image (S3) | Upload ảnh | No | N/A | Cho phép upload | Như QR chuyển khoản<br>Lưu vào cccd_back_file_id |
| Nút Tạo mới | N/A | Button | N/A | N/A | Hiển thị | Ấn → Validate:<br>- Không hợp lệ → Hiển thị lỗi dưới từng trường, giữ nguyên form<br>- Hợp lệ → Tạo yêu cầu **Chờ xử lý**<br>Sau khi tạo:<br>- Gửi thông báo cho Người tạm ứng<br>- Reset và đóng form<br>- Mở bảng Danh sách |
| !! Bảng Danh sách tạm ứng (không hiển thị yêu cầu Đã hủy) |
| Người tạm ứng | String | Text | N/A | Hiển thị | N/A | Họ tên người tạm ứng |
| Số yêu cầu | Number | Text | N/A | Hiển thị | N/A | requested_amount |
| Số thực chi | Number | Text | N/A | Hiển thị | N/A | actual_amount<br>Chưa xử lý → Hiển thị "—" |
| Trạng thái | Enum | Badge | N/A | Hiển thị | N/A | Theo bảng Trạng thái<br>Từ chối → Hiển thị lý do màu đỏ dưới badge |
| Thời gian yêu cầu | Datetime | Text | N/A | Hiển thị | N/A | created_at<br>Format: dd/MM/yyyy HH:mm |
| Thời gian cập nhật | Datetime | Text | N/A | Hiển thị | N/A | updated_at<br>Trống → Lấy created_at |
| File đính kèm | Image (S3) | Link | N/A | Hiển thị | N/A | Ấn "Xem" → Mở preview ảnh ủy nhiệm chi<br>Không có file → Hiển thị "—" |
| Nút Hủy | N/A | Button | N/A | Hiển thị | N/A | Chỉ hiển thị khi:<br>- Trạng thái **Chờ xử lý**<br>- Đơn chưa khóa<br>Ấn → Trạng thái **Đã hủy** |

# Cấu hình người tạm ứng (app_param)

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

# Cách tính số dư người tạm ứng

**Số dư** = Số tiền cấu hình − Số tiền tạm ứng chưa được thanh toán

**Số tiền cấu hình** = app_param.value của người tạm ứng (nhóm RESCUE_ADVANCE_USER)

**Số tiền tạm ứng chưa được thanh toán** = Σ actual_amount của các yêu cầu thỏa mãn:

- Người tạm ứng = Người đang tính
- Trạng thái **Đã tạm ứng**
- Chưa được hoàn ứng (Đề nghị thanh toán chứa khoản tạm ứng chưa được thanh toán)

Hiển thị và cập nhật:

- Số dư hiển thị trong dropdown Người tạm ứng: "{Họ tên} · Số dư {Số dư}"
- Số dư chỉ để tham khảo: Không chặn khi Số tiền yêu cầu > Số dư của người tạm ứng
- Khi Đề nghị thanh toán được thanh toán → Khoản tạm ứng không còn tính vào → Số dư tăng lại

# Lưu trữ file đính kèm

Ảnh QR chuyển khoản và CCCD 2 mặt lưu theo từng yêu cầu tạm ứng, không lưu vào rescue_order_file.

- Lý do: 1 đơn có thể có nhiều yêu cầu tạm ứng, mỗi yêu cầu có bộ ảnh riêng
- Cách làm giống Đề nghị thanh toán: Lưu file_id trực tiếp trên bản ghi sở hữu file

| Trường trên form | Cột lưu | Bắt buộc | Mô tả |
| --- | --- | --- | --- |
| QR chuyển khoản | rescue_advance_request.qr_file_id | No | Ảnh QR tài khoản nhận tiền |
| CCCD mặt trước | rescue_advance_request.cccd_front_file_id | No | Ảnh CCCD mặt trước của người nhận |
| CCCD mặt sau | rescue_advance_request.cccd_back_file_id | No | Ảnh CCCD mặt sau của người nhận |
| Ủy nhiệm chi | rescue_advance_request.proof_file_id | No | Người tạm ứng upload khi xử lý trên app (tài liệu riêng)<br>Khi tạo yêu cầu: Để trống |

Upload ảnh (khi chọn ảnh trên form):

- FE gọi API upload file dùng chung → Lưu ảnh lên S3
- BE INSERT bảng file → Trả về file_id
- FE giữ file_id theo từng ô ảnh, hiển thị thumbnail

Đổi ảnh trước khi Tạo mới:

- Upload ảnh mới → Nhận file_id mới, thay file_id cũ của ô đó
- Chỉ file_id cuối cùng được lưu vào yêu cầu
- File cũ không gắn với yêu cầu nào

Tạo mới:

- Gửi kèm qr_file_id, cccd_front_file_id, cccd_back_file_id (ô nào không có ảnh → null)
- BE kiểm tra file_id tồn tại trong bảng file trước khi lưu
- INSERT rescue_advance_request với các file_id tương ứng

Xem ảnh:

- Lấy thông tin file theo file_id → Hiển thị ảnh từ S3
- App VETC Cứu hộ dùng cùng file_id để hiển thị QR và CCCD cho Người tạm ứng

Hủy yêu cầu:

- Giữ nguyên các file_id trên yêu cầu, không xóa file

# Validate & Message

| Trường | Điều kiện | Message |
| --- | --- | --- |
| Người tạm ứng | Chưa chọn | Chọn người tạm ứng. |
| Tên chủ tài khoản | Trống | Nhập tên chủ tài khoản. |
| Số tiền | ≤ 0 | Nhập số tiền lớn hơn 0. |

- Lỗi hiển thị màu đỏ dưới trường; viền và label chuyển đỏ
- Sửa trường → Xóa lỗi của trường đó
- Không validate số tiền tối đa (không theo hạn mức của đơn, không theo số dư người tạm ứng)
- BE validate lại trạng thái khóa của đơn trước khi lưu

# DATA DESCRIPTION

| Table | Description |
| --- | --- |
| rescue_advance_request (mới) | Lưu yêu cầu tạm ứng theo đơn:<br>- id, rescue_order_v2_id (FK rescue_order_v2)<br>- advancer_code (= app_param.code của người tạm ứng)<br>- purpose (mặc định refund_customer)<br>- reimburse_by (mặc định accountant)<br>- requested_amount, actual_amount<br>- status: PENDING / CONFIRMED / REJECTED / CANCELLED<br>- note, reject_reason<br>- qr_file_id, cccd_front_file_id, cccd_back_file_id (FK file)<br>- proof_file_id (FK file, ủy nhiệm chi)<br>- account_holder<br>- created_by, created_at, updated_by, updated_at |
| file | Lưu thông tin file đã upload lên S3<br>Dùng chung với các chức năng khác, không thay đổi cấu trúc |
| app_param | Bổ sung nhóm RESCUE_ADVANCE_USER: Cấu hình người tạm ứng và số tiền cấu hình |
| rescue_order_v2 | Xác định đơn đã tạo Đề nghị thanh toán → Khóa tạm ứng |
