# Spec: Thêm Thời gian Đếm ngược (Countdown Timer) cho Kèo đấu Cầu lông

## I. Primer

### 1. TL;DR kiểu Feynman
- Thêm một đồng hồ đếm ngược tự động cập nhật mỗi giây trên mỗi thẻ kèo đấu.
- Giúp người dùng thấy trận đấu sắp diễn ra (cấp bách) để nhanh chóng đăng ký.
- Đồng hồ có 3 trạng thái:
  - Còn nhiều thời gian (> 24 giờ): Hiện dạng ngày và giờ (Ví dụ: "Còn 2 ngày 5 giờ").
  - Sắp diễn ra (< 24 giờ): Hiện đếm ngược chi tiết giây (Ví dụ: "Còn 05:23:14" với hiệu ứng nhấp nháy nhẹ màu cam/đỏ).
  - Đang diễn ra/Đã kết thúc: Hiện trạng thái phù hợp.

### 2. Elaboration & Self-Explanation
Yêu cầu là thêm bộ đếm ngược vào các thẻ kèo đấu ở cả giao diện trang chủ, trang danh sách kèo đấu và giao diện xem trước (preview) của admin để tăng tính hấp dẫn và thôi thúc người dùng đăng ký.
Chúng ta cần:
1. Tạo một component `MatchCountdown` dùng chung để tính toán thời gian thực và tự động render giao diện đếm ngược một cách tối ưu, tránh rò rỉ bộ nhớ.
2. Tích hợp component này vào:
   - Trang danh sách kèo đấu của khách (`app/(site)/matches/page.tsx`).
   - Component hiển thị kèo đấu ở trang chủ (`components/site/home/sections/BadmintonMatchesSection.tsx`).
   - Component xem trước (preview) trong Admin để admin chỉnh sửa cấu hình có thể trực quan nhìn thấy (`app/admin/home-components/badminton-matches/[id]/edit/page.tsx`).

### 3. Concrete Examples & Analogies
- Giống như đồng hồ đếm ngược trên các trang thương mại điện tử khi có Flash Sale (ví dụ: "Kết thúc sau 02:15:30"). Việc nhìn thấy kim giây nhảy liên tục và màu sắc chuyển sang đỏ/cam tạo tâm lý sợ bỏ lỡ cơ hội (FOMO), kích thích người dùng click "Tham gia".

---

## II. Audit Summary (Tóm tắt kiểm tra)
- Đã kiểm tra cấu trúc dữ liệu của kèo đấu trong `convex/schema.ts`, xác định trường thời gian bắt đầu là `startTime` (timestamp dạng số miliseconds) và thời gian kết thúc là `endTime`.
- Các file frontend cần sửa đổi đã được xác định:
  - `components/site/home/sections/BadmintonMatchesSection.tsx` (Card render kèo đấu trang chủ)
  - `app/(site)/matches/page.tsx` (Card render kèo đấu trang `/matches`)
  - `app/admin/home-components/badminton-matches/[id]/edit/page.tsx` (Card render kèo đấu mock ở phần preview admin)
- Sẽ tạo component mới `components/matches/MatchCountdown.tsx` để tối ưu tái sử dụng code.

---

## III. Root Cause & Counter-Hypothesis (Nguyên nhân gốc & Giả thuyết đối chứng)
- *Không áp dụng vì đây là tính năng mới, không phải sửa lỗi.*

---

## IV. Proposal (Đề xuất)
- **Giải pháp:** Tạo component `MatchCountdown` quản lý state `timeLeft` (ngày, giờ, phút, giây) sử dụng `setInterval` cập nhật mỗi giây.
- Hiển thị:
  - Nếu `startTime` lớn hơn thời gian hiện tại:
    - Nếu còn trên 24 giờ: Hiện `Còn X ngày Y giờ` (Badge màu xanh dương/slate nhã nhặn).
    - Nếu còn dưới 24 giờ: Hiện `Còn HH:MM:SS` với icon đồng hồ nhấp nháy, chữ màu cam/đỏ đậm chất "cấp bách".
  - Nếu đã qua `startTime` nhưng chưa qua `endTime` (hoặc trong vòng 2 tiếng nếu không có `endTime`): Hiện badge `Đang diễn ra` màu xanh lá.
  - Nếu đã qua `endTime`: Hiện badge `Đã diễn ra`/`Đã kết thúc`.
  - Hỗ trợ custom style/màu sắc thương hiệu (`brandColor`) qua props để đồng bộ màu sắc với thiết lập hệ thống.

---

## V. Files Impacted (Tệp bị ảnh hưởng)
1. `[NEW]` [MatchCountdown.tsx](file:///e:/NextJS/job/job_from_system_vietadmin/badminton/components/matches/MatchCountdown.tsx): Định nghĩa component đếm ngược dùng chung.
2. `[MODIFY]` [BadmintonMatchesSection.tsx](file:///e:/NextJS/job/job_from_system_vietadmin/badminton/components/site/home/sections/BadmintonMatchesSection.tsx): Import và hiển thị countdown trong card ở trang chủ.
3. `[MODIFY]` [page.tsx](file:///e:/NextJS/job/job_from_system_vietadmin/badminton/app/(site)/matches/page.tsx): Import và hiển thị countdown trong card ở trang danh sách kèo.
4. `[MODIFY]` [page.tsx](file:///e:/NextJS/job/job_from_system_vietadmin/badminton/app/admin/home-components/badminton-matches/[id]/edit/page.tsx): Import và hiển thị countdown trong card preview của Admin.

---

## VI. Execution Preview (Xem trước thực thi)
1. Tạo component `MatchCountdown` trong `components/matches/MatchCountdown.tsx`.
2. Sửa `components/site/home/sections/BadmintonMatchesSection.tsx` để chèn `MatchCountdown` vào card.
3. Sửa `app/(site)/matches/page.tsx` để chèn `MatchCountdown` vào card.
4. Sửa `app/admin/home-components/badminton-matches/[id]/edit/page.tsx` để hiển thị countdown giả lập hoặc countdown thật bằng cách truyền `startTime` mock.

---

## VII. Verification Plan (Kế hoạch kiểm chứng)
1. Xem giao diện bằng trình duyệt:
   - Vào `http://localhost:3000/matches` để xem danh sách kèo có hiển thị đếm ngược chính xác và chạy giây không.
   - Vào trang chủ để kiểm tra component `BadmintonMatchesSection`.
   - Vào admin edit page để kiểm tra preview của admin.
2. Kiểm tra log console xem có lỗi SSR hay hydration mismatch không (vì thời gian client và server lúc render lần đầu có thể lệch nhau. Cần xử lý hydration bằng cách chỉ render countdown sau khi component đã mounted ở client).

---

## VIII. Todo
- [ ] Tạo file `components/matches/MatchCountdown.tsx`
- [ ] Tích hợp vào `components/site/home/sections/BadmintonMatchesSection.tsx`
- [ ] Tích hợp vào `app/(site)/matches/page.tsx`
- [ ] Tích hợp vào `app/admin/home-components/badminton-matches/[id]/edit/page.tsx`

---

## IX. Acceptance Criteria (Tiêu chí chấp nhận)
- Hiển thị đếm ngược chính xác thời gian thực (giây giảm dần mỗi giây).
- Đảm bảo không bị hydration mismatch lỗi React.
- Badge hiển thị đẹp, rõ ràng, hài hòa với UI hiện tại, màu sắc thay đổi sinh động/cấp bách khi thời gian còn ít.
- Không gây chậm trang (memory leak do loop timer).

---

## X. Risk / Rollback (Rủi ro / Hoàn tác)
- Hydration mismatch: Giải quyết bằng cách sử dụng hook `useEffect` để kích hoạt render countdown trên client.
- Rollback: `git checkout -- <file_path>`
