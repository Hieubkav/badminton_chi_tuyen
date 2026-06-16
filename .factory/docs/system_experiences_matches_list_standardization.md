# I. Primer

## 1. TL;DR kiểu Feynman
- Hệ thống có một chuẩn hóa chung cho các trang danh sách trải nghiệm (`*-list`). Các trang này đều có route dạng `/system/experiences/*-list`, key settings dạng `*_list_ui`, và hỗ trợ cấu hình đồng nhất: kiểu hiển thị (layoutStyle), số cột desktop (gridColumns), bo góc (cornerRadius) và các nút bấm đi kèm.
- Trang Ghép kèo (`matches`) hiện tại đang lệch chuẩn: dùng route `/system/experiences/matches`, key settings `matches_ui`, và thiếu các nút cấu hình số cột hay bo góc trên trang quản lý.
- Giải pháp:
  1. Đổi tên thư mục `app/system/experiences/matches` thành `app/system/experiences/matches-list`.
  2. Đổi key settings trên toàn bộ dự án từ `matches_ui` thành `matches_list_ui`.
  3. Cập nhật trang quản lý `matches-list/page.tsx` bổ sung đầy đủ các select cấu hình: Số cột desktop (3 hoặc 4 cột) và Bo góc (Không bo, bo ít, bo nhiều) đồng bộ với giao diện của `products-list`.
  4. Cập nhật trang tìm kiếm kèo công khai (`/matches`) để render số cột và bo góc động theo đúng cấu hình này.

## 2. Elaboration & Self-Explanation
- **Vấn đề (Problem):** Người dùng muốn các trang home-components và cấu trúc danh sách trải nghiệm hệ thống phải nhất quán với chuẩn chung của `products-list`. Hiện tại, module Ghép kèo (`matches`) đang dùng cấu trúc đặt tên thư mục và key settings riêng (`matches_ui`), đồng thời thiếu cấu hình số cột và bo góc trên form của admin, dẫn đến việc không thể đồng bộ hóa cấu hình chung từ bảng điều khiển `/system/experiences`.
- **Nguyên nhân (Root Cause):** Trang `/system/experiences/matches` được xây dựng như một trang cấu hình riêng lẻ thời kỳ đầu, chưa áp dụng các component điều khiển dùng chung (như `SelectRow` cho số cột, bo góc) và chưa đồng bộ hóa tên file/key settings theo quy chuẩn `*-list` của dự án.
- **Hướng xử lý (Solution):**
  - Thực hiện đổi tên folder `matches` -> `matches-list`.
  - Thay đổi toàn bộ các tham chiếu `matches_ui` thành `matches_list_ui` trong database queries và React hooks.
  - Định nghĩa lại type `MatchesConfig` chứa thêm `gridColumns: number` và `cornerRadius: 'none' | 'sm' | 'lg'`.
  - Thiết kế lại trang cấu hình `/system/experiences/matches-list/page.tsx` sử dụng form control đồng bộ với `products-list` (thêm các panel chọn số cột, bo góc, preview trực quan).
  - Cập nhật trang public `/matches` áp dụng class Tailwind CSS động theo `gridColumns` và `cornerRadius` lấy ra từ hook `useMatchesConfig()`.

## 3. Concrete Examples & Analogies
- **Ví dụ cụ thể (Concrete Example):**
  - **Trước khi sửa:** Trang `/matches` công khai luôn hiển thị 3 cột và bo góc tròn nhiều (`rounded-2xl`). Khi Admin bấm nút "Áp dụng tất cả bo góc thành BỎ BO GÓC" ở trang tổng quan, Ghép kèo không thay đổi gì cả.
  - **Sau khi sửa:** Khi Admin chọn 4 cột và "Không bo góc" ở trang quản lý, trang `/matches` sẽ tự động hiển thị 4 cột kèo đấu trên mỗi hàng ngang và các thẻ kèo đấu sẽ vuông vức (không bo góc), hoàn toàn đồng bộ với các danh sách sản phẩm hay bài viết.
- **Phép ẩn dụ (Analogy):** Giống như bạn đang quản lý một chuỗi cửa hàng. Các cửa hàng quần áo, giày dép, túi xách đều có biển hiệu đồng màu và kích thước kệ treo giống nhau (chuẩn list). Riêng cửa hàng cầu lông lại dùng kích thước kệ khác và treo biển hiệu kiểu khác. Chúng ta cần thiết kế lại tủ kệ và biển hiệu của cửa hàng cầu lông theo đúng quy chuẩn chung của chuỗi để khách hàng có trải nghiệm nhất quán khi mua sắm.

# II. Audit Summary (Tóm tắt kiểm tra)
- File `app/system/experiences/matches/page.tsx`:
  - Đang cấu hình `showLevel`, `showPrice`, `showDistance`, `showHostRating`, `layoutStyle`.
  - Thiếu `gridColumns` và `cornerRadius`.
- File `lib/experiences/useSiteConfig.ts` (hàm `useMatchesConfig`):
  - Đang đọc key `matches_ui` và chỉ map 5 trường cũ.
- File `app/(site)/matches/page.tsx`:
  - Đang code cứng grid 3 cột (`lg:grid-cols-3`) và góc bo card (`rounded-2xl`).
- File `convex/experiences.ts`:
  - Khai báo href là `/system/experiences/matches` và title là "Trải nghiệm Ghép kèo".

# III. Root Cause & Counter-Hypothesis (Nguyên nhân gốc & Giả thuyết đối chứng)
- **Nguyên nhân gốc (Root Cause):** High Confidence. Cấu trúc route, key settings và form controls của Ghép kèo chưa được chuẩn hóa theo định dạng `*-list` và chưa áp dụng các tham số layout động (`gridColumns`, `cornerRadius`).
- **Giả thuyết đối chứng (Counter-Hypothesis):** Nếu chỉ đổi tên folder mà không đổi key settings `matches_ui` -> `matches_list_ui` hoặc ngược lại, các API frontend/backend sẽ bị lệch pha và gây lỗi không tải được cấu hình từ DB. Do đó cần đổi đồng thời cả folder, route, key settings và wiring logic.

# IV. Proposal (Đề xuất)
- **Giải pháp chính:**
  1. Sử dụng lệnh shell di chuyển/đổi tên folder `app/system/experiences/matches` thành `app/system/experiences/matches-list`.
  2. Sửa `convex/experiences.ts` cập nhật `href` thành `/system/experiences/matches-list` và `title` thành "Danh sách Ghép kèo" để nhất quán.
  3. Sửa `app/system/experiences/page.tsx` đổi key `matches_ui` -> `matches_list_ui` và editorUrl -> `/system/experiences/matches-list`.
  4. Sửa `lib/experiences/useSiteConfig.ts` đổi key query thành `matches_list_ui`, thêm `gridColumns` và `cornerRadius` vào schema `MatchesConfig`.
  5. Thiết kế lại `app/system/experiences/matches-list/page.tsx` (sau khi đổi tên folder):
     - Định nghĩa `MatchesExperienceConfig` mới.
     - Thêm điều khiển `gridColumns` và `cornerRadius` vào form editor.
     - Cập nhật matches preview render theo số cột và bo góc tương ứng.
  6. Sửa `app/(site)/matches/page.tsx` áp dụng `matchesConfig.gridColumns` và `matchesConfig.cornerRadius` vào CSS classes.

# V. Files Impacted (Tệp bị ảnh hưởng)
- `Di chuyển & Sửa:` [page.tsx](file:///e:/NextJS/job/job_from_system_vietadmin/badminton/app/system/experiences/matches/page.tsx) -> [page.tsx](file:///e:/NextJS/job/job_from_system_vietadmin/badminton/app/system/experiences/matches-list/page.tsx)
  - Vai trò: Trang quản lý trải nghiệm Ghép kèo.
  - Thay đổi: Đổi tên folder và cập nhật giao diện cấu hình chuẩn hóa (gridColumns, cornerRadius).
- `Sửa:` [experiences.ts](file:///e:/NextJS/job/job_from_system_vietadmin/badminton/convex/experiences.ts)
  - Vai trò: Khai báo tĩnh danh sách trải nghiệm hệ thống ở backend.
  - Thay đổi: Đổi href và title của Ghép kèo.
- `Sửa:` [page.tsx](file:///e:/NextJS/job/job_from_system_vietadmin/badminton/app/system/experiences/page.tsx)
  - Vai trò: Trang tổng hợp quản lý trải nghiệm.
  - Thay đổi: Cập nhật key settings `matches_list_ui` và route mới.
- `Sửa:` [useSiteConfig.ts](file:///e:/NextJS/job/job_from_system_vietadmin/badminton/lib/experiences/useSiteConfig.ts)
  - Vai trò: Hook tiện ích đọc cấu hình trải nghiệm ở frontend.
  - Thay đổi: Cập nhật key settings `matches_list_ui` và kiểu trả về.
- `Sửa:` [page.tsx](file:///e:/NextJS/job/job_from_system_vietadmin/badminton/app/(site)/matches/page.tsx)
  - Vai trò: Trang tìm kiếm kèo công khai.
  - Thay đổi: Áp dụng gridColumns và cornerRadius động vào layout.

# VI. Execution Preview (Xem trước thực thi)
1. Chạy lệnh đổi tên thư mục `matches` -> `matches-list`.
2. Cập nhật `convex/experiences.ts` và chạy Convex deploy.
3. Cập nhật `lib/experiences/useSiteConfig.ts` cập nhật hook `useMatchesConfig`.
4. Cập nhật `app/system/experiences/page.tsx`.
5. Cập nhật `app/system/experiences/matches-list/page.tsx`.
6. Cập nhật `app/(site)/matches/page.tsx`.
7. Chạy typecheck và kiểm tra.

# VII. Verification Plan (Kế hoạch kiểm chứng)
- **Kiểm chứng tĩnh (Static Verification):** Chạy `bunx tsc --noEmit` để đảm bảo không lỗi kiểu dữ liệu.
- **Kiểm chứng thủ công (Manual Verification):**
  - Vào `/system/experiences`, chọn tab "Cấu hình nhanh", chọn Số cột = 4, Bo góc = BỎ BO GÓC cho Ghép kèo, bấm Lưu.
  - Truy cập `/matches` công khai, kiểm tra xem giao diện có đổi thành 4 cột và card vuông vắn hay không.

# VIII. Todo
- [ ] Chạy lệnh đổi tên thư mục `matches` thành `matches-list`.
- [ ] Cập nhật file `convex/experiences.ts`.
- [ ] Cập nhật file `lib/experiences/useSiteConfig.ts`.
- [ ] Cập nhật file `app/system/experiences/page.tsx`.
- [ ] Cập nhật file `app/system/experiences/matches-list/page.tsx`.
- [ ] Cập nhật file `app/(site)/matches/page.tsx`.
- [ ] Chạy kiểm tra TypeScript `bunx tsc --noEmit`.
- [ ] Thực hiện commit mã nguồn.

# IX. Acceptance Criteria (Tiêu chí chấp nhận)
- URL trang quản lý ghép kèo đổi thành `/system/experiences/matches-list`.
- Key settings đổi thành `matches_list_ui`.
- Trang quản lý matches-list có form cấu hình gridColumns và cornerRadius giống `products-list`.
- Trang public `/matches` hiển thị đúng gridColumns và cornerRadius động.
- Dự án build thành công và typecheck pass.

# X. Risk / Rollback (Rủi ro / Hoàn tác)
- **Rủi ro:** Lỗi đường dẫn tương đối khi đổi tên thư mục.
- **Hoàn tác:** Đổi tên thư mục ngược lại và dùng `git checkout` để hoàn tác code.

# XI. Out of Scope (Ngoài phạm vi)
- Không thay đổi các database schema của matches vì settings được lưu động dạng JSON.
