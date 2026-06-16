# I. Primer

## 1. TL;DR kiểu Feynman
- Trang cấu hình "Trải nghiệm hệ thống" (`/system/experiences`) có phần "Cấu hình danh sách" cho phép quản lý nhanh các thuộc tính giao diện (layout, số cột, bo góc, chế độ tối...) của các danh sách bài viết, tài nguyên, khóa học...
- Tuy nhiên, tính năng Ghép kèo (`matches`) hiện tại mới chỉ có trang cấu hình chi tiết mà chưa được liên kết vào bảng quản lý tổng hợp và tab "Cấu hình nhanh" của trang `/system/experiences`.
- Giải pháp: Bổ sung cấu hình nhanh cho Ghép kèo (`matches_ui`) vào mảng `CONFIG_ITEMS`, tích hợp load và save settings cho matches trong trang tổng hợp `/system/experiences/page.tsx`.

## 2. Elaboration & Self-Explanation
- **Vấn đề (Problem):** Khi Admin truy cập vào `http://localhost:3000/system/experiences`, họ thấy danh sách các module như Bài viết, Tài nguyên, Khóa học, Dịch vụ, Dự án, Sản phẩm ở tab "Cấu hình nhanh" (để đổi hàng loạt layout Grid/List, số cột hiển thị...). Nhưng module Ghép kèo (`matches`) vừa được phát triển lại bị bỏ sót, không xuất hiện ở bảng cấu hình nhanh này, mặc dù trang cấu hình chi tiết cho nó (`/system/experiences/matches`) đã tồn tại.
- **Nguyên nhân (Root Cause):** File `app/system/experiences/page.tsx` khai báo tĩnh danh sách các cấu hình nhanh trong mảng hằng số `CONFIG_ITEMS` và thực hiện truy vấn settings riêng lẻ cho từng module được khai báo ở đây, dẫn đến việc thiếu đồng bộ khi có module mới.
- **Hướng xử lý (Solution):** 
  - Khai báo thêm cấu hình Ghép kèo (`matches`) vào `CONFIG_ITEMS` sử dụng settings key `matches_ui` và icon `RacketIcon`.
  - Bổ sung `matchesSetting` (sử dụng query `api.settings.getByKey`) cùng với logic khởi tạo, so sánh thay đổi (`hasChanges`), cập nhật hàng loạt (`handleApplyAll...`) và lưu cơ sở dữ liệu (`handleSaveAll`) cho module ghép kèo.

## 3. Concrete Examples & Analogies
- **Ví dụ cụ thể (Concrete Example):**
  - Trước đây, khi Admin bấm nút "Áp dụng tất cả thành dạng Lưới (Grid)", chỉ có 6 module cũ thay đổi, còn Ghép kèo vẫn giữ nguyên. Sau khi cập nhật, Ghép kèo sẽ cùng thay đổi theo cấu hình chung, và Admin có thể đổi nhanh layout hoặc chỉnh sửa nút bấm "Xem chi tiết/Chi tiết" của Ghép kèo ngay tại trang tổng quan này mà không cần truy cập sâu vào trang con `/system/experiences/matches`.
- **Phép ẩn dụ (Analogy):** Giống như một bảng điều khiển ánh sáng tổng hợp trong một rạp hát. Bạn mới lắp thêm một chiếc đèn sân khấu mới (đèn ghép kèo). Đèn hoạt động tốt bằng công tắc riêng, nhưng trên bảng điều khiển trung tâm (experiences page) chưa được nối dây vào các nút bấm tổng hợp "Bật toàn bộ đèn", "Chuyển màu toàn bộ". Chúng ta cần nối dây chiếc đèn mới này vào bảng điều khiển trung tâm.

# II. Audit Summary (Tóm tắt kiểm tra)
- Đã kiểm tra file `app/system/experiences/page.tsx`:
  - Mảng `CONFIG_ITEMS` có 6 phần tử.
  - Các hàm load setting và lưu setting (`setMultipleSettings`) đang code cứng 6 module cũ.
  - Cần thêm module thứ 7 là `matches` với settings key là `matches_ui`.
- Đã kiểm tra file `convex/experiences.ts`:
  - Đã có khai báo `SystemExperience` cho Matches trong `systemExperiences` với `href: "/system/experiences/matches"`. Do đó, trang Hub chung đã hiển thị icon Ghép kèo, chỉ thiếu ở tab Cấu hình nhanh danh sách.

# III. Root Cause & Counter-Hypothesis (Nguyên nhân gốc & Giả thuyết đối chứng)
- **Nguyên nhân gốc (Root Cause):** High Confidence. Do thiếu cấu hình `matches` trong danh sách `CONFIG_ITEMS` và các hooks quản lý trạng thái settings tương ứng trong file `app/system/experiences/page.tsx`.
- **Giả thuyết đối chứng (Counter-Hypothesis):** Nếu chỉ thêm `matches` vào `CONFIG_ITEMS` mà không thêm logic query và mutation trong React component `ExperiencesPage`, trang web sẽ gặp lỗi biên dịch TypeScript do thiếu thuộc tính trong state `localLayouts` hoặc bị lỗi Runtime do query trả về `undefined`.

# IV. Proposal (Đề xuất)
- **Giải pháp chính:**
  - Thêm `matches` vào mảng `CONFIG_ITEMS` trong `app/system/experiences/page.tsx`.
  - Khai báo thêm hook `useQuery` để lấy settings `matches_ui` từ Convex.
  - Cập nhật state và logic lưu trữ settings `matches` trong component `ExperiencesPage`.
  - Đồng bộ logic save, apply all, hasChanges cho `matches`.

# V. Files Impacted (Tệp bị ảnh hưởng)
- `Sửa:` [page.tsx](file:///e:/NextJS/job/job_from_system_vietadmin/badminton/app/system/experiences/page.tsx)
  - Vai trò hiện tại: Trang tổng hợp quản lý trải nghiệm hệ thống `/system/experiences`.
  - Thay đổi: Tích hợp cấu hình nhanh cho Ghép kèo (`matches_ui`).

# VI. Execution Preview (Xem trước thực thi)
1. Thêm bản ghi `matches` vào `CONFIG_ITEMS`.
2. Khai báo `matchesSetting` bằng `useQuery`.
3. Bổ sung `matches` vào logic kiểm tra `isLoaded` và khởi tạo state ban đầu.
4. Cập nhật logic `hasChanges` so sánh thêm `matches`.
5. Cập nhật mutation lưu `matches_ui` trong hàm `handleSaveAll`.
6. Cập nhật các hàm `handleApplyAll...` để gán giá trị cho key `matches`.
7. Chạy typecheck và kiểm tra kết quả.

# VII. Verification Plan (Kế hoạch kiểm chứng)
- **Kiểm chứng tĩnh (Static Verification):** Chạy `bunx tsc --noEmit` để đảm bảo không lỗi kiểu dữ liệu TypeScript.
- **Kiểm chứng thủ công (Manual Verification):**
  - Truy cập `http://localhost:3000/system/experiences`, mở tab "Cấu hình nhanh" (Layout Config).
  - Kiểm tra xem dòng "Ghép kèo" đã xuất hiện chưa.
  - Thay đổi cấu hình của Ghép kèo (Ví dụ: chuyển sang List, hoặc sửa chữ nút chi tiết), bấm Lưu và kiểm tra xem dữ liệu được lưu thành công vào database.

# VIII. Todo
- [ ] Bổ sung phần tử `matches` vào hằng số `CONFIG_ITEMS`.
- [ ] Khai báo và tích hợp `matchesSetting` query.
- [ ] Cập nhật React component state và lifecycle (`useEffect` khởi tạo).
- [ ] Triển khai cập nhật logic lưu settings (`handleSaveAll`) và hasChanges.
- [ ] Cập nhật các hàm apply all.
- [ ] Thực hiện kiểm tra kiểu dữ liệu và commit mã nguồn.

# IX. Acceptance Criteria (Tiêu chí chấp nhận)
- Module Ghép kèo xuất hiện đầy đủ trong tab Layout Config của `/system/experiences`.
- Cấu hình của Ghép kèo được lưu thành công khi bấm "Lưu thay đổi".
- Không có lỗi build/typecheck.

# X. Risk / Rollback (Rủi ro / Hoàn tác)
- **Rủi ro:** Lỗi TypeScript do ép kiểu không khớp với các module khác.
- **Hoàn tác:** `git checkout app/system/experiences/page.tsx` để rollback.

# XI. Out of Scope (Ngoài phạm vi)
- Không thay đổi backend Convex API của settings vì database đã hỗ trợ lưu key động bất kỳ.
