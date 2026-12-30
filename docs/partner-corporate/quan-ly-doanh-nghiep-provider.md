# Revision History

| Date time | Version | Created by | Description | Author by |
| --- | --- | --- | --- | --- |
| 2026-12-30 | v.1 | Hung Ngo Quang (HO.RSA) | Khởi tạo tài liệu | Hung Ngo Quang (HO.RSA) |

# Reference

| Name | Link |
| --- | --- |
| Design | <https://rsa-design-pi.vercel.app/#/admin/partner-corporates> |
| Bổ sung thêm luồng Doanh nghiệp, Bảo lãnh lên Provider | <https://tasks.vetc.com.vn/browse/RSA-4850> |

# Overview

| Context | Mục tiêu | In / Out scope |
| --- | --- | --- |
| Danh sách khách hàng doanh nghiệp của đối tác cứu hộ (partner_corporate) đang do kỹ thuật nạp trực tiếp vào DB.<br>Chưa có màn hình quản lý.<br>Khác với màn hình "Quản lý doanh nghiệp" (corporate_customer) là khách hàng doanh nghiệp của VETC. | Quản lý khách hàng doanh nghiệp của đối tác trên CMS.<br>Mỗi doanh nghiệp thuộc 1 đối tác, không gắn theo trạm. | In scope:<br>- Danh sách, Thêm mới, Chỉnh sửa, Xem chi tiết, Xóa, Ngừng hoạt động<br>Out of scope:<br>- Chọn doanh nghiệp khi tạo đơn (RSA-4850)<br>- Dùng chung 1 doanh nghiệp cho nhiều đối tác |

# Permission

| Role | Phạm vi dữ liệu | Permission |
| --- | --- | --- |
| RSA_ADMIN | Toàn bộ doanh nghiệp của mọi đối tác | Xem / Thêm / Sửa / Xóa |
| RSA_PROVIDER_PARTNERS<br>RSA_PROVIDER_STATIONS<br>RSA_PROVIDER_PEMP | Toàn bộ doanh nghiệp thuộc partner của user đăng nhập<br>Không giới hạn theo trạm | Xem / Thêm / Sửa / Xóa |

Role khác → Không hiển thị menu, không truy cập được màn hình.

Trong tài liệu này, "User đối tác" là user có 1 trong 3 role RSA_PROVIDER_PARTNERS, RSA_PROVIDER_STATIONS, RSA_PROVIDER_PEMP.

# Screen Description

## Danh sách

| Field name | Data Type | Component | Mandatory | Description | Field |
| --- | --- | --- | --- | --- | --- |
| !! Tra cứu |
| Tìm kiếm theo | String | Droplist + Search field | N/A | Tìm kiếm gần đúng (like), không phân biệt hoa thường.<br>Danh sách tiêu chí bao gồm:<br>- Tên DN (Mặc định)<br>- MST<br>- Mã DN<br>- Liên hệ: Họ tên, số điện thoại, email<br>Chỉ được tìm kiếm 1 tiêu chí tại 1 thời điểm. | name<br>tax_code<br>code<br>contact_name, contact_phone, contact_email |
| Nút Nâng cao | N/A | Button | N/A | Ấn nút Nâng cao → Mở popup Lọc nâng cao bên phải | |
| Nâng cao: Đối tác cứu hộ | String | Droplist | N/A | Cho phép tìm kiếm theo tên đối tác.<br>Mặc định = Tất cả<br>User đối tác → Ẩn | partner_id |
| Nâng cao: Trạng thái | String | Droplist | N/A | Bao gồm các giá trị:<br>- Tất cả (Mặc định)<br>- Hoạt động<br>- Không hoạt động | status |
| Nút Tìm kiếm | N/A | Button | N/A | Ấn nút Tìm kiếm → Tìm kiếm theo điều kiện đã chọn | |
| Nút Xóa lọc | N/A | Button | N/A | Ấn nút Xóa lọc → Trả về kết quả lọc mặc định | |
| Nút Thêm mới | N/A | Button | N/A | Ấn nút Thêm mới → Mở màn hình Thêm mới doanh nghiệp | |
| !! Kết quả tìm kiếm |
| STT | N/A | Table (Read Only) | N/A | Số thứ tự của row. Bắt đầu từ 1 | |
| Thao tác | N/A | Button | N/A | - Xem chi tiết: Ấn nút → Mở màn hình Xem chi tiết<br>- Chỉnh sửa: Ấn nút → Mở màn hình Chỉnh sửa<br>- Xóa: Ấn nút → Mở popup Xóa doanh nghiệp | |
| Doanh nghiệp | String | Table (Read Only) | N/A | Tên doanh nghiệp và địa chỉ đầy đủ | name<br>full_address |
| Mã DN | String | Table (Read Only) | N/A | | code |
| MST | String | Table (Read Only) | N/A | | tax_code |
| Đối tác | String | Table (Read Only) | N/A | Tên đối tác cứu hộ<br>User đối tác → Ẩn | partner_id |
| Người liên hệ | String | Table (Read Only) | N/A | Tên và số điện thoại | contact_name<br>contact_phone |
| Hạng | String | Table (Read Only) | N/A | - STANDARD: Tiêu chuẩn<br>- VIP: VIP<br>- CONTRACT: Hợp đồng | rescue_corporate_tiering |
| Số đơn | Number | Table (Read Only) | N/A | Số đơn cứu hộ đang gắn doanh nghiệp | Đếm theo rescue_order_v2.partner_corporate_id |
| Trạng thái | int4 | Table (Read Only) | N/A | Bao gồm 2 giá trị:<br>- Hoạt động (1)<br>- Không hoạt động (0) | status |
| Ngày cập nhật | timestamp | Table (Read Only) | N/A | Thời gian và người cập nhật | updated_at<br>updated_by |
| Pagination | N/A | N/A | N/A | Thanh phân trang.<br>Mặc định 10 bản ghi 1 trang. Cho phép chọn 10 / 20 / 50 | |
| !! Popup Xóa doanh nghiệp |
| Chưa có đơn | N/A | Popup | N/A | Ấn nút Xóa → Xóa doanh nghiệp, không hoàn tác được<br>Ấn nút Đóng → Đóng popup | |
| Đã có đơn | N/A | Popup | N/A | Không cho xóa.<br>Ấn nút Ngừng hoạt động → Chuyển trạng thái Không hoạt động<br>Doanh nghiệp đã Không hoạt động → Chỉ hiển thị nút Đóng | status |

## Thêm mới / Chỉnh sửa / Xem chi tiết

| Field name | Data Type | Component | Mandatory | Description | Field |
| --- | --- | --- | --- | --- | --- |
| !! Thông tin doanh nghiệp |
| Đối tác cứu hộ | String | Droplist | Y | Chọn 1 đối tác. Cho phép tìm kiếm theo tên, mã.<br>Chỉ hiển thị đối tác đang Hoạt động.<br>Doanh nghiệp đã có đơn → Không cho đổi đối tác<br>User đối tác → Ẩn, hệ thống tự lấy đối tác của user đăng nhập | partner_id |
| Mã số thuế | String | Text box | N | Validate:<br>- 10 số, 12 số hoặc dạng 0123456789-001<br>- Không trùng trong cùng 1 đối tác (BR-02) | tax_code |
| Tên doanh nghiệp | String | Text box | Y | | name |
| Mã doanh nghiệp | String | Text box (Read Only) | N/A | Hệ thống tự sinh khi lưu, không cho sửa (BR-01)<br>Thêm mới → Hiển thị "Tự sinh khi lưu" | code |
| Nhóm doanh nghiệp | String | Droplist | N | - OEM: OEM<br>- FINANCIAL: Tài chính<br>- INSURANCE: Bảo hiểm<br>- OTHERS: Khác | corporate_group |
| Loại doanh nghiệp | String | Droplist | N | - B2B: B2B<br>- DISTRIBUTOR: Phân phối<br>- STRATEGY: Chiến lược | corporate_type |
| Hạng khách hàng | String | Droplist | N | - STANDARD: Tiêu chuẩn<br>- VIP: VIP<br>- CONTRACT: Hợp đồng | rescue_corporate_tiering |
| Trạng thái | int4 | Droplist | Y | Bao gồm 2 giá trị:<br>- Hoạt động (1) (Mặc định)<br>- Không hoạt động (0) | status |
| Mã KHDN | String | Text box | N | | corporate_code |
| !! Địa chỉ |
| Tỉnh/TP | String | Droplist | N | Cho phép tìm kiếm.<br>Đổi Tỉnh/TP → Xóa Xã/Phường đã chọn | province |
| Xã/Phường | String | Droplist | N | Cho phép tìm kiếm.<br>Chưa chọn Tỉnh/TP → Disable | precinct |
| Địa chỉ cụ thể | String | Text box | N | | address |
| Địa chỉ đầy đủ | String | Text box (Read Only) | N/A | Tự ghép: Địa chỉ cụ thể, Xã/Phường, Tỉnh/TP | full_address |
| !! Người liên hệ |
| Họ tên | String | Text box | N | | contact_name |
| Số điện thoại | String | Text box | N | Validate: Bắt đầu bằng 0, gồm 10 hoặc 11 số | contact_phone |
| Email | String | Text box | N | Validate: Đúng định dạng email | contact_email |
| !! Thông tin cập nhật |
| Tạo lúc / Cập nhật lúc | timestamp | Label | N/A | Thời gian và người tạo, thời gian và người cập nhật gần nhất.<br>Hiển thị cuối màn hình Chỉnh sửa và Xem chi tiết | created_at, created_by<br>updated_at, updated_by |
| !! Thao tác |
| Nút Tạo mới / Lưu thay đổi | N/A | Button | N/A | Validate khi ấn nút, lỗi hiển thị dưới từng trường:<br>- Chưa chọn đối tác → "Vui lòng chọn đối tác cứu hộ"<br>- Trống tên → "Vui lòng nhập tên doanh nghiệp"<br>- MST sai định dạng → "MST gồm 10 số, 12 số hoặc dạng 0123456789-001"<br>- MST trùng trong cùng đối tác → "MST này đã có ở doanh nghiệp {Tên DN} ({Mã DN}) cùng đối tác"<br>- Số điện thoại sai → "Số điện thoại không hợp lệ"<br>- Email sai → "Email không hợp lệ"<br>Hợp lệ → Lưu, trả về màn hình Danh sách và hiển thị thông báo thành công | |
| Nút Chỉnh sửa | N/A | Button | N/A | Chỉ có trên màn Xem chi tiết.<br>Ấn nút Chỉnh sửa → Mở màn hình Chỉnh sửa | |
| Nút Đóng | N/A | Button | N/A | Ấn nút Đóng → Trả về màn hình Danh sách, không lưu | |

Màn Xem chi tiết: Toàn bộ trường Read Only.

# Quy tắc nghiệp vụ

| Mã | Quy tắc |
| --- | --- |
| BR-01 | Mã doanh nghiệp do hệ thống tự sinh, duy nhất trong toàn hệ thống.<br>Không sửa được. Mã của doanh nghiệp đã xóa không dùng lại.<br>Format đề xuất: DN + 6 số tăng dần (VD: DN000036) |
| BR-02 | Kiểm tra trùng theo cặp Mã số thuế + Đối tác (tax_code, partner_id).<br>Cùng đối tác → Chặn. Khác đối tác → Cho tạo, sinh mã riêng<br>Kiểm tra khi thêm mới, khi đổi MST và khi đổi đối tác |
| BR-03 | MST trống → Không kiểm tra trùng<br>MST chi nhánh (VD: 0123456789-001) khác MST 0123456789 → Không tính là trùng<br>Doanh nghiệp Không hoạt động vẫn tính là trùng |
| BR-04 | Doanh nghiệp đã có đơn → Không được xóa, không được đổi đối tác. Chỉ được Ngừng hoạt động |
| BR-05 | Doanh nghiệp Không hoạt động:<br>- Không hiển thị khi chọn cho đơn mới<br>- Đơn cũ vẫn hiển thị và lưu bình thường |
| BR-06 | User đối tác chỉ xem và thao tác trên doanh nghiệp thuộc partner của mình.<br>User cấp trạm cũng thấy toàn bộ doanh nghiệp của partner, không lọc theo trạm.<br>BE lọc theo partner_id của user đăng nhập.<br>Không báo cho user biết MST đã có ở đối tác khác |

# Data

Dùng bảng partner_corporate hiện có, không thêm bảng mới.

| # | Vấn đề | Mô tả chi tiết |
| --- | --- | --- |
| 1 | Ràng buộc | - code: Đổi từ duy nhất theo (partner_id, code) sang duy nhất theo code<br>- tax_code: Duy nhất theo (partner_id, tax_code), bỏ qua tax_code trống |
| 2 | Dữ liệu cũ | - Rà soát các dòng trùng MST trong cùng 1 đối tác trước khi thêm ràng buộc<br>- Sinh lại code theo format mới, vì code cũ đang lấy theo MST<br>- rescue_order_v2.partner_corporate_id không đổi |
| 3 | Ảnh hưởng | - Chọn doanh nghiệp ở cổng NCC và app tài xế: Không đổi, vẫn lọc theo partner_id<br>- Đồng bộ DMS, Export DMS: Kiểm tra có chỗ nào đang dùng code như MST không |

# Điểm cần xác nhận

| # | Vấn đề | Design đang làm |
| --- | --- | --- |
| 1 | Format mã doanh nghiệp | DN + 6 số<br>Đang giống tiền tố mã của màn "Quản lý doanh nghiệp" (DN001) |
| 2 | Danh mục Nhóm, Loại, Hạng | Dùng theo corporate_customer<br>Câu lệnh nạp dữ liệu mẫu đang ghi CORPORATE, BUSINESS |
| 3 | Ý nghĩa cột corporate_code | Cho nhập tự do ở trường Mã KHDN<br>Ở corporate_customer, cột này là mã doanh nghiệp cha |
