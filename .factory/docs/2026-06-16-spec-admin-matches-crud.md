# Spec: Thêm tính năng CRUD (Tạo mới & Chỉnh sửa) cho Quản trị Kèo đấu cầu lông

## I. Primer

### 1. TL;DR kiểu Feynman
- Hiện tại, trang quản trị `/admin/matches` chỉ cho phép xem danh sách, hủy, hoàn thành và xóa kèo mà không thể tạo mới hay sửa đổi thông tin chi tiết (địa điểm, giá cả, thời gian, chủ thớt). 
- Chúng ta sẽ bổ sung các API (mutation/query) ở Backend để tạo, sửa và lấy chi tiết kèo dưới quyền Admin.
- Ở Frontend, thay vì dùng popup modal, chúng ta sẽ tạo các trang riêng biệt `/admin/matches/create` và `/admin/matches/[id]/edit` để đảm bảo trải nghiệm nhất quán với hệ thống quản trị chung của website.

### 2. Elaboration & Self-Explanation
Admin cần có toàn quyền kiểm soát dữ liệu của hệ thống ghép kèo (Moderate). Thay vì chỉ có các nút thao tác nhanh (Hủy, Hoàn thành, Xóa) và popup, Admin cần giao diện trang riêng biệt để thao tác thoải mái:
- **Tạo kèo hộ khách hàng:** Ở trang `/admin/matches/create`, Admin chọn khách hàng làm chủ thớt và điền các thông tin.
- **Sửa thông tin chi tiết:** Ở trang `/admin/matches/[id]/edit`, Admin sửa toàn bộ thông tin của kèo đã có.
Để thực hiện việc này, chúng ta:
1. Thêm các Convex mutation `createAdmin` và `updateAdmin` và query `getById` ở Backend.
2. Xây dựng trang `app/admin/matches/create/page.tsx` và `app/admin/matches/[id]/edit/page.tsx` chứa Form chỉnh sửa/tạo mới, tích hợp bộ chọn Khách hàng (Host picker) load từ API `api.customers.listAdminWithOffset` cùng bộ chọn khu vực Tỉnh/Thành, Quận/Huyện động dựa theo cấu hình hiển thị địa chỉ của website.

### 3. Concrete Examples & Analogies
- **Ví dụ cụ thể:** Khi Admin bấm nút "Tạo kèo mới" ở trang danh sách `/admin/matches`, trình duyệt chuyển hướng đến `/admin/matches/create`. Điền xong thông tin và bấm "Tạo kèo", hệ thống lưu thành công và quay lại trang danh sách. Khi bấm "Sửa" ở một dòng, Admin được chuyển đến `/admin/matches/12345/edit` để chỉnh sửa.
- **Analogy:** Thay vì điền biểu mẫu trên một mảnh giấy nhỏ dán tạm thời (popup), nay Admin có hẳn một tập hồ sơ riêng (trang riêng) để điền thông tin chi tiết thoải mái.

---

## II. Audit Summary (Tóm tắt kiểm tra)

- **Backend (`convex/matches.ts`):** Chỉ có mutation `create` (dùng token đăng nhập của khách hàng), đã bổ sung thêm query `getById` và các mutation `createAdmin`, `updateAdmin`.
- **Frontend (`app/admin/matches/page.tsx`):**
  - Cần bọc nút Tạo mới và nút Sửa bằng component `Link` để chuyển hướng.
  - Xóa bỏ popup Dialog code nháp.
  - Tạo mới các thư mục `create/` và `[id]/edit/` để chứa trang form riêng biệt.

---

## III. Root Cause & Counter-Hypothesis (Nguyên nhân gốc & Giả thuyết đối chứng)

- **Nguyên nhân:** Người dùng muốn trải nghiệm đồng nhất với các tài nguyên khác (như products, promotions, posts) sử dụng trang tạo/sửa riêng biệt thay vì popup modal.
- **Giải pháp:** Thiết kế các trang riêng và chuyển hướng bằng next/link.

---

## IV. Proposal (Đề xuất)

### 1. Backend: Bổ sung các API vào `convex/matches.ts`
- **`createAdmin`**: Tạo kèo dưới quyền admin (sử dụng hostId).
- **`updateAdmin`**: Chỉnh sửa chi tiết kèo.
- **`getById`**: Lấy thông tin kèo theo id.

### 2. Frontend: Thêm các trang riêng biệt
- **`app/admin/matches/page.tsx`**: Chuyển hướng Tạo mới -> `/admin/matches/create` và Sửa -> `/admin/matches/[id]/edit`.
- **`app/admin/matches/create/page.tsx`**: Trang tạo mới kèo đấu.
- **`app/admin/matches/[id]/edit/page.tsx`**: Trang chỉnh sửa kèo đấu.

---

## V. Files Impacted (Tệp bị ảnh hưởng)

- `Sửa:` [convex/matches.ts](file:///e:/NextJS/job/job_from_system_vietadmin/badminton/convex/matches.ts)
  - Vai trò hiện tại: Quản lý API truy vấn và thao tác trên kèo đấu.
  - Thay đổi: Bổ sung mutation `createAdmin`, `updateAdmin` và query `getById`.
- `Sửa:` [app/admin/matches/page.tsx](file:///e:/NextJS/job/job_from_system_vietadmin/badminton/app/admin/matches/page.tsx)
  - Vai trò hiện tại: Giao diện quản lý kèo đấu của Admin.
  - Thay đổi: Cập nhật link điều hướng.
- `Thêm:` [app/admin/matches/create/page.tsx](file:///e:/NextJS/job/job_from_system_vietadmin/badminton/app/admin/matches/create/page.tsx)
  - Vai trò hiện tại: Không có.
  - Thay đổi: Tạo mới trang tạo kèo.
- `Thêm:` [app/admin/matches/[id]/edit/page.tsx](file:///e:/NextJS/job/job_from_system_vietadmin/badminton/app/admin/matches/[id]/edit/page.tsx)
  - Vai trò hiện tại: Không có.
  - Thay đổi: Tạo mới trang sửa kèo.

---

## VI. Execution Preview (Xem trước thực thi)

```mermaid
sequenceDiagram
    actor Admin
    participant List as Admin Matches Page
    participant FormPage as Create/Edit Page
    participant Convex as Convex backend

    Admin->>List: Bấm Tạo mới / Sửa
    List->>FormPage: Chuyển hướng route (/create hoặc /[id]/edit)
    FormPage->>Convex: Load dữ liệu (customers và match nếu edit)
    Admin->>FormPage: Nhập thông tin & bấm Lưu
    FormPage->>Convex: Gọi createAdmin/updateAdmin
    Convex->>List: Redirect về trang danh sách
```

---

## VII. Verification Plan (Kế hoạch kiểm chứng)

### Automated Tests
- Đảm bảo build pass, không lỗi lint/typecheck.

### Manual Verification
1. Truy cập `/admin/matches`.
2. Bấm nút **"Tạo kèo mới"**:
   - Web chuyển hướng sang `/admin/matches/create`.
   - Chọn chủ thớt, điền thông tin và bấm Tạo.
   - Kiểm tra chuyển hướng lại về danh sách và kèo mới xuất hiện.
3. Bấm nút **"Sửa"** (icon `Edit2`) trên một dòng kèo đấu:
   - Web chuyển hướng sang `/admin/matches/[id]/edit` với dữ liệu load sẵn.
   - Thay đổi thông tin, bấm Lưu và kiểm tra kết quả cập nhật thành công.

---

## VIII. Todo

- [x] Thêm query `getById` và các mutation `createAdmin`, `updateAdmin` vào `convex/matches.ts`.
- [x] Cập nhật liên kết điều hướng trong `app/admin/matches/page.tsx`.
- [x] Viết code cho trang tạo kèo mới `app/admin/matches/create/page.tsx`.
- [x] Viết code cho trang sửa kèo `app/admin/matches/[id]/edit/page.tsx`.

---

## IX. Acceptance Criteria (Tiêu chí chấp nhận)

- Giao diện tạo và sửa được tách ra thành các trang riêng biệt `/create` và `/[id]/edit`.
- Không sử dụng popup modal để điền thông tin.
- Mọi chức năng CRUD hoạt động trơn tru.

---

## X. Risk / Rollback (Rủi ro / Hoàn tác)

- **Rủi ro:** Khi chuyển hướng, cần import router/link chuẩn của Next.js (`next/link` và `next/navigation`).
- **Hoàn tác:** `git restore` và xóa các file mới tạo trong `create/` và `[id]/`.
