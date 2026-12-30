# Revision History

| Date time | Version | Created by | Description | Author by |
| --- | --- | --- | --- | --- |
| 2026-12-30 | v.1 | Hung Ngo Quang (HO.RSA) | Khởi tạo tài liệu<br>[[>man-hinh-danh-sach::Màn hình Danh sách doanh nghiệp]]<br>[[>man-hinh-form::Màn hình Thêm mới / Chỉnh sửa / Xem chi tiết]] | Hung Ngo Quang (HO.RSA) |
| 2026-12-30 | v.2 | Hung Ngo Quang (HO.RSA) | Mã doanh nghiệp tự sinh và duy nhất, kiểm tra trùng theo cặp MST và đối tác<br>Mỗi doanh nghiệp chỉ thuộc 1 đối tác<br>[[>trung-mst::Nhiều đối tác khai báo cùng một doanh nghiệp]]<br>[[>goc-nhin-doi-tac::Góc nhìn của user đối tác]]<br>[[>du-lieu::Thay đổi dữ liệu]] | Hung Ngo Quang (HO.RSA) |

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
- Mỗi doanh nghiệp chỉ thuộc **1 đối tác**, một đối tác có nhiều doanh nghiệp
- Nhận diện doanh nghiệp theo **Mã doanh nghiệp**: Hệ thống tự sinh, duy nhất, không sửa được
- Kiểm tra trùng theo **cặp Mã số thuế và đối tác** (tax_code, partner_id): Một đối tác không có 2 doanh nghiệp cùng MST, khác đối tác thì được

Phân biệt với màn hình "Quản lý doanh nghiệp" đang có:

| Màn hình | Bảng dữ liệu | Đối tượng | Dùng cho đơn |
| --- | --- | --- | --- |
| Quản lý doanh nghiệp | corporate_customer | Khách doanh nghiệp của VETC | INTERNAL |
| Doanh nghiệp (Provider) | partner_corporate | Khách doanh nghiệp của đối tác cứu hộ | EXTERNAL |

# [[#trung-mst]]Nhiều đối tác khai báo cùng một doanh nghiệp

VD: Đối tác A đã tạo doanh nghiệp X, sau đó đối tác B cũng tạo doanh nghiệp X.

- Hệ thống tạo doanh nghiệp mới cho B với mã riêng, dù trùng tên hoặc MST với doanh nghiệp của A, vì khác đối tác
- Doanh nghiệp của A và của B độc lập. Sửa, ngừng hoạt động hay xóa ở bên này không ảnh hưởng bên kia
- B không được biết A đã có doanh nghiệp này
- B tạo tiếp doanh nghiệp thứ hai cùng MST → Báo lỗi trùng

# [[#goc-nhin-doi-tac]]Góc nhìn của user đối tác

User đối tác **chỉ thấy và chỉ thao tác trên doanh nghiệp của mình**.

Prototype: Đổi quyền trên header sang STATION → Xem như user của Garage Thăng Long. Các quyền khác → Xem như Admin VETC.

| Nội dung | Admin VETC | User đối tác |
| --- | --- | --- |
| Danh sách | Mọi doanh nghiệp | Chỉ doanh nghiệp của mình |
| Cột và bộ lọc Đối tác | Có | Không có |
| Ô Đối tác cứu hộ ở form | Bắt buộc chọn 1 đối tác | Không có, hệ thống tự lấy đối tác của user đăng nhập |
| Thêm, sửa, xóa, ngừng hoạt động | Mọi doanh nghiệp | Doanh nghiệp của mình |

BE phải lọc theo đối tác của user đăng nhập, không trả dữ liệu của đối tác khác về giao diện. Mở doanh nghiệp của đối tác khác → "Không tìm thấy doanh nghiệp."

# [[#man-hinh-danh-sach]]Screen Description: Danh sách doanh nghiệp

Mô tả theo góc nhìn Admin VETC. Phần khác biệt của user đối tác xem mục [[>goc-nhin-doi-tac::Góc nhìn của user đối tác]].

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
| Đối tác cứu hộ | String | Select (có tìm kiếm) | No | Cho phép chọn | N/A | Mặc định: "Tất cả"<br>Hiển thị doanh nghiệp của đối tác đã chọn |
| Trạng thái | Enum | Select | No | Cho phép chọn | N/A | Tất cả (mặc định) / Hoạt động / Không hoạt động |
| Nút Xóa lọc | N/A | Button | N/A | Hiển thị | N/A | Ấn → Đưa các điều kiện nâng cao về "Tất cả", giữ nguyên từ khóa |
| Nút Áp dụng | N/A | Button | N/A | Hiển thị | N/A | Ấn → Đóng ngăn lọc |
| !! Bảng Danh sách doanh nghiệp |
| STT | Number | Text | N/A | Hiển thị | N/A | Đánh số liên tục qua các trang |
| Thao tác | N/A | Icon button | N/A | Hiển thị | N/A | - Xem chi tiết<br>- Chỉnh sửa<br>- Xóa: Xem mục [[>xoa::Xóa doanh nghiệp]] |
| Doanh nghiệp | String | Text | N/A | Hiển thị | N/A | Dòng 1: name<br>Dòng 2: full_address, trống → Không hiển thị |
| Mã DN | String | Text | N/A | Hiển thị | N/A | code |
| MST | String | Text | N/A | Hiển thị | N/A | tax_code<br>Trống → "—" |
| Đối tác | String | Text | N/A | Hiển thị | N/A | Tên đối tác cứu hộ theo partner_id |
| Người liên hệ | String | Text | N/A | Hiển thị | N/A | Dòng 1: contact_name, trống → "—"<br>Dòng 2: contact_phone |
| Hạng | Enum | Text | N/A | Hiển thị | N/A | rescue_corporate_tiering<br>Trống → "—" |
| Số đơn | Number | Text | N/A | Hiển thị | N/A | Số đơn cứu hộ đang gắn doanh nghiệp (rescue_order_v2.partner_corporate_id) |
| Trạng thái | Enum | Text | N/A | Hiển thị | N/A | Hoạt động / Không hoạt động |
| Ngày cập nhật | Datetime | Text | N/A | Hiển thị | N/A | Dòng 1: updated_at, format dd/MM/yyyy - HH:mm:ss<br>Dòng 2: updated_by |
| Phân trang | N/A | Pagination | N/A | Hiển thị | N/A | 10 (mặc định) / 20 / 50 dòng mỗi trang<br>Không có dữ liệu → "Không tìm thấy dữ liệu phù hợp" |

# [[#man-hinh-form]]Screen Description: Thêm mới / Chỉnh sửa / Xem chi tiết

| Thông tin | Data Type | Component | Mandatory Field | View Mode | Edit mode | Description |
| --- | --- | --- | --- | --- | --- | --- |
| !! Thông tin doanh nghiệp |
| Đối tác cứu hộ | String | Select (có tìm kiếm) | Yes | Hiển thị | Cho phép chọn | partner_id<br>Chọn 1 đối tác, tìm theo tên hoặc mã<br>Chỉ hiển thị đối tác đang Hoạt động<br>Doanh nghiệp đã có đơn → Không đổi được đối tác<br>User đối tác → Không hiển thị trường này |
| Mã số thuế | String | Textbox | No | Hiển thị | Cho phép nhập | tax_code<br>Định dạng: 10 số, 12 số, hoặc 10 số kèm mã chi nhánh (VD: 0123456789-001)<br>Không trùng trong cùng một đối tác, xem mục [[>validate::Validate]] |
| Tên doanh nghiệp | String | Textbox | Yes | Hiển thị | Cho phép nhập | name<br>Trim khoảng trắng khi lưu |
| Mã doanh nghiệp | String | Read-only text | N/A | Hiển thị | Hiển thị | code<br>Hệ thống tự sinh khi lưu, không sửa được. Thêm mới → Hiển thị "Tự sinh khi lưu"<br>Format đề xuất: DN + 6 số tăng dần (VD: DN000036)<br>Duy nhất trong toàn hệ thống, mã của doanh nghiệp đã xóa không dùng lại |
| Nhóm doanh nghiệp | Enum | Select | No | Hiển thị | Cho phép chọn | corporate_group<br>OEM / Tài chính (FINANCIAL) / Bảo hiểm (INSURANCE) / Khác (OTHERS) |
| Loại doanh nghiệp | Enum | Select | No | Hiển thị | Cho phép chọn | corporate_type<br>B2B / Phân phối (DISTRIBUTOR) / Chiến lược (STRATEGY) |
| Hạng khách hàng | Enum | Select | No | Hiển thị | Cho phép chọn | rescue_corporate_tiering<br>Tiêu chuẩn (STANDARD) / VIP / Hợp đồng (CONTRACT) |
| Trạng thái | Enum | Select | Yes | Hiển thị | Cho phép chọn | status: 1 = Hoạt động (mặc định), 0 = Không hoạt động |
| Mã KHDN | String | Textbox | No | Hiển thị | Cho phép nhập | corporate_code |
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
| Mã số thuế | Trùng cặp (tax_code, partner_id) với doanh nghiệp khác | "MST này đã có ở doanh nghiệp {Tên DN} ({Mã DN}) cùng đối tác" |
| Đối tác cứu hộ | Chưa chọn | "Vui lòng chọn đối tác cứu hộ" |
| Số điện thoại | Sai định dạng | "Số điện thoại không hợp lệ" |
| Email | Sai định dạng | "Email không hợp lệ" |

Quy tắc kiểm tra trùng MST:

- Kiểm tra khi thêm mới, khi đổi MST và khi đổi đối tác
- MST trống → Không kiểm tra
- MST chi nhánh (VD: 0123456789-001) khác MST 0123456789 → Không tính là trùng
- Doanh nghiệp Không hoạt động vẫn tính là trùng, doanh nghiệp đã xóa thì không
- Không báo cho user đối tác biết MST đã có ở đối tác khác

# [[#xoa]]Xóa doanh nghiệp

| Trường hợp | Popup | Xử lý |
| --- | --- | --- |
| Chưa có đơn nào gắn doanh nghiệp | "Xóa doanh nghiệp" | Ấn Xóa → Xóa doanh nghiệp<br>Không hoàn tác được |
| Đã có đơn, đang Hoạt động | "Không thể xóa doanh nghiệp" | Không cho xóa<br>Ấn "Ngừng hoạt động" → Chuyển trạng thái Không hoạt động |
| Đã có đơn, Không hoạt động | "Không thể xóa doanh nghiệp" | Chỉ có nút Đóng |

Doanh nghiệp Không hoạt động (theo BR1 của RSA-4850):

- Không hiện trong danh sách chọn khi gắn vào đơn mới
- Đơn đã gắn từ trước vẫn hiển thị đúng doanh nghiệp và lưu bình thường

# [[#du-lieu]]Thay đổi dữ liệu (đề xuất, cần BE xác nhận)

Giữ nguyên bảng partner_corporate, mỗi dòng thuộc 1 đối tác theo partner_id. **Không cần bảng nối.**

| Ràng buộc | Mô tả |
| --- | --- |
| Mã doanh nghiệp | Đổi từ duy nhất theo (partner_id, code) sang duy nhất theo code<br>BE tự sinh, hai người lưu cùng lúc vẫn phải ra hai mã khác nhau |
| Mã số thuế | Duy nhất theo cặp (partner_id, tax_code), bỏ qua tax_code trống |

[[#du-lieu-cu]]Chuyển đổi dữ liệu cũ, làm theo thứ tự:

- Rà soát các dòng trùng MST trong cùng một đối tác, xử lý trước khi thêm ràng buộc
- Sinh mã mới cho cột code theo format mới. Mã cũ đang lấy theo MST nên có thể trùng giữa các đối tác
- Thêm 2 ràng buộc duy nhất ở trên

rescue_order_v2.partner_corporate_id không phải đổi.

# [[#anh-huong]]Chức năng bị ảnh hưởng

| Chức năng | Thay đổi |
| --- | --- |
| Cổng NCC: Ô Doanh nghiệp ở Tạo đơn, Chi tiết đơn (RSA-4850) | Không đổi, vẫn lọc theo partner_id |
| App tài xế: Chọn doanh nghiệp khi tạo đơn | Không đổi, vẫn lọc theo partner_id |
| Đồng bộ DMS, Export DMS | Vẫn đọc doanh nghiệp theo partner_corporate_id trên đơn<br>Kiểm tra có chỗ nào đang dùng code như MST không, vì code sẽ đổi |

# [[#can-xac-nhan]]Điểm cần xác nhận

| STT | Nội dung | Prototype đang làm |
| --- | --- | --- |
| 1 | User đối tác có được tự thêm, sửa, xóa doanh nghiệp của mình không, hay chỉ xem? | Được làm đầy đủ trên doanh nghiệp của mình |
| 2 | Danh mục Nhóm, Loại, Hạng của partner_corporate | Tạm dùng danh mục của corporate_customer<br>Câu lệnh nạp dữ liệu mẫu lại ghi CORPORATE, BUSINESS |
| 3 | Ý nghĩa cột corporate_code | Cho nhập tự do |
| 4 | Format mã doanh nghiệp tự sinh, có sinh lại mã cho dữ liệu cũ không? | DN + 6 số tăng dần |
| 5 | Vai trò nào được thêm, sửa, xóa | Chưa phân quyền trong nội bộ VETC và nội bộ đối tác |
| 6 | Bảng partner_corporate có cột nào chưa đưa lên màn hình không | Lấy theo câu lệnh nạp dữ liệu, chưa đối chiếu cấu trúc bảng thật |
