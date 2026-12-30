# Revision History

| Date time | Version | Created by | Description | Author by |
| --- | --- | --- | --- | --- |
| 2026-12-30 | v.1 | Hung Ngo Quang (HO.RSA) | Khởi tạo tài liệu<br>[[>man-hinh-danh-sach::Màn hình Danh sách doanh nghiệp]]<br>[[>man-hinh-form::Màn hình Thêm mới / Chỉnh sửa / Xem chi tiết]] | Hung Ngo Quang (HO.RSA) |

# Reference

| File name | Link |
| --- | --- |
| Bổ sung thêm luồng Doanh nghiệp, Bảo lãnh lên Provider | <https://tasks.vetc.com.vn/browse/RSA-4850> |
| Prototype CMS Admin | rsa-design:<br>- pages/rescue-partner-admin/PartnerCorporateList.tsx<br>- pages/rescue-partner-admin/PartnerCorporateForm.tsx<br>- data/partnerCorporateMockData.ts |

# Mô tả chung

Cho phép quản lý danh sách **khách hàng doanh nghiệp của đối tác cứu hộ** (bảng partner_corporate) trên CMS Admin: Thêm mới, Xem, Chỉnh sửa, Xóa, Ngừng hoạt động.

Hiện tại danh sách này do kỹ thuật nạp trực tiếp vào DB, chưa có màn hình quản lý (RSA-4850 ghi là Out of scope).

- Vị trí: Quản trị hệ thống → Quản lý đối tác cứu hộ → **Doanh nghiệp (Provider)**
- Doanh nghiệp gắn theo **đối tác cứu hộ**, không gắn theo trạm
- Một doanh nghiệp gắn được **nhiều đối tác**, một đối tác có nhiều doanh nghiệp

Phân biệt với màn hình "Quản lý doanh nghiệp" đang có:

| Màn hình | Bảng dữ liệu | Đối tượng | Dùng cho đơn |
| --- | --- | --- | --- |
| Quản lý doanh nghiệp | corporate_customer | Khách doanh nghiệp của VETC | INTERNAL |
| Doanh nghiệp (Provider) | partner_corporate | Khách doanh nghiệp của đối tác cứu hộ | EXTERNAL |

# [[#man-hinh-danh-sach]]Screen Description: Danh sách doanh nghiệp

| Thông tin | Data Type | Component | Mandatory Field | View Mode | Edit mode | Description |
| --- | --- | --- | --- | --- | --- | --- |
| !! Thanh tìm kiếm |
| Trường tìm kiếm | Enum | Select | N/A | Cho phép chọn | N/A | Giá trị:<br>- Tên DN (mặc định)<br>- MST<br>- Mã DN<br>- Liên hệ: Tìm trên họ tên, số điện thoại, email<br>Đổi trường → Xóa từ khóa đang nhập |
| Từ khóa | String | Textbox | No | Cho phép nhập | N/A | Placeholder: "Tìm kiếm theo {Trường tìm kiếm}"<br>Tìm gần đúng, không phân biệt hoa thường<br>Ấn Enter → Như ấn nút Tìm kiếm |
| Nút Nâng cao | N/A | Button | N/A | Hiển thị | N/A | Ấn → Mở ngăn Lọc nâng cao bên phải<br>Có điều kiện đang lọc → Hiển thị số lượng trên nút |
| Nút Tìm kiếm | N/A | Button | N/A | Hiển thị | N/A | Ấn → Lọc theo từ khóa, về trang 1 |
| Nút Xóa lọc | N/A | Button | N/A | Hiển thị | N/A | Ấn → Xóa từ khóa và toàn bộ điều kiện nâng cao<br>Disable khi chưa có điều kiện nào |
| Nút Thêm mới | N/A | Button | N/A | Hiển thị | N/A | Ấn → Mở màn hình Thêm mới doanh nghiệp |
| !! Ngăn Lọc nâng cao (chọn giá trị → Lọc ngay) |
| Đối tác cứu hộ | String | Select (có tìm kiếm) | No | Cho phép chọn | N/A | Mặc định: "Tất cả"<br>Hiển thị mọi doanh nghiệp có gắn đối tác đã chọn, kể cả khi doanh nghiệp gắn thêm đối tác khác |
| Trạng thái | Enum | Select | No | Cho phép chọn | N/A | Tất cả (mặc định) / Hoạt động / Không hoạt động |
| Nút Xóa lọc | N/A | Button | N/A | Hiển thị | N/A | Ấn → Đưa các điều kiện nâng cao về "Tất cả", giữ nguyên từ khóa |
| Nút Áp dụng | N/A | Button | N/A | Hiển thị | N/A | Ấn → Đóng ngăn lọc |
| !! Bảng Danh sách doanh nghiệp |
| STT | Number | Text | N/A | Hiển thị | N/A | Đánh số liên tục qua các trang |
| Thao tác | N/A | Icon button | N/A | Hiển thị | N/A | - Xem chi tiết<br>- Chỉnh sửa<br>- Xóa: Xem mục [[>xoa::Xóa doanh nghiệp]] |
| Doanh nghiệp | String | Text | N/A | Hiển thị | N/A | Dòng 1: name<br>Dòng 2: full_address, trống → Không hiển thị |
| MST | String | Text | N/A | Hiển thị | N/A | tax_code<br>Trống → "—" |
| Người liên hệ | String | Text | N/A | Hiển thị | N/A | Dòng 1: contact_name, trống → "—"<br>Dòng 2: contact_phone |
| Hạng | Enum | Text | N/A | Hiển thị | N/A | rescue_corporate_tiering<br>Trống → "—" |
| Số đơn | Number | Text | N/A | Hiển thị | N/A | Số đơn cứu hộ đang gắn doanh nghiệp (rescue_order_v2.partner_corporate_id) |
| Trạng thái | Enum | Text | N/A | Hiển thị | N/A | Hoạt động / Không hoạt động |
| Ngày cập nhật | Datetime | Text | N/A | Hiển thị | N/A | Dòng 1: updated_at, format dd/MM/yyyy - HH:mm:ss<br>Dòng 2: updated_by |
| Phân trang | N/A | Pagination | N/A | Hiển thị | N/A | 10 (mặc định) / 20 / 50 dòng mỗi trang<br>Không có dữ liệu → "Không tìm thấy dữ liệu phù hợp" |

Danh sách không có cột Đối tác cứu hộ vì một doanh nghiệp có thể gắn nhiều đối tác. Xem đối tác ở màn hình chi tiết hoặc dùng bộ lọc.

# [[#man-hinh-form]]Screen Description: Thêm mới / Chỉnh sửa / Xem chi tiết

| Thông tin | Data Type | Component | Mandatory Field | View Mode | Edit mode | Description |
| --- | --- | --- | --- | --- | --- | --- |
| !! Thông tin doanh nghiệp |
| Tên doanh nghiệp | String | Textbox | Yes | Hiển thị | Cho phép nhập | name<br>Trim khoảng trắng khi lưu |
| Mã số thuế | String | Textbox | No | Hiển thị | Cho phép nhập | tax_code<br>Định dạng: 10 số, 12 số, hoặc 10 số kèm mã chi nhánh (VD: 0123456789-001) |
| Mã doanh nghiệp | String | Textbox | No | Hiển thị | Cho phép nhập | code<br>Để trống → Lấy theo Mã số thuế<br>Không trùng trong toàn hệ thống, không phân biệt hoa thường |
| Nhóm doanh nghiệp | Enum | Select | No | Hiển thị | Cho phép chọn | corporate_group<br>OEM / Tài chính (FINANCIAL) / Bảo hiểm (INSURANCE) / Khác (OTHERS) |
| Loại doanh nghiệp | Enum | Select | No | Hiển thị | Cho phép chọn | corporate_type<br>B2B / Phân phối (DISTRIBUTOR) / Chiến lược (STRATEGY) |
| Hạng khách hàng cứu hộ | Enum | Select | No | Hiển thị | Cho phép chọn | rescue_corporate_tiering<br>Tiêu chuẩn (STANDARD) / VIP / Hợp đồng (CONTRACT) |
| Mã KHDN | String | Textbox | No | Hiển thị | Cho phép nhập | corporate_code |
| Trạng thái | Enum | Select | Yes | Hiển thị | Cho phép chọn | status: 1 = Hoạt động (mặc định), 0 = Không hoạt động |
| !! Đối tác cứu hộ |
| Gắn đối tác | List | Multi select (có tìm kiếm) | Yes | N/A | Cho phép chọn | Chọn ít nhất 1 đối tác<br>Tìm theo tên hoặc mã đối tác<br>Đối tác Không hoạt động → Không gắn mới được, đã gắn từ trước thì vẫn bỏ ra được |
| Danh sách đối tác được gắn | List | Thẻ | N/A | Hiển thị | Hiển thị | Mỗi thẻ gồm tên, mã, địa chỉ đối tác<br>Edit mode: Có nút bỏ đối tác trên từng thẻ |
| !! Địa chỉ (2 cấp) |
| Tỉnh/TP | String | Select (có tìm kiếm) | No | Hiển thị | Cho phép chọn | province<br>Đổi Tỉnh/TP → Xóa Xã/Phường đã chọn |
| Xã/Phường | String | Select (có tìm kiếm) | No | Hiển thị | Cho phép chọn | precinct<br>Disable khi chưa chọn Tỉnh/TP |
| Địa chỉ cụ thể | String | Textbox | No | Hiển thị | Cho phép nhập | address |
| Địa chỉ đầy đủ | String | Read-only text | N/A | Hiển thị | Hiển thị | full_address<br>Tự ghép: Địa chỉ cụ thể, Xã/Phường, Tỉnh/TP |
| !! Người liên hệ |
| Họ tên | String | Textbox | No | Hiển thị | Cho phép nhập | contact_name |
| Số điện thoại | String | Textbox | No | Hiển thị | Cho phép nhập | contact_phone<br>Bắt đầu bằng 0, gồm 10 hoặc 11 số<br>Bỏ khoảng trắng và dấu chấm khi lưu |
| Email | String | Textbox | No | Hiển thị | Cho phép nhập | contact_email<br>Đúng định dạng email |
| !! Nút thao tác |
| Nút Đóng | N/A | Button | N/A | Hiển thị | Hiển thị | Ấn → Về danh sách, không lưu thay đổi |
| Nút Chỉnh sửa | N/A | Button | N/A | Hiển thị | N/A | Ấn → Mở màn hình Chỉnh sửa |
| Nút Tạo mới / Lưu thay đổi | N/A | Button | N/A | N/A | Hiển thị | Ấn → Validate:<br>- Không hợp lệ → Hiển thị lỗi dưới từng trường, giữ nguyên dữ liệu đã nhập<br>- Hợp lệ → Lưu, về danh sách và hiển thị thông báo thành công |

# [[#validate]]Validate

| Trường | Điều kiện | Message |
| --- | --- | --- |
| Tên doanh nghiệp | Trống | "Vui lòng nhập tên doanh nghiệp" |
| Mã số thuế | Sai định dạng | "MST gồm 10 số, 12 số hoặc dạng 0123456789-001" |
| Mã doanh nghiệp | Trùng mã đã có<br>Mã để trống → Kiểm tra theo Mã số thuế, lỗi hiển thị dưới ô Mã số thuế | "Mã "{mã}" đã tồn tại. Hãy mở doanh nghiệp đó để gắn thêm đối tác" |
| Gắn đối tác | Chưa chọn đối tác nào | "Vui lòng chọn ít nhất 1 đối tác cứu hộ" |
| Số điện thoại | Sai định dạng | "Số điện thoại không hợp lệ" |
| Email | Sai định dạng | "Email không hợp lệ" |

# [[#xoa]]Xóa doanh nghiệp

| Trường hợp | Popup | Xử lý |
| --- | --- | --- |
| Chưa có đơn nào gắn doanh nghiệp | "Xóa doanh nghiệp" | Ấn Xóa → Xóa doanh nghiệp và gỡ khỏi các đối tác đang gắn<br>Không hoàn tác được |
| Đã có đơn, đang Hoạt động | "Không thể xóa doanh nghiệp" | Không cho xóa<br>Ấn "Ngừng hoạt động" → Chuyển trạng thái Không hoạt động |
| Đã có đơn, Không hoạt động | "Không thể xóa doanh nghiệp" | Chỉ có nút Đóng |

Doanh nghiệp Không hoạt động (theo BR1 của RSA-4850):

- Không hiện trong danh sách chọn khi gắn vào đơn mới
- Đơn đã gắn từ trước vẫn hiển thị đúng doanh nghiệp và lưu bình thường

# [[#du-lieu]]Thay đổi dữ liệu (đề xuất, cần BE xác nhận)

Bảng partner_corporate hiện chỉ có một cột partner_id nên mỗi dòng chỉ thuộc 1 đối tác. Cần thêm bảng nối để gắn nhiều đối tác.

| Cột | Mô tả |
| --- | --- |
| !! Bảng mới: partner_corporate_partner (tên đề xuất) |
| partner_corporate_id | FK → partner_corporate |
| partner_id | FK → partner |
| created_by, created_at | Người gắn và thời điểm gắn |
| !! Ràng buộc |
| Duy nhất | Cặp (partner_corporate_id, partner_id) |
| Mã doanh nghiệp | Đổi từ duy nhất theo (partner_id, code) sang duy nhất theo code |

[[#du-lieu-cu]]Chuyển đổi dữ liệu cũ, làm theo thứ tự:

- Tạo dòng bảng nối từ partner_id của từng dòng partner_corporate hiện có
- Tìm các dòng trùng code, là cùng một doanh nghiệp đã khai báo ở nhiều đối tác. Chọn 1 dòng giữ lại
- Chuyển liên kết đối tác của các dòng trùng sang dòng giữ lại
- Chuyển rescue_order_v2.partner_corporate_id đang trỏ tới dòng trùng sang dòng giữ lại
- Xóa dòng trùng, sau đó mới thêm ràng buộc duy nhất theo code

Dòng có code trống không tự gộp được, cần rà soát theo tên.

Các dòng trùng có thể khác nhau về địa chỉ, người liên hệ. Cần thống nhất lấy theo dòng nào trước khi gộp.

# [[#anh-huong]]Chức năng bị ảnh hưởng

| Chức năng | Thay đổi |
| --- | --- |
| Cổng NCC: Ô Doanh nghiệp ở Tạo đơn, Chi tiết đơn (RSA-4850) | Lọc doanh nghiệp qua bảng nối thay vì partner_id<br>Kiểm tra quyền gắn doanh nghiệp vào đơn cũng theo bảng nối |
| App tài xế: Chọn doanh nghiệp khi tạo đơn | Lọc qua bảng nối |
| Đồng bộ DMS, Export DMS | Vẫn đọc doanh nghiệp theo partner_corporate_id trên đơn<br>Kiểm tra lại sau khi gộp dữ liệu cũ |

Sửa thông tin doanh nghiệp sẽ áp dụng cho mọi đối tác đang gắn doanh nghiệp đó.

# [[#can-xac-nhan]]Điểm cần xác nhận

| STT | Nội dung | Prototype đang làm |
| --- | --- | --- |
| 1 | Mã doanh nghiệp duy nhất trong toàn hệ thống có phù hợp không? | Chặn trùng toàn hệ thống |
| 2 | Danh mục Nhóm, Loại, Hạng của partner_corporate | Tạm dùng danh mục của corporate_customer<br>Câu lệnh nạp dữ liệu mẫu lại ghi CORPORATE, BUSINESS |
| 3 | Ý nghĩa cột corporate_code | Cho nhập tự do |
| 4 | Bỏ một đối tác khi đối tác đó đã có đơn với doanh nghiệp | Cho phép bỏ, không cảnh báo |
| 5 | Vai trò nào được thêm, sửa, xóa | Chưa phân quyền |
| 6 | Bảng partner_corporate có cột nào chưa đưa lên màn hình không | Lấy theo câu lệnh nạp dữ liệu, chưa đối chiếu cấu trúc bảng thật |
