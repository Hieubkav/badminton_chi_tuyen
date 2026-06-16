# I. Primer

## 1. TL;DR kiểu Feynman
- Hệ thống ghép kèo hiện tại có thể cấu hình địa chỉ theo 2 cấp (Tỉnh -> Phường/Xã) hoặc 3 cấp (Tỉnh -> Quận/Huyện -> Phường/Xã).
- Tuy nhiên, trang tìm kiếm kèo công khai (`/matches`) trước đây chỉ hiển thị cứng bộ lọc 2 dropdown (Tỉnh/Thành và Quận/Huyện). Khi cấu hình là 2 cấp, dropdown thứ hai bị rỗng và không lọc được. Khi cấu hình là 3 cấp, người dùng không thể lọc theo Phường/Xã.
- Giải pháp: Cập nhật trang `/matches` hiển thị động bộ lọc địa chính (2 dropdown cho cấu hình 2 cấp, và 3 dropdown cho cấu hình 3 cấp), đồng thời lọc chính xác kết quả khớp với các cấp đã chọn ở phía client-side sau khi nhận danh sách từ server Convex.

## 2. Elaboration & Self-Explanation
- **Vấn đề (Problem):** Cấu hình hệ thống địa chỉ trong module ghép kèo (`matches`) cho phép Admin bật 2 cấp hoặc 3 cấp. Trang tạo kèo của Admin và trang tạo kèo công khai đã được đồng bộ để hiển thị đúng 2 cấp / 3 cấp. Tuy nhiên, trang tìm kiếm và liệt kê kèo của người dùng (`http://localhost:3000/matches`) lại bị lệch pha: nó luôn hiển thị 2 select box là "Tỉnh/Thành" và "Quận/Huyện", gây ra lỗi rỗng dữ liệu khi chạy chế độ 2 cấp, hoặc thiếu bộ lọc Phường/Xã khi chạy chế độ 3 cấp.
- **Nguyên nhân (Root Cause):** File `app/(site)/matches/page.tsx` chỉ thiết kế bộ lọc cố định với hai biến trạng thái `provinceCode` và `districtCode`, đồng thời chỉ fetch dữ liệu cho `provinceList` và `districtList` mà bỏ qua `wardList` cũng như file dữ liệu 2 cấp `address-2-level.json` cho cấp Phường/Xã.
- **Hướng xử lý (Solution):** 
  - Khai báo thêm các state lưu trữ danh sách phường/xã (`wardList`), dữ liệu 2 cấp (`twoLevelData`) và giá trị phường/xã được chọn (`wardCode`).
  - Đọc đúng cấu hình `addressFormat` từ module settings để tải dữ liệu tương ứng.
  - Thiết kế lại layout của khu vực bộ lọc (Filter Panel) để co giãn linh hoạt (3 cột select nếu là 3 cấp, 2 cột select nếu là 2 cấp).
  - Tối ưu bộ lọc client-side `visibleMatches` để lọc thêm theo `provinceCode`, `districtCode` (nếu là 3 cấp), và `wardCode` đảm bảo kết quả tìm kiếm hiển thị cực kỳ chính xác theo các cấp hành chính đã chọn.

## 3. Concrete Examples & Analogies
- **Ví dụ cụ thể (Concrete Example):**
  - **Trường hợp 2 cấp (2-level):** Khi cấu hình là 2 cấp, người dùng truy cập `/matches` sẽ thấy 2 dropdown là: `Tỉnh/Thành` (Ví dụ: Hà Nội) và `Phường/Xã` (Ví dụ: Dịch Vọng Hậu). Khi chọn Hà Nội -> Dịch Vọng Hậu, danh sách kèo chỉ hiển thị các kèo tại Phường Dịch Vọng Hậu, Hà Nội.
  - **Trường hợp 3 cấp (3-level):** Khi cấu hình là 3 cấp, người dùng sẽ thấy 3 dropdown: `Tỉnh/Thành` (Ví dụ: Hà Nội) -> `Quận/Huyện` (Ví dụ: Cầu Giấy) -> `Phường/Xã` (Ví dụ: Dịch Vọng Hậu).
- **Phép ẩn dụ (Analogy):** Giống như một chiếc tủ phân loại hồ sơ. Trước đây chiếc tủ luôn chia làm 2 ngăn lớn: "Tỉnh" và "Huyện", bất kể bạn cấu hình hệ thống lưu trữ theo kiểu gì. Khi bạn dùng kiểu 2 cấp (chỉ cần Tỉnh và Xã), bạn không biết cất nhãn Xã vào đâu vì ngăn thứ 2 ghi là "Huyện" và trống rỗng. Sau khi sửa đổi, chiếc tủ sẽ tự động đổi nhãn và chia ngăn: nếu hệ thống yêu cầu 2 cấp thì tủ chia làm 2 ngăn "Tỉnh" - "Xã", nếu yêu cầu 3 cấp thì tự động mở thêm ngăn trung gian ở giữa thành "Tỉnh" - "Huyện" - "Xã".

# II. Audit Summary (Tóm tắt kiểm tra)
- Đã kiểm tra file `app/(site)/matches/page.tsx`:
  - Đang đọc `addressFormat` từ module settings của key `matches`.
  - Đang dùng `provinceCode` và `districtCode`.
  - Chưa khai báo `wardCode`, `wardList`, hay `twoLevelData`.
  - Dropdown Quận/Huyện bị rỗng hoàn toàn khi ở chế độ `2-level` do `districtList` được gán bằng `[]`.
  - Chưa lọc kết quả chi tiết theo `wardCode` trong `visibleMatches`.

# III. Root Cause & Counter-Hypothesis (Nguyên nhân gốc & Giả thuyết đối chứng)
- **Nguyên nhân gốc (Root Cause):** High Confidence. Giao diện bộ lọc địa chính trong `app/(site)/matches/page.tsx` chưa đồng bộ logic tải dữ liệu 3 cấp và hiển thị động số lượng dropdown theo cấu hình `addressFormat` của module `matches`.
- **Giả thuyết đối chứng (Counter-Hypothesis):** Nếu người dùng chọn Tỉnh/Thành hoặc Quận/Huyện, Convex API `listPublic` đã tự lọc theo chuỗi `district` (tên quận/huyện hoặc tên tỉnh). Tuy nhiên, do Convex chỉ lọc thô qua trường `district` dạng chuỗi và không nhận mã code hoặc cấp phường/xã, kết quả hiển thị trên client có thể bị dư thừa hoặc không chính xác nếu không được lọc thêm bằng mã `provinceCode`, `districtCode` và `wardCode` ở phía client-side.

# IV. Proposal (Đề xuất)
- **Giải pháp chính:**
  - Bổ sung các state địa chính cho Phường/Xã: `wardCode`, `wardList`, `twoLevelData` vào `MatchesPage`.
  - Đọc và tải đầy đủ dữ liệu địa chính tương ứng với `addressFormat` trong `useEffect`.
  - Cập nhật hàm xử lý thay đổi tỉnh/huyện để reset các cấp con tương ứng.
  - Cập nhật bộ lọc `visibleMatches` lọc thêm theo `provinceCode`, `districtCode`, và `wardCode` để kết quả chính xác 100%.
  - Cập nhật giao diện JSX để hiển thị 2 hoặc 3 dropdown select tùy theo cấu hình `addressFormat`.
  - Điều chỉnh CSS grid để phân chia không gian hiển thị cân đối trên cả Desktop và Mobile.

# V. Files Impacted (Tệp bị ảnh hưởng)
- `Sửa:` [page.tsx](file:///e:/NextJS/job/job_from_system_vietadmin/badminton/app/(site)/matches/page.tsx)
  - Vai trò hiện tại: Trang liệt kê và tìm kiếm kèo ghép cầu lông của người dùng công khai.
  - Thay đổi: Tích hợp đầy đủ logic tải và hiển thị bộ lọc địa chính 2 cấp/3 cấp động theo cấu hình module.

# VI. Execution Preview (Xem trước thực thi)
1. Khai báo các interface và kiểu dữ liệu cho địa chính (tương tự trang create).
2. Thêm các state `wardCode`, `wardList`, `twoLevelData` vào component `MatchesPage`.
3. Sửa hàm `loadAddressData` trong `useEffect` để fetch đầy đủ file wards hoặc dữ liệu 2 cấp.
4. Cài đặt các hàm `handleProvinceChange`, `handleDistrictChange` và `handleWardChange` để quản lý trạng thái chọn lọc địa chính.
5. Cập nhật `visibleMatches` để bổ sung điều kiện lọc client-side theo `provinceCode`, `districtCode` (khi ở chế độ 3-level) và `wardCode`.
6. Cập nhật phần giao diện JSX hiển thị các select box theo cấu hình `addressFormat`.

# VII. Verification Plan (Kế hoạch kiểm chứng)
- **Kiểm chứng tĩnh (Static Verification):** Chạy `bunx tsc --noEmit` để đảm bảo không có lỗi kiểu dữ liệu TypeScript.
- **Kiểm chứng thủ công (Manual Verification):**
  - Khi module `matches` bật cấu hình `2-level`: Truy cập `/matches`, kiểm tra bộ lọc hiển thị 2 select box: Tỉnh/Thành và Phường/Xã. Chọn Tỉnh/Thành -> Phường/Xã tương ứng và kiểm tra danh sách kèo được lọc chính xác.
  - Khi module `matches` bật cấu hình `3-level`: Truy cập `/matches`, kiểm tra bộ lọc hiển thị 3 select box: Tỉnh/Thành, Quận/Huyện, Phường/Xã. Kiểm tra chọn lọc hoạt động đúng phân cấp.

# VIII. Todo
- [ ] Cập nhật các kiểu dữ liệu và state địa chính trong `app/(site)/matches/page.tsx`.
- [ ] Cập nhật hàm `useEffect` tải file JSON địa chính theo module settings.
- [ ] Triển khai các hàm xử lý sự kiện thay đổi tỉnh/huyện/xã.
- [ ] Cập nhật logic lọc client-side trong `visibleMatches`.
- [ ] Thiết kế lại layout của khu vực bộ lọc địa chính trong mã JSX.
- [ ] Chạy kiểm tra TypeScript `bunx tsc --noEmit` để xác nhận thành công.

# IX. Acceptance Criteria (Tiêu chí chấp nhận)
- Trang `/matches` tự động thay đổi cấu trúc bộ lọc địa chỉ theo cấu hình module (2 cấp hoặc 3 cấp).
- Không bị rỗng dữ liệu dropdown ở chế độ 2 cấp.
- Lọc chính xác các kèo đấu khớp với các mã Tỉnh, Huyện, Xã đã chọn.
- Dự án build thành công và typecheck pass.

# X. Risk / Rollback (Rủi ro / Hoàn tác)
- **Rủi ro:** Lỗi TypeScript không khớp kiểu dữ liệu giữa các file JSON hoặc state.
- **Hoàn tác:** Sử dụng lệnh `git checkout app/(site)/matches/page.tsx` để khôi phục trạng thái ban đầu của trang.

# XI. Out of Scope (Ngoài phạm vi)
- Không thay đổi Convex API `listPublic` để tránh làm ảnh hưởng đến hiệu năng truy vấn database hoặc thay đổi index hiện có, do bộ lọc client-side trên kết quả trả về đã đủ nhanh và chính xác (kết quả trả về được giới hạn bằng `matchesPerPage` mặc định 20 kèo).
