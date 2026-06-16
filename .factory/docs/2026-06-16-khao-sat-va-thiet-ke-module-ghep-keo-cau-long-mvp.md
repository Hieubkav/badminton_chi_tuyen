# I. Primer

## 1. TL;DR kiểu Feynman
* **Ứng dụng là gì?** Đây là app giúp người chơi cầu lông tìm sân gần nhà (bằng GPS/quận huyện), đúng trình độ (yếu/trung bình/khá), biết trước chi phí, và tham gia tức thì.
* **Tại sao cần làm?** Giúp chủ thớt bù tiền sân khi thiếu người và giúp người chơi tự do có kèo đánh ngay mà không lo bị bùng (nhờ có điểm uy tín ⭐).
* **Mở rộng schema thế nào?** Thay vì tạo bảng `users` mới dễ gây xung đột với tài khoản Admin sẵn có, ta dùng bảng `customers` hiện tại đại diện cho người chơi, thêm trường điểm uy tín `reliabilityScore`. Thêm 2 bảng mới: `matches` (thông tin sân, giờ, GPS, tiền...) và `matchParticipants` (danh sách người đăng ký).
* **Luồng chạy ở frontend?** Trang chủ hiển thị danh sách kèo đấu (săn kèo). Nhấp vào xem chi tiết (Match Detail) hiển thị nút "Tham gia" real-time. Có một nút dấu cộng (+) ở trang chủ để mở trang tạo kèo mới.

## 2. Elaboration & Self-Explanation
Hệ thống hiện tại là một CMS rất lớn với hai phân vùng phân biệt rõ rệt: `/admin` (dành cho quản trị viên đăng nhập thông qua bảng `users`) và frontend site `/` (dành cho khách hàng/người dùng đăng nhập thông qua bảng `customers`).
Để phát triển MVP ghép kèo cầu lông này một cách tối giản và ổn định nhất, chúng ta cần:
1. **Tận dụng tối đa bộ máy Auth của Khách hàng (`customers`)**: Khách hàng phong trào sẽ đăng ký và đăng nhập ở frontend bằng email/số điện thoại thông qua bảng `customers`. Ta chỉ cần mở rộng bảng này bằng cách thêm trường `reliabilityScore` (Điểm uy tín, mặc định khởi tạo 100) để đánh giá nạn bùng kèo.
2. **Xây dựng module Ghép kèo (`matches`) mới**:
   * Khai báo thêm bảng `matches` để lưu trữ các kèo đấu, hỗ trợ lưu trữ tọa độ GPS (Latitude & Longitude) trực tiếp nhằm phục vụ việc tính khoảng cách bằng công thức Haversine ở frontend.
   * Khai báo thêm bảng trung gian `matchParticipants` để liên kết người chơi với các kèo đấu, hỗ trợ trạng thái duyệt của chủ thớt (`pending`, `approved`, `rejected`).
3. **Seeding & Đăng ký Module**: Thêm module `matches` vào danh sách `adminModules` trong `convex/seed.ts` để hệ thống nhận diện và cho phép bật/tắt module này một cách linh hoạt như các module thương mại khác.
4. **Phát triển Convex API**: Viết các hàm query và mutation trong `convex/matches.ts` để tạo kèo, hiển thị danh sách (kèm bộ lọc quận, trình độ, tìm kiếm), lấy chi tiết kèo và tham gia/phê duyệt thành viên thời gian thực.
5. **Xây dựng Giao diện Frontend**:
   * Trang chủ (`app/(site)/page.tsx` hoặc route con): Hiển thị bảng tin danh sách kèo dưới dạng các Card trực quan, tích hợp Geolocation API để lọc khoảng cách dưới 5km và nút bấm nổi (+) để tạo kèo.
   * Trang chi tiết kèo (`app/(site)/matches/[id]/page.tsx`): Xem thông tin sân, nút chỉ đường Google Maps, uy tín chủ thớt, danh sách thành viên đã tham gia và nút bấm "Tham gia" real-time cập nhật ngay lập tức nhờ cơ chế phản ứng (Reactive) của Convex.
   * Trang tạo kèo (`app/(site)/matches/create/page.tsx`): Form điền thông tin nhanh.
6. **Tích hợp Admin UI (`/admin/matches`)**: Hỗ trợ quản lý danh sách kèo đấu và xử lý các hành vi vi phạm (xóa kèo ma, chỉnh sửa điểm uy tín của người chơi).

## 3. Concrete Examples & Analogies
* **Ví dụ thực tế**:
  Anh Nam thuê sân cố định lúc 18:00 - 20:00 tối nay tại sân K3 Tân Bình nhưng bị thiếu 2 người. Anh vào app, bấm nút (+), nhập tiêu đề "Cần tuyển 2 vãng lai", chọn Quận Tân Bình, nhập giá 50k, trình độ "Trung bình" rồi đăng kèo.
  Anh Huy là người chơi tự do, mở app lên thấy kèo của anh Nam ngay trên trang chủ vì khoảng cách từ chỗ anh Huy tới sân K3 chỉ 2km (tính theo công thức Haversine dựa trên GPS điện thoại). Anh Huy thấy điểm uy tín của anh Nam là ⭐ 98/100 nên tin tưởng, bấm "Tham gia". Ngay lập tức, màn hình của cả hai người đều cập nhật trạng thái "Còn 1/2 chỗ" mà không cần tải lại trang.
* **Hình ảnh tương tự**:
  Hệ thống giống như một Grab/Uber thu nhỏ dành cho thể thao phong trào. Chủ thớt là "tài xế" đăng chuyến đi trống chỗ, còn người chơi vãng lai là "khách hàng" tìm chuyến đi quanh khu vực của mình dựa trên khoảng cách định vị địa lý và đặt chỗ ngay lập tức. Điểm uy tín ⭐ tương tự như điểm đánh giá tài xế/khách hàng để lọc những người dùng không đáng tin cậy (bùng kèo giờ chót).

---

# II. Audit Summary (Tóm tắt kiểm tra)

1. **Schema hiện tại**:
   * Chưa có bảng `matches` và `matchParticipants`.
   * Bảng `users` đang dùng cho Admin/Staff trong `/admin` và `/system`.
   * Bảng `customers` đã có cấu trúc auth đầy đủ (OTP, sessions, login) nhưng chưa có trường `reliabilityScore` cho người chơi phong trào.
2. **Hệ thống Modules**:
   * Hoạt động theo cơ chế cấu hình động lưu trong bảng `adminModules`. Cần seed thêm module `matches` để giữ tính đồng bộ cho dự án.
3. **Cấu trúc Route frontend**:
   * Trang chủ hiện tại của `(site)` đang render cấu trúc trang chủ động (Home Components). Để triển khai MVP, ta có thể tạo route `app/(site)/matches` chuyên dụng hoặc nhúng giao diện Danh sách kèo vào trang chủ chính thức nếu người dùng muốn làm site MVP thuần túy.

---

# III. Root Cause & Counter-Hypothesis (Nguyên nhân gốc & Giả thuyết đối chứng)

* **Vấn đề**: Dự án hiện tại là CMS thương mại/tin tức đa năng nhưng chưa được tối ưu hóa cho bài toán MVP ghép kèo real-time.
* **Nguyên nhân gốc**: Thiếu thực thể dữ liệu biểu diễn trận đấu (`matches`), người tham gia (`matchParticipants`), điểm tín nhiệm người chơi và các trang chức năng ngoài frontend để người dùng tương tác trực tiếp.
* **Giả thuyết đối chứng**: Nếu ta tạo một bảng `users` song song cho người chơi ngoài frontend thay vì dùng `customers`, ta sẽ phá vỡ kiến trúc Auth hiện tại (phải viết lại toàn bộ middleware, OTP, session handler và logic quản lý phân quyền RBAC vốn dĩ chỉ dành cho admin `/admin`). Sử dụng bảng `customers` và chỉ cần mở rộng trường dữ liệu chính là cách tối giản, an toàn và dễ bảo trì nhất.

---

# IV. Proposal (Đề xuất)

### 1. Mở rộng Schema Convex (`convex/schema.ts`)
* Thêm trường `reliabilityScore` vào bảng `customers` (mặc định khởi tạo là 100).
* Thêm bảng `matches` để lưu trữ thông tin kèo đấu.
* Thêm bảng `matchParticipants` để lưu trữ mối quan hệ người chơi - kèo đấu.

### 2. Seeding dữ liệu hệ thống (`convex/seed.ts`)
* Thêm bản ghi cấu hình cho module `matches` vào bảng `adminModules` trong danh sách seed.

### 3. Xây dựng Convex API (`convex/matches.ts`)
* Viết hàm `list` (query): Lấy danh sách các kèo đấu hoạt động, hỗ trợ tìm kiếm text và filter theo `district`, `levelRequired`.
* Viết hàm `get` (query): Lấy chi tiết một kèo đấu cụ thể kèm thông tin Host và danh sách thành viên.
* Viết hàm `create` (mutation): Tạo kèo đấu mới (chỉ dành cho khách hàng đã đăng nhập).
* Viết hàm `join` (mutation): Người chơi đăng ký tham gia kèo đấu.
* Viết hàm `approveParticipant` (mutation): Chủ thớt duyệt thành viên.
* Viết hàm `cancelJoin` (mutation): Hủy đăng ký hoặc từ chối thành viên.

### 4. Phát triển Route Frontend (`app/(site)/matches`)
* Xây dựng route chính `app/(site)/matches` làm Trang chủ săn kèo (màn hình 1).
* Xây dựng route chi tiết `app/(site)/matches/[id]` làm Trang chi tiết kèo đấu (màn hình 2).
* Xây dựng route tạo kèo `app/(site)/matches/create` làm Trang tạo kèo mới (màn hình 3).

### 5. Phát triển Trang Admin (`app/admin/bookings` tương đương -> `app/admin/matches`)
* Tạo thư mục `app/admin/matches` để cung cấp giao diện quản lý danh sách kèo đấu cho Admin hệ thống.

---

# V. Files Impacted (Tệp bị ảnh hưởng)

### Schema & Backend
* **MODIFY** [schema.ts](file:///e:/NextJS/job/job_from_system_vietadmin/badminton/convex/schema.ts)
  * *Vai trò hiện tại*: Định nghĩa tất cả các bảng dữ liệu trong Convex.
  * *Thay đổi*: Thêm trường `reliabilityScore` vào bảng `customers`. Thêm định nghĩa bảng `matches` và `matchParticipants` kèm các index tối ưu truy vấn.
* **MODIFY** [seed.ts](file:///e:/NextJS/job/job_from_system_vietadmin/badminton/convex/seed.ts)
  * *Vai trò hiện tại*: Khởi tạo dữ liệu mẫu cho hệ thống CMS.
  * *Thay đổi*: Seed thêm thông tin module `matches` vào bảng `adminModules`.
* **NEW** [matches.ts](file:///e:/NextJS/job/job_from_system_vietadmin/badminton/convex/matches.ts)
  * *Vai trò*: File mới chứa toàn bộ query và mutation để xử lý nghiệp vụ ghép kèo cầu lông.

### Public Frontend
* **NEW** [page.tsx](file:///e:/NextJS/job/job_from_system_vietadmin/badminton/app/\(site\)/matches/page.tsx)
  * *Vai trò*: Giao diện bảng tin danh sách các kèo đấu cầu lông (săn kèo), tích hợp định vị Geolocation và bộ lọc.
* **NEW** [create/page.tsx](file:///e:/NextJS/job/job_from_system_vietadmin/badminton/app/\(site\)/matches/create/page.tsx)
  * *Vai trò*: Giao diện form tạo kèo mới tinh gọn dành cho chủ thớt.
* **NEW** [\[id\]/page.tsx](file:///e:/NextJS/job/job_from_system_vietadmin/badminton/app/\(site\)/matches/\[id\]/page.tsx)
  * *Vai trò*: Giao diện chi tiết trận đấu, hiển thị thông tin sân, nút Google Maps, uy tín chủ thớt, danh sách thành viên và nút Tham gia real-time.

### Admin Dashboard
* **NEW** [matches/page.tsx](file:///e:/NextJS/job/job_from_system_vietadmin/badminton/app/admin/matches/page.tsx)
  * *Vai trò*: Trang quản trị dành cho Admin để theo dõi, chỉnh sửa và quản lý các kèo đấu trên toàn hệ thống.

---

# VI. Execution Preview (Xem trước thực thi)

1. **Đọc và chỉnh sửa Schema**: Mở rộng bảng `customers` và khai báo các bảng mới trong `schema.ts`.
2. **Seed cấu hình**: Cập nhật file seed để đăng ký module `matches` vào hệ thống.
3. **Cập nhật database**: Chạy lệnh cập nhật database của Convex để áp dụng schema mới.
4. **Phát triển Backend logic**: Viết các hàm nghiệp vụ trong file `convex/matches.ts`.
5. **Thiết lập UI Frontend**: Phát triển 3 trang giao diện site thực tế responsive chuẩn premium.
6. **Thiết lập UI Admin**: Xây dựng trang quản lý kèo đấu trong thư mục admin.
7. **Kiểm tra tĩnh**: Chạy typecheck để xác nhận không lỗi biên dịch.

---

# VII. Verification Plan (Kế hoạch kiểm chứng)

### Automated Tests
* Chạy kiểm tra typecheck tĩnh toàn hệ thống để đảm bảo tính nhất quán của TypeScript:
  `bunx tsc --noEmit`

### Manual Verification
* Đăng ký tài khoản khách hàng ở frontend, thực hiện tạo kèo mới qua giao diện tạo kèo.
* Dùng 2 tab trình duyệt ẩn danh (đăng nhập 2 tài khoản khách hàng khác nhau) để kiểm tra tính năng "Tham gia" real-time: khi tài khoản B bấm tham gia, số chỗ trống trên màn hình của tài khoản A phải giảm đi ngay lập tức mà không cần F5.
* Kiểm tra bộ lọc khoảng cách (giả lập tọa độ GPS thông qua Chrome DevTools Sensors) để xác nhận thuật toán Haversine tính toán khoảng cách chính xác.

---

# VIII. Todo

- [ ] Cập nhật file [schema.ts](file:///e:/NextJS/job/job_from_system_vietadmin/badminton/convex/schema.ts) để thêm bảng `matches`, `matchParticipants` và trường `reliabilityScore` cho `customers`.
- [ ] Cập nhật file [seed.ts](file:///e:/NextJS/job/job_from_system_vietadmin/badminton/convex/seed.ts) để seed module `matches`.
- [ ] Viết file [matches.ts](file:///e:/NextJS/job/job_from_system_vietadmin/badminton/convex/matches.ts) chứa các hàm Convex API.
- [ ] Tạo giao diện Trang chủ Săn kèo [page.tsx](file:///e:/NextJS/job/job_from_system_vietadmin/badminton/app/\(site\)/matches/page.tsx).
- [ ] Tạo giao diện Tạo kèo mới [create/page.tsx](file:///e:/NextJS/job/job_from_system_vietadmin/badminton/app/\(site\)/matches/create/page.tsx).
- [ ] Tạo giao diện Chi tiết kèo [\[id\]/page.tsx](file:///e:/NextJS/job/job_from_system_vietadmin/badminton/app/\(site\)/matches/\[id\]/page.tsx).
- [ ] Tạo trang quản trị Admin [matches/page.tsx](file:///e:/NextJS/job/job_from_system_vietadmin/badminton/app/admin/matches/page.tsx).

---

# IX. Acceptance Criteria (Tiêu chí chấp nhận)

1. **Real-time Sync**: Số lượng chỗ trống còn lại và trạng thái nút "Tham gia" cập nhật tự động lập tức (Reactive) giữa các màn hình người dùng khác nhau khi có sự kiện đăng ký hoặc hủy đăng ký.
2. **GPS / Bán kính lọc**: Có thể tính toán khoảng cách từ người dùng tới sân bằng công thức Haversine ở frontend. Nếu người dùng không bật GPS, bộ lọc Quận/Huyện đóng vai trò dự phòng và hiển thị kết quả chính xác theo quận được chọn.
3. **Độ tin cậy (Reliability Score)**: Điểm uy tín của Host được hiển thị rõ ràng dạng sao (ví dụ ⭐ 98/100).
4. **Responsive UI**: Các trang giao diện hiển thị hoàn hảo trên cả thiết bị di động (Mobile) và máy tính (Desktop), ưu tiên trải nghiệm một tay thuận tiện cho phiên bản di động.

---

# X. Risk / Rollback (Rủi ro / Hoàn tác)

* **Rủi ro**: Việc thay đổi schema của bảng `customers` có thể ảnh hưởng đến dữ liệu khách hàng cũ nếu có.
* **Giải pháp**: Dùng cơ chế tùy chọn `v.optional` cho trường mới `reliabilityScore`. Khi truy vấn thông tin khách hàng, nếu trường này không tồn tại, logic code sẽ tự động trả về giá trị mặc định là 100 (fallback). Điều này tránh được rủi ro lỗi dữ liệu và tuân thủ đúng nguyên tắc **Expand → Migrate → Contract**.
* **Rollback**: Nếu cần hoàn tác, xóa bỏ các bảng `matches`, `matchParticipants` và trường `reliabilityScore` khỏi `schema.ts`, sau đó chạy Convex deploy lại để xóa các bảng này.

---

# XI. Out of Scope (Ngoài phạm vi)

* Logic tích hợp thanh toán trực tuyến tiền cọc sân (chỉ xử lý share chi phí trực tiếp/offline).
* Chat real-time trong kèo đấu (giao tiếp thông qua số điện thoại/Zalo đính kèm của chủ thớt).
* Các bộ môn thể thao khác ngoài Cầu lông (Badminton).
