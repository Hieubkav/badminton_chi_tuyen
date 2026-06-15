# I. Primer

## 1. TL;DR kiểu Feynman

- Nên làm **module `matches` + 3 trang site thật + 1 trang admin tối thiểu**.
- **Không nên làm Experience ở MVP**, vì Experience trong dự án này chủ yếu cấu hình giao diện, còn ghép kèo là dữ liệu nghiệp vụ thật.
- **Không tạo bảng `users` mới cho người chơi**. Dùng `customers` làm tài khoản đăng nhập site, thêm `playerProfiles` để lưu điểm uy tín và dữ liệu thể thao.
- Convex sẽ giữ realtime bằng `matches` và `matchParticipants`, nhưng list không được N+1, nên match cần lưu sẵn `approvedCount` và `pendingCount`.
- GPS chỉ dùng ở frontend bằng Haversine trên danh sách giới hạn, Quận/Huyện là fallback chính và có index.

## 2. Elaboration & Self-Explanation

PRD này không phải một trang nội dung thường. Nó là một luồng cộng đồng có dữ liệu sống: tạo kèo, tham gia kèo, còn chỗ, full, host, người chơi, độ uy tín. Vì vậy phần lõi phải nằm ở Convex và System Module, còn site chỉ là mặt sử dụng sản phẩm.

Trong repo hiện tại, `/system/experiences/*` giống nơi chỉnh layout/preview của một luồng đã có sẵn, ví dụ `booking_ui`. Nếu đưa ghép kèo vào Experience ngay từ đầu, sẽ bị chồng trách nhiệm: Experience vừa quản data vừa quản UI. Cách gọn hơn là tạo module `matches` trước, public route `/matches` chạy thật trước, Experience để sau nếu cần A/B layout hoặc theme nâng cao.

Về tài khoản, repo đã tách `users` cho admin/system và `customers` cho frontend. Do đó người chơi nên là `customers`. Nhưng điểm uy tín cầu lông không nên nhét thẳng vào `customers`, vì bảng này đang dùng cho ecommerce. Tạo `playerProfiles` giúp không làm bẩn customer contract, không cần migrate khách cũ, và sau này mở thêm bóng đá/tennis vẫn ổn.

## 3. Concrete Examples & Analogies

Ví dụ trong repo: `bookings` đã là một module thật, có schema Convex, `/admin/bookings`, `/system/modules/bookings`, và `/book` public. `booking_ui` chỉ chỉnh vài tuỳ chọn hiển thị. Ghép kèo nên theo cùng tư duy: `matches` là module thật, còn `matches_ui` chưa cần ở MVP.

Analogy đời thường: Module giống “sổ cái” của câu lạc bộ, ghi kèo nào, ai tham gia, còn mấy chỗ. Experience giống “cách trang trí bảng thông báo”. Chưa có sổ cái thì trang trí bảng không giải quyết được bài toán.

# II. Audit Summary (Tóm tắt kiểm tra)

## 1. Scope & impacted paths

- Convex data: `convex/schema.ts`, `convex/matches.ts`, helper auth cho customer session.
- System module: `lib/modules/configs/*`, `app/system/modules/matches/page.tsx`.
- Admin moderation: `app/admin/matches/page.tsx`, `app/admin/components/Sidebar.tsx`.
- Public site: `app/(site)/matches/*`.
- Seed/runtime registry: `convex/seed.ts`, `lib/modules/runtime-config/index.ts`, `lib/modules/configs/index.ts`, `lib/modules/seed-registry.ts`.

## 2. Evidence chính từ repo

- `convex/schema.ts:10-83` đã có module framework: `adminModules`, `moduleFields`, `moduleFeatures`, `moduleSettings`.
- `convex/schema.ts:145-245` tách rõ `users` cho admin và `customers` cho khách hàng/site.
- `app/(site)/auth/context.tsx:52-159` đã có `CustomerAuthProvider`, token khách hàng và verify session.
- `components/site/SiteProviders.tsx:85-90` bọc toàn site bằng `CustomerAuthProvider`, nên route `/matches` dùng được auth hiện tại.
- `components/providers/convex-provider.tsx:62` dùng `ConvexProvider`, không dùng JWT auth, nên mutation public phải nhận `token` rồi resolve server-side qua `customerSessions`.
- `lib/modules/configs/bookings.config.ts:4-43` và `app/system/modules/bookings/page.tsx:3-8` là pattern module config gọn.
- `app/system/experiences/booking/page.tsx:28-61` cho thấy Experience là cấu hình UI, không nên sở hữu data ghép kèo.
- `convex/schema.ts:1537-1555` cho thấy module `bookings` có table và indexes riêng, đây là mẫu gần nhất cho `matches`.

## 3. Audit questions bắt buộc

- Triệu chứng expected vs actual: PRD cần sản phẩm realtime ghép kèo, repo hiện chưa có table, route, admin, module nào cho `matches`.
- Phạm vi ảnh hưởng: Convex schema, site customer auth, admin sidebar, system module registry, không cần đụng core admin auth.
- Tái hiện ổn định: search code hiện không có `matches` route/schema, nên feature chưa tồn tại.
- Dữ liệu còn thiếu: chưa có dữ liệu sân thật và danh sách quận chuẩn, MVP sẽ dùng select tĩnh ban đầu.
- Giả thuyết thay thế: làm Experience-only hoặc thêm `reliabilityScore` vào `customers`, nhưng cả hai dễ chồng trách nhiệm hoặc lẫn domain ecommerce với thể thao.
- Rủi ro nếu sai hướng: tạo auth/table trùng `users`, N+1 participants, hoặc Experience ôm business data làm khó mở rộng.
- Pass/fail sau sửa: user tạo kèo, user khác join, count realtime đổi, admin thấy/moderate được, module tắt thì UI được guard.

# III. Root Cause & Counter-Hypothesis (Nguyên nhân gốc & Giả thuyết đối chứng)

## 1. Root Cause Confidence (Độ tin cậy nguyên nhân gốc)

**High**. Nguyên nhân kiến trúc là PRD mô tả một **business module realtime**, không phải chỉ một cấu hình Experience. Evidence là repo hiện đã có ranh giới rõ: module quản schema/settings/data, Experience quản UI/preview.

## 2. Counter-Hypothesis (Giả thuyết đối chứng)

- Nếu chỉ làm `/system/experiences/matches`, sẽ thiếu nơi chuẩn để seed, guard module, admin moderation và data contract.
- Nếu thêm `reliabilityScore` trực tiếp vào `customers`, sẽ nhanh hơn nhưng làm bảng khách hàng ecommerce mang trường đặc thù cầu lông.
- Nếu tạo bảng `users` mới theo PRD gốc, sẽ xung đột với `users` admin hiện có và dễ lệch RBAC.

## 3. Decision (Quyết định)

Chọn hướng: **`customers` làm identity, `playerProfiles` làm sports profile, `matches` làm module nghiệp vụ, site `/matches` làm sản phẩm thật, admin `/admin/matches` làm moderation, không tạo Experience trong MVP**.

# IV. Proposal (Đề xuất)

## 1. Kiến trúc tổng thể

```mermaid
flowchart TD
  C[Customer] --> S[Site /matches]
  S --> Q[Convex matches]
  Q --> M[(matches)]
  Q --> P[(participants)]
  Q --> R[(profiles)]
  A[Admin] --> AD[/admin/matches]
  AD --> Q
  SYS[/system/modules] --> CFG[moduleSettings]
  CFG --> Q
```

Legend: `profiles` là `playerProfiles`, `participants` là `matchParticipants`.

## 2. Data model Convex

### a) `playerProfiles`

- `customerId: v.id("customers")`
- `reliabilityScore: v.number()` mặc định `100`
- `skillLevel?: "beginner" | "medium" | "advanced"`
- `matchesJoined: v.number()` mặc định `0`
- `noShowCount: v.number()` mặc định `0`
- `createdAt`, `updatedAt`
- Indexes: `by_customerId`, `by_reliabilityScore`

Mục đích: giữ dữ liệu người chơi tách khỏi customer ecommerce.

### b) `matches`

- `sport: "badminton"` để mở rộng multi-sport sau này mà không đổi table.
- `hostId: v.id("customers")`
- `title`, `locationName`, `district`, `address?`
- `latitude?`, `longitude?`, optional vì không dùng geocoding trả phí trong MVP.
- `startTime: v.number()`, `endTime: v.number()` để hiển thị khung giờ.
- `maxPlayers: v.number()` là số vãng lai cần tuyển.
- `approvedCount: v.number()`, `pendingCount: v.number()` để list realtime không phải query N+1.
- `pricePerPlayer: v.number()`.
- `levelRequired: "beginner" | "medium" | "advanced" | "all"`.
- `status: "open" | "full" | "cancelled" | "completed"`.
- `searchText: v.string()` gộp title, sân, quận để dùng search index.
- `createdAt`, `updatedAt`.
- Indexes: `by_sport_status_startTime`, `by_sport_district_status_startTime`, `by_sport_level_status_startTime`, `by_hostId_startTime`.
- Search index: `search_text` với filter fields `sport`, `status`, `district`, `levelRequired`.

### c) `matchParticipants`

- `matchId: v.id("matches")`
- `customerId: v.id("customers")`
- `status: "pending" | "approved" | "rejected" | "cancelled"`
- `joinedAt`, `decidedAt?`, `decidedBy?`
- Indexes: `by_matchId_status`, `by_matchId_customerId`, `by_customerId_status`, `by_matchId_joinedAt`

Mục đích: không lưu danh sách người chơi trong array của match, tránh document phình to và update contention.

## 3. Convex functions

- `listPublic`: lấy kèo đang mở, filter bằng DB theo `district`, `levelRequired`, `search`, limit mặc định theo `matchesPerPage`, max 100.
- `getPublic`: lấy chi tiết kèo, host profile, participants approved, trạng thái hiện tại của customer nếu có token.
- `create`: nhận `token`, resolve customer từ `customerSessions`, auto-create `playerProfiles` nếu thiếu, insert match.
- `join`: nhận `token`, check duplicate bằng `by_matchId_customerId`, check capacity bằng counter trên match, insert participant và update count/status trong cùng mutation.
- `approveParticipant` / `rejectParticipant`: chỉ host được duyệt nếu module setting `joinApprovalMode` là `host_approval`.
- `leave`: người chơi rời kèo nếu chưa completed/cancelled, giảm counter phù hợp.
- `listAdminWithOffset`, `countAdmin`, `updateStatus`, `remove`: phục vụ admin moderation.
- `adjustReliabilityScore`: admin cập nhật điểm uy tín trong `playerProfiles`, không patch thẳng `customers`.

## 4. Module settings

Tạo `matchesModule` bằng `defineModuleWithRuntime`:

- `matchesPerPage`, default `20`.
- `defaultRadiusKm`, default `5`.
- `joinApprovalMode`, default `auto_approve`, hỗ trợ `host_approval` nhưng vẫn trong cùng màn hình detail.
- `allowGuestView`, default `true`, guest xem list/detail nhưng phải login để tạo/join.
- Runtime fields cho system config: title, location, district, time, maxPlayers, price, level, status.

## 5. Site thật

- `/matches`: feed săn kèo, search, district filter, level filter, geolocation opt-in, Haversine client-side trên danh sách đã limit.
- `/matches/[id]`: detail, Google Maps link, host reliability, participants, sticky join button realtime.
- `/matches/create`: form tạo kèo, yêu cầu login, có nút optional “Dùng vị trí hiện tại” để lưu lat/lng.

Không hardcode menu header. Sau khi route có thật, admin có thể thêm menu item `/matches` trong CMS menu hiện có.

## 6. Admin tối thiểu

- `/admin/matches`: `ModuleGuard moduleKey="matches"`, filter status/district/level/date, xem host, số chỗ, status, thao tác cancel/remove/update status.
- Không tạo `/admin/matches/create` và `/admin/matches/[id]/edit` ở MVP, vì source chính là host tạo kèo từ site. Admin chỉ moderate để giảm scope.

## 7. Experience

Không tạo Experience trong MVP. Sau khi module/site ổn định mới cân nhắc `matches_list_ui` và `matches_detail_ui` nếu cần layout tabs, preview hoặc theme tuỳ biến.

# V. Files Impacted (Tệp bị ảnh hưởng)

## 1. Convex / data

- Sửa: `convex/schema.ts`, thêm `playerProfiles`, `matches`, `matchParticipants` và indexes/search index.
- Thêm: `convex/lib/customerSession.ts`, helper resolve customer từ token, dùng chung cho create/join/host actions.
- Thêm: `convex/matches.ts`, queries/mutations public, host và admin moderation.
- Sửa: `convex/seed.ts`, đăng ký module `matches`, seed config idempotent và demo data tối thiểu nếu cần.

## 2. System module

- Thêm: `lib/modules/configs/matches.config.ts`, định nghĩa module settings/runtime fields.
- Sửa: `lib/modules/configs/index.ts`, export module mới.
- Sửa: `lib/modules/runtime-config/index.ts`, import module mới vào runtime definitions.
- Sửa: `lib/modules/seed-registry.ts`, thêm metadata seed cho `matches`.
- Thêm: `app/system/modules/matches/page.tsx`, dùng `ModuleConfigPage` như `bookings`.

## 3. Admin

- Thêm: `app/admin/matches/page.tsx`, list moderation gọn.
- Sửa: `app/admin/components/Sidebar.tsx`, thêm section hoặc item “Ghép kèo” khi module `matches` bật.

## 4. Public site

- Thêm: `app/(site)/matches/page.tsx`, màn hình feed.
- Thêm: `app/(site)/matches/[id]/page.tsx`, màn hình detail.
- Thêm: `app/(site)/matches/create/page.tsx`, form tạo kèo.
- Thêm: `app/(site)/matches/_components/*`, card, filters, join button, participant avatars nếu cần tách gọn.
- Thêm: `lib/matches/constants.ts` và `lib/matches/geo.ts`, label trình độ, danh sách quận MVP, Haversine.

# VI. Execution Preview (Xem trước thực thi)

1. Đọc lại `convex/_generated/ai/guidelines.md` trước khi sửa Convex.
2. Thêm schema và validators, ưu tiên index đúng, không fetch-all.
3. Tạo helper customer token, không nhận `customerId` từ client cho quyền create/join.
4. Viết `convex/matches.ts` với mutation transactional cho join/counter/status.
5. Wire module config và system route.
6. Thêm admin list moderation với `ModuleGuard`.
7. Thêm 3 route site, dùng `useCustomerAuth`, login redirect, Haversine và fallback district.
8. Tự review tĩnh theo null-safety, old customer không có profile, duplicate join, full race, module disabled.
9. Chạy verification được phép, sau đó commit, không push.

# VII. Verification Plan (Kế hoạch kiểm chứng)

## 1. Gate matrix

| Gate | Loại | Tiêu chí | Trạng thái spec |
|---|---|---|---|
| Không đụng `users` admin | Critical | Player dùng `customers`, admin RBAC giữ nguyên | Pass theo plan |
| Không làm Experience ôm data | Critical | `matches` là module/data owner, Experience deferred | Pass theo plan |
| Convex auth đúng | Critical | Mutation resolve token server-side, không nhận `customerId` để authorize | Pass theo plan |
| Bandwidth | Critical | List có limit, index, counter denormalized, không N+1 participants | Pass theo plan |
| Realtime capacity | Critical | `join` update participant + count trong cùng mutation | Pass theo plan |
| GPS fallback | Non-critical | GPS optional, district filter hoạt động khi từ chối định vị | Pass theo plan |
| Admin advanced CRUD | Non-critical | MVP chỉ moderation, không full CRUD | Warning có chủ đích |
| Experience UI preview | Non-critical | Deferred sau MVP | Warning có chủ đích |

## 2. Commands sau khi implement

- Chạy typecheck theo rule repo:
  `bunx tsc --noEmit 2>&1 | Select-Object -First 10`
- Không chạy lint/unit/build thủ công vì `AGENTS.md` cấm lint/unit test tự chạy và không yêu cầu build.
- Trước commit: `git status`, `git diff`, `git diff --cached`, kiểm tra secret/config nhạy cảm.
- Commit local, không push. Git hook sẽ chạy staged oxlint và full tsc theo cấu hình repo.

## 3. Manual verification

- Tài khoản A tạo kèo ở `/matches/create`.
- Tài khoản B mở `/matches`, thấy kèo realtime, bấm join.
- Màn hình detail của A và B cập nhật số chỗ/trạng thái không cần refresh.
- Khi đủ `maxPlayers`, status chuyển `full`, nút join disabled.
- Từ chối GPS vẫn filter được theo Quận/Huyện.
- Admin vào `/admin/matches`, thấy kèo và đổi status được.

# VIII. Todo

1. Thêm schema `playerProfiles`, `matches`, `matchParticipants`.
2. Thêm Convex helper auth và `matches.ts`.
3. Wire module config, runtime config, seed registry và system page.
4. Thêm admin moderation page và sidebar item.
5. Thêm 3 public site screens.
6. Review tĩnh edge cases và chạy typecheck.
7. Commit local, không push.

Next-safe-step: sau khi bạn approve spec, bắt đầu từ schema + Convex functions trước, vì đây là contract quyết định UI và admin.

# IX. Acceptance Criteria (Tiêu chí chấp nhận)

- Không có bảng `users` mới, không đổi RBAC admin/system.
- Customer hiện tại có thể đăng nhập site và được auto-create `playerProfiles` khi dùng matches.
- `/matches` hiển thị feed, search/filter, status còn chỗ/full.
- `/matches/[id]` hiển thị host, reliability, participants, Google Maps link và join button realtime.
- `/matches/create` đăng kèo được khi đã login, redirect login khi chưa login.
- `/admin/matches` chỉ hiện khi module enabled và cho admin moderation tối thiểu.
- Tắt module `matches` trong system thì admin/site hiển thị trạng thái guard phù hợp.
- Typecheck pass hoặc lỗi còn lại được fix trước khi commit.

# X. Risk / Rollback (Rủi ro / Hoàn tác)

## 1. Warnings + remediation note

- Warning: GPS không có geocoding, nếu host không lưu lat/lng thì chỉ filter district. Remediation: thêm geocoding hoặc chọn sân từ directory ở phase sau.
- Warning: `joinApprovalMode` hỗ trợ mở rộng nhưng default `auto_approve` để MVP nhanh. Remediation: bật `host_approval` khi cần kiểm soát chặt hơn.
- Warning: admin chưa có full detail CRUD. Remediation: thêm `/admin/matches/[id]` khi moderation thực tế cần sâu hơn.

## 2. Rollback

- Rollback UI: remove routes `/matches`, `/admin/matches`, sidebar item.
- Rollback module: remove `matches.config` wiring và seed module entry.
- Rollback data: nếu đã deploy schema, giữ table trống an toàn hoặc tạo clear mutation xoá `matches`/`matchParticipants`; không xoá `customers`.

# XI. Out of Scope (Ngoài phạm vi)

- Native mobile app.
- Payment/share tiền sân online.
- Chat realtime trong kèo.
- Google Maps geocoding hoặc quản lý directory sân cầu lông.
- Home component hiển thị kèo trên homepage.
- Experience `matches_ui` ở giai đoạn MVP.
