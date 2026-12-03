# Revision History

| Date time | Version | Created by | Description | Author by |
| --- | --- | --- | --- | --- |
| 2026-12-03 | v.1 | Hung Ngo Quang (HO.RSA) | Khởi tạo tài liệu<br>Bổ sung chức năng Yêu cầu tạm ứng trên màn hình Chi tiết đơn cứu hộ | Hung Ngo Quang (HO.RSA) |
| 2026-12-03 | v.2 | Hung Ngo Quang (HO.RSA) | Cập nhật luồng xử lý<br>Bổ sung Cấu hình người tạm ứng | Hung Ngo Quang (HO.RSA) |
| 2026-12-03 | v.3 | Hung Ngo Quang (HO.RSA) | Trình bày lại: Xuống dòng theo từng ý, dạng list dùng dot point | Hung Ngo Quang (HO.RSA) |
| 2026-12-03 | v.4 | Hung Ngo Quang (HO.RSA) | Giới hạn phạm vi: Chỉ mô tả bước tạo Yêu cầu tạm ứng trên CMS Admin<br>Cấu hình người tạm ứng chuyển sang app_param (không có giao diện)<br>Bổ sung cách tính Số dư người tạm ứng | Hung Ngo Quang (HO.RSA) |
| 2026-12-03 | v.5 | Hung Ngo Quang (HO.RSA) | Giá trị Trạng thái viết hoa (PENDING, CONFIRMED, REJECTED, CANCELLED)<br>Dùng font mặc định cho text thường, font code chỉ cho câu lệnh SQL<br>Business Flow: Thay bảng bằng placeholder để đính kèm sơ đồ luồng | Hung Ngo Quang (HO.RSA) |
| 2026-12-03 | v.6 | Hung Ngo Quang (HO.RSA) | Bỏ hạn mức của đơn: Không giới hạn số tiền tạm ứng<br>Đổi order_id → rescue_order_v2_id<br>Bổ sung logic lưu trữ file QR chuyển khoản, CCCD 2 mặt | Hung Ngo Quang (HO.RSA) |
| 2026-12-03 | v.7 | Hung Ngo Quang (HO.RSA) | Đổi tên cột: cccd_front_file_id → id_card_front_file_id, cccd_back_file_id → id_card_back_file_id | Hung Ngo Quang (HO.RSA) |
| 2026-12-03 | v.8 | Hung Ngo Quang (HO.RSA) | Bổ sung sơ đồ Business Flow (4 bước) | Hung Ngo Quang (HO.RSA) |
| 2026-12-03 | v.9 | Hung Ngo Quang (HO.RSA) | Cách tính số dư: Bổ sung query cho Số tiền cấu hình, Số tiền tạm ứng chưa được thanh toán, Số dư và ví dụ kiểm tra<br>Lưu trữ file đính kèm: Rút gọn | Hung Ngo Quang (HO.RSA) |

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

!image:advance-request-flow.png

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
| QR chuyển khoản | Image (S3) | Upload ảnh | No | N/A | Cho phép upload | Chỉ nhận file ảnh<br>Sau khi tải:<br>- Hiển thị thumbnail, ấn để xem ảnh lớn<br>- Nút đổi thành "Đổi ảnh"<br>Lưu vào qr_file_id |
| CCCD mặt trước | Image (S3) | Upload ảnh | No | N/A | Cho phép upload | Như QR chuyển khoản<br>Lưu vào id_card_front_file_id |
| CCCD mặt sau | Image (S3) | Upload ảnh | No | N/A | Cho phép upload | Như QR chuyển khoản<br>Lưu vào id_card_back_file_id |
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

# Lưu trữ file đính kèm

Ảnh QR chuyển khoản, CCCD mặt trước, CCCD mặt sau gắn trực tiếp vào 1 rescue_advance_request qua các cột qr_file_id, id_card_front_file_id, id_card_back_file_id (FK bảng file).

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
| rescue_advance_request (mới) | Lưu yêu cầu tạm ứng theo đơn:<br>- id, rescue_order_v2_id (FK rescue_order_v2)<br>- advancer_code (= app_param.code của người tạm ứng)<br>- purpose (mặc định refund_customer)<br>- reimburse_by (mặc định accountant)<br>- requested_amount, actual_amount<br>- status: PENDING / CONFIRMED / REJECTED / CANCELLED<br>- note, reject_reason<br>- qr_file_id, id_card_front_file_id, id_card_back_file_id (FK file)<br>- proof_file_id (FK file, ủy nhiệm chi)<br>- account_holder<br>- created_by, created_at, updated_by, updated_at |
| file | Lưu thông tin file đã upload lên S3<br>Dùng chung với các chức năng khác, không thay đổi cấu trúc |
| app_param | Bổ sung nhóm RESCUE_ADVANCE_USER: Cấu hình người tạm ứng và số tiền cấu hình |
| rescue_order_v2 | Xác định đơn đã tạo Đề nghị thanh toán → Khóa tạm ứng |
