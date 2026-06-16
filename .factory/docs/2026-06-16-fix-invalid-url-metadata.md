# I. Primer

## 1. TL;DR kiểu Feynman
* **Vấn đề:** Khi website tải trang, Next.js cố gắng tạo cấu trúc SEO Metadata. Nó lấy địa chỉ web (URL) được cấu hình trong cơ sở dữ liệu hoặc từ cấu hình máy chủ. Tuy nhiên, nếu địa chỉ web này không hợp lệ (ví dụ: chuỗi rỗng `""` hoặc thiếu phần đầu `https://` như `"localhost:3000"`), hàm dựng sẵn `new URL()` của Javascript sẽ bị lỗi ("Invalid URL") và làm sập toàn bộ trang web (lỗi màn hình trắng 500).
* **Giải pháp:** Chúng ta sẽ sửa hàm xử lý địa chỉ web để:
  1. Nếu địa chỉ thiếu `http://` hoặc `https://`, chúng ta sẽ tự động thêm `https://` vào trước.
  2. Bọc hàm chuyển đổi địa chỉ bằng khối bảo vệ `try-catch`. Nếu có lỗi xảy ra, nó sẽ chỉ in ra log cảnh báo và trả về giá trị an toàn thay vì làm sập trang.

## 2. Elaboration & Self-Explanation
Lỗi xảy ra tại `new URL(baseUrl)` trong `lib/seo/metadata.ts`. Lớp `URL` của JavaScript yêu cầu một địa chỉ tuyệt đối (absolute URL) và sẽ ném ra ngoại lệ `TypeError: Invalid URL` nếu tham số truyền vào không hợp lệ. 

Mặc dù trong môi trường Production thực tế, địa chỉ web có thể được cấu hình đúng trong Convex DB (ví dụ: `"https://badminton-chi-tuyen.vercel.app/"`), nhưng trong môi trường chạy thử nghiệm dưới máy cục bộ (Local Development) hoặc khi Convex chưa được kết nối hoàn chỉnh, hàm lấy cài đặt `getSiteSettings()` có thể trả về giá trị mặc định trống. Hơn nữa, biến môi trường `process.env.NEXT_PUBLIC_SITE_URL` thường không có hoặc bị cấu hình thiếu giao thức (chỉ ghi `"localhost:3000"`).

Hệ thống Next.js sử dụng Metadata ở layout cao nhất (`app/(site)/layout.tsx`), do đó bất kỳ lỗi nghiêm trọng nào xảy ra tại đây đều dẫn đến việc sập toàn bộ ứng dụng ở phía máy chủ (SSR). Việc chuẩn hóa URL đầu vào và bọc logic phân tích URL trong khối an toàn `try-catch` là giải pháp bền vững để đảm bảo ứng dụng không bao giờ bị sập vì lý do lỗi cấu hình SEO.

## 3. Concrete Examples & Analogies
* **Ví dụ cụ thể:**
  * Nếu `baseUrl` là `"localhost:3000"`, `new URL("localhost:3000")` sẽ báo lỗi `TypeError: Invalid URL`. Sau khi sửa, nó sẽ tự động được chuẩn hóa thành `https://localhost:3000` và phân tích thành công.
  * Nếu `baseUrl` là `""` (chuỗi rỗng), hệ thống sẽ fallback về `https://example.com` thay vì để `new URL("")` gây sập.
* **Hình ảnh tương tự đời thường:**
  * Giống như việc bạn gửi thư qua bưu điện. Bưu điện yêu cầu địa chỉ phải có ghi rõ tên nước (ví dụ: "Việt Nam"). Nếu bạn chỉ ghi mỗi "Hà Nội" mà không ghi nước nào, bưu điện (tương đương với `new URL`) sẽ vứt bỏ lá thư của bạn vì không biết gửi đi đâu. Giải pháp của chúng ta là cài một bộ phận kiểm tra tự động trước khi gửi: nếu thiếu tên nước thì tự điền thêm "Việt Nam" vào, và nếu địa chỉ vẫn quá kỳ quặc không đọc nổi, bưu điện sẽ tạm để phong thư đó sang một bên (trả về `undefined`) chứ không đóng cửa cả bưu cục (sập cả trang web).

# II. Audit Summary (Tóm tắt kiểm tra)

* Lỗi runtime `TypeError: Invalid URL` xảy ra tại hàm `buildMetadataBase` ở dòng 64 trong tệp [metadata.ts](file:///e:/NextJS/job/job_from_system_vietadmin/badminton/lib/seo/metadata.ts).
* Hàm này được gọi thông qua `buildSeoMetadata` trong quá trình chuẩn bị metadata cho layout chính [layout.tsx](file:///e:/NextJS/job/job_from_system_vietadmin/badminton/app/(site)/layout.tsx) dòng 31.
* Trạng thái dữ liệu Convex ở môi trường hiện tại:
  * `site_url` trong DB là `"https://badminton-chi-tuyen.vercel.app/"`.
  * Tuy nhiên, trong quá trình build tĩnh (Static Generation) hoặc khi dev server mới khởi động/chưa đồng bộ hoàn toàn với database, Convex query có thể bị fail hoặc trả về rỗng dẫn đến `baseUrl` bị rỗng hoặc không đúng định dạng URL tuyệt đối.
  * Biến môi trường `NEXT_PUBLIC_SITE_URL` không có trong tệp `.env.local`.

# III. Root Cause & Counter-Hypothesis (Nguyên nhân gốc & Giả thuyết đối chứng)

* **Nguyên nhân gốc:** Hàm `buildMetadataBase` trực tiếp thực thi lệnh `new URL(baseUrl)` mà không có bất kỳ cơ chế kiểm định tính hợp lệ của URL hoặc cơ chế xử lý ngoại lệ `try-catch`. Khi `baseUrl` không bắt đầu bằng một giao thức mạng hợp lệ (như `http://` hoặc `https://`), hàm dựng `new URL` ném ra lỗi `TypeError`, gây crash layout và làm sập trang.
* **Độ tin cậy nguyên nhân gốc:** High (Cao) - Lỗi này được chứng minh rõ qua call stack và tính chất hoạt động của hàm `URL` chuẩn trong Node.js/V8.
* **Giả thuyết đối chứng:**
  * *Giả thuyết:* Có thể do Convex DB chứa dữ liệu `site_url` sai?
  * *Đối chứng:* Thực tế kiểm tra qua Convex CLI cho thấy `site_url` là hợp lệ ở môi trường chạy. Nhưng cơ chế metadata base của Next.js cũng chạy trong môi trường build tĩnh (khi không có DB kết nối hoặc DB chưa sẵn sàng) và có thể sử dụng fallback trống hoặc sai giao thức. Vì vậy, code xử lý metadata bắt buộc phải có cơ chế phòng ngự (defensive coding).

# IV. Proposal (Đề xuất)

* Cải tiến tệp [metadata.ts](file:///e:/NextJS/job/job_from_system_vietadmin/badminton/lib/seo/metadata.ts):
  * Cập nhật hàm `resolveBaseUrl` để làm sạch chuỗi, loại bỏ khoảng trắng dư thừa, và tự động thêm tiền tố giao thức `https://` nếu chuỗi không bắt đầu bằng `http://` hoặc `https://`.
  * Cập nhật hàm `buildMetadataBase` sử dụng khối lệnh `try-catch`. Khi gặp lỗi phân tích URL, in cảnh báo ra console và trả về `undefined` thay vì ném lỗi ra ngoài.

# V. Files Impacted (Tệp bị ảnh hưởng)

* **Sửa:** [metadata.ts](file:///e:/NextJS/job/job_from_system_vietadmin/badminton/lib/seo/metadata.ts)
  * Vai trò hiện tại: Cung cấp các hàm tiện ích xây dựng SEO Metadata cho Next.js App Router.
  * Thay đổi: Chuẩn hóa logic xử lý URL an toàn tại `resolveBaseUrl` và bọc `try-catch` tại `buildMetadataBase`.

# VI. Execution Preview (Xem trước thực thi)

1. Đọc kỹ hai hàm `resolveBaseUrl` và `buildMetadataBase` trong tệp `lib/seo/metadata.ts`.
2. Thay thế hai hàm này bằng phiên bản phòng thủ an toàn.
3. Thực hiện kiểm tra lỗi cú pháp và kiểm thử tĩnh.

# VII. Verification Plan (Kế hoạch kiểm chứng)

### Automated Tests
* Chạy kiểm tra kiểu dữ liệu tĩnh (typecheck) toàn dự án để đảm bảo thay đổi không làm sai lệch kiểu trả về của metadata:
  ```powershell
  bunx tsc --noEmit 2>&1 | Select-Object -First 10
  ```

### Manual Verification
* Khởi động lại dev server Next.js ở máy khách và truy cập trang chủ để xác nhận lỗi sập trang do `Invalid URL` đã hoàn toàn biến mất.

# VIII. Todo

- [x] Sửa đổi logic chuẩn hóa URL trong hàm `resolveBaseUrl` tại tệp `lib/seo/metadata.ts`.
- [x] Sửa đổi và bọc `try-catch` tại hàm `buildMetadataBase` tại tệp `lib/seo/metadata.ts`.
- [ ] Chạy kiểm tra biên dịch tĩnh typecheck toàn dự án.

# IX. Acceptance Criteria (Tiêu chí chấp nhận)

* Ứng dụng Next.js khởi động thành công mà không gặp lỗi sập layout do `Invalid URL` khi xây dựng metadata.
* SEO Metadata vẫn nhận diện và phân tích chính xác URL nếu URL hợp lệ (ví dụ `"https://badminton-chi-tuyen.vercel.app/"` hoặc `"http://localhost:3000"`).
* Hệ thống tự động sửa các URL thiếu giao thức (ví dụ `"badminton.com"` thành `"https://badminton.com"`) thay vì báo lỗi.

# X. Risk / Rollback (Rủi ro / Hoàn tác)

* **Rủi ro:** Cực kỳ thấp. Việc thay đổi chỉ bổ sung tính năng phòng ngự và chuẩn hóa chuỗi URL.
* **Hoàn tác:** Khôi phục tệp `lib/seo/metadata.ts` về trạng thái ban đầu bằng Git (`git checkout lib/seo/metadata.ts`).

# XI. Out of Scope (Ngoài phạm vi)

* Không thay đổi hoặc sửa đổi bất kỳ cấu hình dữ liệu cài đặt nào trong Convex DB.
* Không can thiệp vào các logic SEO Metadata khác của trang web ngoài phần chuẩn hóa địa chỉ cơ sở (metadataBase).
