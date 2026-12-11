# MILA GLOBAL

**Nền tảng website B2B thương mại quốc tế — tài liệu hệ thống, vận hành và bàn giao mã nguồn**

> **Nguồn đối chiếu:** bản xuất `origin/main` tại commit `515be8f` (merge PR #13), cùng bản xuất `origin/feature/frontend` (`368f480`) và `origin/feature/backend` (`e4002e6`). Tài liệu này mô tả **mã nguồn ở thời điểm xuất ZIP**, không phải chứng nhận ứng dụng đã chạy thành công trên VPS.
>
> **Bản phát hành được khuyến nghị:** `main` sau khi chạy xác minh và nghiệm thu trên chính `main`. **Không triển khai từ `feature/backend` riêng lẻ** vì thiếu nhiều module frontend/CMS của bản tích hợp.

## 1. Tổng quan

MILA GLOBAL là website giới thiệu và tiếp nhận cơ hội hợp tác B2B, tập trung sản phẩm xe máy, linh kiện/phụ tùng và phụ kiện; cung cấp các trang giới thiệu thương hiệu, thị trường, danh mục sản phẩm, tin tức, biểu mẫu liên hệ và khu vực quản trị nội dung.

**Nhóm tính năng đã có mã nguồn:**

- Public: Home, About, Products (danh sách/chi tiết), Markets, News (danh sách/chi tiết), Contact, Favorites, Privacy Policy, Terms of Use.
- Admin: đăng nhập, quản lý Products, News, Leads, Media Library, CMS, sửa trực tiếp (Quick Edit) trên một số trang.
- Nội dung song ngữ **EN/VI**: sản phẩm, tin tức và các mục CMS; một số giao diện dùng lựa chọn locale qua query/cơ chế lưu trạng thái, **không phải** cấu trúc URL `/en/...` hoặc `/vi/...`.
- CMS: Draft → Publish/Unpublish, khôi phục bản Draft từ lịch sử, theo từng page/section/locale.
- API: JWT HttpOnly cookie, phân quyền, validation DTO, PostgreSQL, upload ảnh, rate limit tại những endpoint nhạy cảm.
- Vận hành: `deploy/` chuẩn bị Nginx, systemd, biến môi trường mẫu, kiểm tra cấu hình, kiểm tra HTTP và sao lưu.

**Trạng thái xác nhận:** các lần QA tại máy phát triển trước đó đã có TypeScript, Next.js build, ESLint và HTTP smoke PASS; chưa có bằng chứng rằng **commit `main` sau merge** đã chạy đầy đủ lại test/e2e, security test, backup restore hoặc production deploy. Vì vậy **mã nguồn chính đã tích hợp ≠ production được nghiệm thu 100%**.

## 2. Kiến trúc tổng thể

```mermaid
flowchart TD
    Visitor[Người xem / Khách hàng] --> Browser[Browser]
    Editor[Editor / Admin] --> Browser
    Browser --> DNS[GoDaddy DNS - trỏ domain]
    DNS --> Nginx[Nginx: HTTPS 443 / reverse proxy]
    Nginx -->|/| Next[Next.js 16 / React 19 :3000]
    Nginx -->|/api/v1/*| API[NestJS 12 :3001]
    Nginx -->|/uploads/*| API
    Next -->|browser fetch /api/v1| Nginx
    API --> PG[(PostgreSQL nội bộ)]
    API --> Files[(backend/uploads)]
    API --> Auth[JWT + RBAC + DTO Validation]
```

**Khi local:** Next.js tại `http://localhost:3000`, NestJS tại `http://localhost:3001/api/v1`; PostgreSQL cấu hình bằng `DATABASE_URL`.

**Khi production (phương án chuẩn bị):** chạy **cùng origin** qua Nginx, website `https://ten-mien`, API `https://ten-mien/api/v1`, ảnh `https://ten-mien/uploads/...`. GoDaddy **chỉ cung cấp domain và DNS**, không chạy được ứng dụng Node/PostgreSQL nếu không có hosting/VPS.

Không đưa PostgreSQL 5432, API 3001 hoặc Next.js 3000 trực tiếp ra Internet. Chỉ công khai 80/443 (và SSH giới hạn).

## 3. Công nghệ xác minh từ mã nguồn

| Lớp | Công nghệ | Bằng chứng |
|---|---|---|
| Public + Admin | Next.js **16.4.6**, React **19.3.0**, TypeScript | `frontend/package.json` |
| Render | App Router, Cache Components, Partial Prefetching, Turbopack | `frontend/next.config.ts` |
| Styles | CSS toàn cục + CSS Modules, CSS bổ trợ hiệu ứng/grid | `frontend/src/app/`, `frontend/src/components/` |
| API | NestJS **12**, Express adapter | `backend/package.json`, `backend/src/main.ts` |
| CSDL | PostgreSQL + TypeORM | `backend/data-source.ts`, entities, migrations |
| Auth | bcrypt, JWT, cookie-parser, Passport guards | `backend/src/auth/` |
| Upload | Multer, sharp, lưu file local | `backend/src/media/` |
| Test | Vitest, Nest tests, Supertest, DB integration | `backend/package.json`, `backend/**/*.spec.ts` |
| Deploy | Nginx + systemd + Bash + PostgreSQL backup | `deploy/` |

Không nên thay framework, cấu hình render hay CSS global đồng loạt khi chưa đánh giá tác động lên giao diện và CMS.

## 4. Cấu trúc repository

```text
gtrade/
├── README.md                         # Tài liệu này
├── MILA_GLOBAL_PROJECT_GUIDE_V3_FINAL.md  # Tài liệu lịch sử/định hướng
├── .gitignore
├── backend/
│   ├── package.json, package-lock.json
│   ├── data-source.ts                # CLI DataSource cho TypeORM
│   ├── src/
│   │   ├── main.ts                   # /api/v1, CORS, cookie, DTO, /uploads
│   │   ├── app.module.ts             # modules, database, throttler
│   │   ├── auth/ health/ users/
│   │   ├── products/ news/ leads/ media/
│   │   ├── site-content/            # CMS: registry, history, publish
│   │   ├── migrations/              # Bộ migration dùng bởi data-source.ts
│   │   └── scripts/seed-admin.ts
│   ├── migrations/                  # Bản migration cũ: cần phân biệt với src/migrations
│   └── test/
├── frontend/
│   ├── package.json, package-lock.json
│   ├── next.config.ts
│   ├── public/images/
│   └── src/
│       ├── app/
│       │   ├── page.tsx             # Home
│       │   ├── layout.tsx           # Root layout và CSS toàn cục
│       │   ├── about/ markets/ contact/
│       │   ├── products/ favorites/ news/
│       │   ├── admin/ privacy/ terms/
│       │   ├── sitemap.ts robots.ts seo-config.ts
│       │   ├── globals.css
│       │   ├── mila-logo-grid.css
│       │   ├── column-alignment-fix.css
│       │   └── interaction-effects.css
│       ├── components/              # PublicShell, QuickEdit, CmsBackgrounds,...
│       └── lib/                     # products, news, site-content, locale
└── deploy/
    ├── examples/*.env.example
    ├── nginx/mila.conf.template
    ├── systemd/mila-{backend,frontend}.service
    └── scripts/{preflight,install-services,verify,backup}.sh
```

**Chú ý:** archive `main` hiện còn chứa `cms-backup-.../`, `release-qa-backup-.../`, ZIP source, CSV QA và ảnh screenshot từng được **commit**. `.gitignore` không xóa được file đã được Git theo dõi. Trước production nên dọn chúng bằng commit riêng sau khi kiểm tra không chứa thông tin nhạy cảm; không xóa ngẫu nhiên trên máy vận hành.

## 5. Git, branch và chiến lược release

Tại thời điểm đối chiếu:

| Ref | Commit | Kết luận |
|---|---|---|
| `origin/main` | `515be8f` | Đã merge PR #13; **chứa toàn bộ nội dung file** của `feature/frontend`, cộng 15 file phụ/backup |
| `origin/feature/frontend` | `368f480` | Bản frontend + backend/CMS/deploy đã tích hợp; nội dung các file chung **giống hệt `main`** |
| `origin/feature/backend` | `e4002e6` | Nhánh phát triển backend trước tích hợp; thiếu nhiều file public CMS/frontend |

`git rev-list origin/main..origin/feature/frontend` và tương tự với backend đều trả **0 commit** (theo log người dùng); độc lập với đó, đã so sánh bytes hai ZIP: `main` có **15 file bổ sung, không file khác nội dung** so với `feature/frontend`. Như vậy merge frontend đã bảo toàn nội dung; khác biệt `git diff` trước đây là do hướng diff từ `main` sang nhánh, **không phải mất chức năng trên main**.

**Quy trình đề xuất:**

```powershell
cd C:\gtrade
git fetch origin
git switch main
git pull --ff-only origin main
git status -sb
```

Tạo nhánh `feature/<muc-tieu>` từ `main`, sửa đúng phạm vi, chạy test, tạo Pull Request, kiểm tra diff và merge lại `main`. **Deploy một commit SHA cụ thể trên `main`, không deploy nhánh đang phát triển và không merge thủ công tùy tiện khi có thay đổi chưa lưu.**

Nếu terminal báo local `main` **behind 10** như log gần nhất: `git pull --ff-only` sau khi chắc chắn đã lưu mọi thay đổi local; không dùng `git reset --hard` nếu chưa sao lưu.

## 6. Thiết lập chạy local

### 6.1 Yêu cầu

- Node.js **22+ được script preflight khuyến nghị**, npm theo bản Node cài trên máy.
- PostgreSQL đang hoạt động và database đã được tạo.
- Git; trên Windows dùng PowerShell, trên VPS dùng Bash.
- Không commit `.env`, token, mật khẩu, database dump hoặc private upload.

### 6.2 Backend

Trong `C:\gtrade\backend`:

```powershell
npm ci
# Tạo backend/.env bằng giá trị DEVELOPMENT thực tế (xem mục 7)
npm run migration:run
npm run seed:admin  # Chỉ khi cần khởi tạo admin, với biến seed đúng
npm run start:dev
```

Tại máy chưa cấu hình DB, `migration:run` cần database và quyền CREATE TABLE/TYPE. **Kiểm tra và backup trước khi chạy migration trên production**; không dùng `synchronize: true`.

### 6.3 Frontend

Trong `C:\gtrade\frontend`:

```powershell
npm ci
# frontend/.env.local (không commit)
npm run dev
```

Ví dụ local:

```dotenv
NEXT_PUBLIC_API_URL=http://localhost:3001/api/v1
NEXT_PUBLIC_SITE_URL=http://localhost:3000
SITE_URL=http://localhost:3000
```

Mở `http://localhost:3000`, Admin ở `/admin`, API health ở `http://localhost:3001/api/v1/health`.

**Quan trọng:** `NEXT_PUBLIC_*` được đóng vào bundle tại **thời điểm build**. Khi đổi domain/API production, set biến trước `npm run build`.

### 6.4 Build và kiểm tra

```powershell
cd C:\gtrade\backend
npx tsc --noEmit
npm run build
npm run lint
npm test
npm run test:e2e

cd C:\gtrade\frontend
npx tsc --noEmit
npm run build
npm run lint

cd C:\gtrade
git diff --check
```

Các bài DB integration cần database riêng và cấu hình test; **không chạy destructive tests trên production DB**. Nếu `npx tsc` lỗi trong `.next/types`, hãy dừng dev server, xóa riêng `.next` rồi build lại. Không xóa source hoặc `node_modules` vô cớ.

## 7. Biến môi trường

### Backend

| Biến | Vai trò | Trạng thái |
|---|---|---|
| `DATABASE_URL` | Kết nối PostgreSQL | Bắt buộc |
| `JWT_SECRET` | Ký JWT | Bắt buộc; secret mạnh |
| `FRONTEND_URLS` | Danh sách origin được phép (phân tách dấu phẩy) | Bắt buộc ở production |
| `NODE_ENV` | `development`, `test`, `production` | Production đặt `production` |
| `PORT` | API port | Mặc định 3001 |
| Các biến seed admin | Đọc `backend/src/scripts/seed-admin.ts` trước khi chạy seed | Theo seed script |

Validation thực tế trong `backend/src/app.module.ts` yêu cầu `DATABASE_URL`, `JWT_SECRET`, production yêu cầu `FRONTEND_URLS`; `backend/src/main.ts` còn sử dụng allowlist, origin guard và upload path. Không tự ý đổi cookie sang `SameSite=None` mà chưa thiết kế chống CSRF tương ứng.

### Frontend

| Biến | Vai trò |
|---|---|
| `NEXT_PUBLIC_API_URL` | API cho browser (vd `https://example.com/api/v1`) |
| `SITE_URL` | Origin tạo sitemap/robots trên server |
| `NEXT_PUBLIC_SITE_URL` | Site URL công khai cho frontend/fallback |
| `API_INTERNAL_URL` | Server-side sitemap truy vấn API qua `127.0.0.1:3001/api/v1` |

**Ví dụ production** nằm ở `deploy/examples/backend.env.example` và `deploy/examples/frontend.env.example`; điền domain và secrets thực trên VPS tại `/etc/mila/`, dùng permission `600`, không đưa lên Git.

## 8. Backend: module và HTTP endpoints

Prefix toàn cục: **`/api/v1`** (`backend/src/main.ts`). Các bảng dưới đây ghi theo controllers có thật, không phải endpoint giả định.

| Module | Public | Admin / authorized |
|---|---|---|
| Auth | `POST /auth/login`, `POST /auth/logout` | `GET /auth/me` |
| Health | `GET /health` | — |
| Products | `GET /products`, `/products/featured`, `/products/slug/:slug`; `POST /products/:id/view`, `/click`, `/like` | `GET /products/admin/all`, `GET /products/admin/:id`, `POST /products/admin/:id/translations`, `POST /products`, `PATCH /products/:id`, `DELETE /products/:id` |
| News | `GET /news`, `/news/featured`, `/news/slug/:slug` | `GET /news/admin/all`, `GET /news/admin/:id`, `POST /news/admin/:id/translations`, `POST /news`, `PATCH /news/:id`, `DELETE /news/:id` |
| Leads | `POST /leads` | `GET /leads/admin/all`, `GET /leads/:id`, `PATCH /leads/:id/status` |
| Media | — | `POST /media/upload`, `GET /media/admin/all`, `GET /media/:id`, `DELETE /media/:id` |
| Users | — | `GET /users/admin/all`, `POST /users/admin`, `PATCH /users/admin/:id` |
| CMS | `GET /site-content/:pageKey?locale=...` | `GET /site-content/admin/page/:pageKey?locale=...`, `PUT /site-content/admin/:pageKey/:sectionKey/:locale`, thêm các POST publish/unpublish/restore trong controller |

**Chính sách quyền** chính: roles `EDITOR`, `ADMIN`, `SUPER_ADMIN`. Không suy diễn mọi Editor được quyền Delete; kiểm tra decorator `@Roles` ở controller. Route `media` có JWT guards; upload ảnh xử lý JPEG/PNG/WebP tối đa 5 MiB, sharp giới hạn số pixel và kiểm tra nội dung ảnh.

**Cách tìm code đúng:** Controller → DTO + Guards → Service → Repository/Entity → migrations → frontend API client. Ví dụ đổi News: `frontend/src/app/admin/news-editor.tsx` → `backend/src/news/news.controller.ts`/`news-translations.controller.ts` → `news.service.ts` → entities.

## 9. Database, quan hệ và migrations

Các entity chính được khai báo trong `backend/data-source.ts`:

- `User` (vai trò, trạng thái, password hash), `Media` (metadata/file upload).
- `Product` ↔ `ProductTranslation` theo locale EN/VI.
- `News` ↔ `NewsTranslation` theo locale EN/VI.
- `Lead` (liên hệ khách hàng, có thể tham chiếu Product).
- `SiteContent` (page/section/locale, Draft/Published và lịch sử).

Migrations được khai báo bằng `migrations: ['src/migrations/*.ts']` trong **`backend/data-source.ts`**. Có cả thư mục `backend/migrations/` (cũ) và `backend/src/migrations/` (đầy đủ hơn): **không chạy cả hai như hai bộ độc lập**. Dựa trên CLI source hiện tại, ưu tiên `src/migrations` và kiểm tra danh sách migrations thực tế trước production.

Các mốc trong `backend/src/migrations/`: InitialSchema, AddMedia, AddProducts, AddNews, AddLeads, AddProductStructuredFields, AlignLeadColumns, CreateSiteContents, AddSiteContentHistory.

**Lệnh thực tế từ `backend/package.json`:**

```bash
cd /opt/mila/backend
npm run migration:run
# npm run migration:revert   # CÓ RỦI RO MẤT DỮ LIỆU: không dùng rollback mù
```

**Cần kiểm tra trước VPS:** `data-source.ts` import `dotenv/config` nhưng `backend/package.json` không khai báo `dotenv` là direct dependency tại thời điểm đối chiếu. Cần xác minh `npm ci` và migration CLI trong môi trường sạch; nếu thiếu module, thêm `dotenv` đúng cách và commit lockfile. Migration production phải được chạy trong môi trường có `DATABASE_URL`, và cần thử trên DB staging trống trước.

## 10. CMS và việc chỉnh sửa nội dung

CMS lấy schema từ `backend/src/site-content/site-content.registry.ts`. Các page keys xuất hiện trong frontend `frontend/src/lib/site-content.ts`: `home`, `about`, `markets`, `contact`, `products`, `news`, `footer`.

**Luồng dữ liệu:**

```mermaid
flowchart LR
  Editor[Editor / Admin] --> Draft[Save Draft]
  Draft --> Database[(site_contents)]
  Admin[Admin có quyền Publish] --> Publish[Publish]
  Publish --> Database
  Database --> PublishedAPI[GET /site-content/:pageKey]
  PublishedAPI --> Public[Trang công khai]
  Database --> History[History / Restore Draft]
```

- Public API chỉ nên xuất bản `published`, không tự lấy Draft.
- Quick Edit kiểm tra session và quyền; **backend guard** mới quyết định có ghi/publish được hay không.
- EN/VI hoạt động theo locale và cơ chế frontend hiện có, **không tự mặc định có URL `/en` và `/vi`**.
- Thay đổi schema section phải cập nhật cả CMS registry backend, Site Editor/Quick Edit, client type và public render. Nếu đổi chỉ một bên sẽ dễ lưu được nhưng không hiển thị.
- Ảnh `backgroundImage` phải hoạt động với CMS Backgrounds; giữ nguyên gradient/overlay và phần chuyển tiếp section.

**Không xóa file Media đang được CMS sử dụng:** `MediaService.delete` kiểm tra product/news cover nhưng không thể hiện kiểm tra tham chiếu ảnh CMS trong đoạn đã soát. Cần bổ sung dependency-check nếu mở nút xóa file công khai.

## 11. Frontend: trang, dữ liệu và vị trí sửa

| Chức năng | Route | Điểm bắt đầu khi sửa |
|---|---|---|
| Home + Services + About preview | `/` | `frontend/src/app/page.tsx`, `globals.css` |
| About | `/about` | `frontend/src/app/about/` |
| Markets | `/markets` | `frontend/src/app/markets/` |
| Products + detail | `/products`, `/products/[slug]` | `frontend/src/app/products/`, `src/lib/products.ts` |
| News + detail | `/news`, `/news/[slug]` | `frontend/src/app/news/`, `src/lib/news.ts` |
| Favorites | `/favorites` | `frontend/src/app/favorites/` |
| Contact / Lead | `/contact` | `frontend/src/app/contact/`, `backend/src/leads/` |
| Admin | `/admin` | `frontend/src/app/admin/` |
| SEO | `/robots.txt`, `/sitemap.xml` | `frontend/src/app/robots.ts`, `sitemap.ts`, `seo-config.ts` |
| Legal drafts | `/privacy`, `/terms` | `frontend/src/app/privacy`, `/terms` |
| Navigation/footer | shared | `frontend/src/components/public-shell.tsx` + CSS Module |
| Content browser hook | shared | `frontend/src/lib/site-content.ts` |
| Quick Edit | shared | `frontend/src/components/quick-edit.tsx` |
| Backgrounds CMS | shared | `frontend/src/components/cms-backgrounds.tsx` |

**Yêu cầu thiết kế phải giữ:** thiết kế MILA đã được duyệt, các dải chéo Sourcing/Supply Chain/Distribution/Trade Advisory, các nền sáng–tối, hiệu ứng chuyển Hero → Services → About → Products → Markets → CTA → Footer, hover/glow/active menu, logo MILA GLOBAL và căn lề theo một trục nội dung chung. Các file CSS ảnh hưởng nhau (`globals.css`, `mila-logo-grid.css`, `column-alignment-fix.css`, `interaction-effects.css`, `public-shell.module.css`); đọc toàn bộ cascade trước khi chỉnh, không cộng thêm `translate`/`margin-left` tùy tiện.

**Logo:** `frontend/public/images/mila-logo-white.png` là asset được thêm; cần kiểm tra những vị trí còn vẽ SVG logo trực tiếp trong component khi thay branding để tránh lệch giữa Header/Footer.

## 12. SEO và pháp lý

- `sitemap.ts` dùng Next.js 16 `connection()`, không dùng route config cũ không tương thích Cache Components.
- Sitemap định truy xuất **public Published** Product/News qua `API_INTERNAL_URL` hoặc `NEXT_PUBLIC_API_URL`; nếu URL chưa cấu hình hoặc API lỗi sẽ bỏ qua slug động, không làm build fail.
- Các trang locale hiện có thể dùng query parameter; sitemap code mới chỉ đưa EN slugs, **chưa có chính sách canonical/hreflang hoàn chỉnh cho cả hai ngôn ngữ**.
- `robots.ts` chặn crawler khi `SITE_URL` là localhost hoặc chưa có HTTPS; ngoài production hợp lệ thì phải kiểm tra file trả ra đúng domain và không vô tình chặn index.
- `/privacy` và `/terms` hiện là **bản dự thảo có thông báo cần phê duyệt**, metadata `noindex`, không phải tài liệu pháp lý cuối. Doanh nghiệp phải quyết định pháp nhân, chính sách dữ liệu, thời hạn lưu, bên thứ ba, luật áp dụng và liên hệ chính thức trước public.

## 13. Xác thực và bảo mật

- Đăng nhập `POST /api/v1/auth/login` kiểm tra bcrypt và `isActive`, cấp JWT HttpOnly cookie `access_token`.
- Cookie `httpOnly`, `sameSite=lax`, `secure=true` khi `NODE_ENV=production`.
- API sử dụng `JwtAuthGuard` + `RolesGuard` + `@Roles(...)` trên endpoint admin; không được tin UI ẩn nút là bảo mật đủ.
- `main.ts` bật Helmet, CORS allowlist theo `FRONTEND_URLS`, và kiểm tra Origin/Referer cho yêu cầu ghi có auth cookie.
- `ValidationPipe` bật `whitelist`, `forbidNonWhitelisted`, `transform`.
- Throttler có cấu hình module; guards áp dụng vào một số API như login/lead, **không được suy diễn mọi route đều rate-limited giống nhau**.
- PostgreSQL không mở public. `uploads/` phải được backup và không cho chạy mã upload như script.

**Checklist security trước deploy:** secret mạnh + rotation plan; SQL least privilege; kiểm tra quyền từng vai trò, CORS/CSRF, admin unauthenticated, upload malicious file, rate limiting thực tế, HTTP security headers, không lộ `.env`, không lộ source map/internal admin logs.

## 14. Kế hoạch VPS + GoDaddy

### 14.1 Chọn hạ tầng

Khuyến nghị Ubuntu 24.04 LTS, **4 GiB RAM** (2 GiB chỉ là mức tối thiểu cần thử tải), SSD ≥ 40 GiB tùy upload và DB. 1 VPS phục vụ Nginx + Next.js + NestJS + PostgreSQL. Giám sát CPU/RAM/disk, đủ swap khi cần; đặt backup ngoài máy chủ.

### 14.2 Trình tự triển khai an toàn

1. Xác định **commit SHA trên `main`** đã QA; kiểm tra `npm ci`, tests, migration trên môi trường sạch.
2. Mua VPS; tạo user deploy, SSH key, tắt password SSH nếu phù hợp, cấu hình UFW (22 hạn chế IP, 80, 443), bản vá và thời gian hệ thống.
3. Mua/trỏ domain GoDaddy: `A @` → IPv4 VPS; `A www` hoặc CNAME phù hợp nếu dùng www; chờ DNS propagation, chọn canonical domain.
4. Clone source vào `/opt/mila`, checkout commit đã chốt. Chuẩn bị Node 22+, PostgreSQL, Nginx, Python, Certbot; tạo DB/user riêng, không dùng postgres superuser làm ứng dụng.
5. Tạo `/etc/mila/backend.env` và `frontend.env` từ mẫu trong `deploy/examples/`, thay toàn bộ placeholder và cấp permission hạn chế. Nhớ `NEXT_PUBLIC_*` phải có **trước build**.
6. `npm ci` frontend/backend, chạy `npm run build` frontend/backend, kiểm tra smoke.
7. Backup DB (nếu đã có dữ liệu); chạy TypeORM migrations đã xác minh, seed admin nếu cần.
8. Kiểm tra `deploy/scripts/preflight.sh`, `check-production-config.py`; cài systemd/nginx bằng `deploy/scripts/install-services.sh` **sau khi đọc và xác nhận từng đường dẫn**.
9. Khởi động systemd, bật Nginx, cấp HTTPS với Certbot (`certbot --nginx -d your-domain`) sau DNS hợp lệ; kiểm tra gia hạn certificate.
10. Chạy `deploy/scripts/verify.sh your-domain`; kiểm tra Contact → Lead trong DB, Admin cookie/RBAC, Media upload, CMS Publish, sitemap động, Favorites/responsive.
11. Thiết lập backup định kỳ **DB + uploads**, đẩy sang nơi lưu ngoài VPS, thử phục hồi trên staging, log rotation, monitoring và quy trình rollback ứng dụng.

### 14.3 Chỉ dẫn và giới hạn các script có sẵn

| File | Chức năng | Giới hạn quan trọng |
|---|---|---|
| `deploy/scripts/preflight.sh` | Kiểm tra Node, package-lock, env tồn tại | Không chạy full test/migration |
| `deploy/scripts/check-production-config.py` | Kiểm tra placeholder và một số key | Không chứng nhận đủ bảo mật/khả năng vận hành |
| `deploy/scripts/install-services.sh` | Tạo user + systemd + Nginx config | Từ chối ghi đè unit; **chưa tự start service**, chưa tạo database, chưa cấp HTTPS |
| `deploy/scripts/verify.sh` | HTTP smoke các route + `/health` | Không thay thế UAT, SEO data, security test |
| `deploy/scripts/backup.sh` | `pg_dump` + tar uploads | Cần chạy dưới quyền phù hợp và sao lưu ra off-site |
| `deploy/systemd/*.service` | Chạy backend/frontend qua npm | Giả định binary tại `/usr/bin/npm`, app tại `/opt/mila`; cần kiểm tra môi trường máy thật |
| `deploy/nginx/mila.conf.template` | Reverse proxy cùng origin | File mẫu port 80; HTTPS được Certbot cấu hình sau |

**Chú ý deploy:** `backend/src/main.ts` lắng nghe port theo `PORT`, default Node listen không ép host `127.0.0.1`. Dù Nginx proxy, cần bảo đảm firewall **không expose 3001/3000**. Nếu nâng cấp deploy scripts, cân nhắc bind nội bộ và làm theo kiểm thử thật.

### 14.4 Rollback / disaster recovery

- Giữ commit/tag release trước, biết cách checkout commit đó và rebuild.
- **Không revert migration dữ liệu tùy tiện**: một số `down()` drop table; phải restore dump khi cần.
- Backup DB + uploads trước nâng cấp; giữ backup ít nhất một bản **ngoài VPS**, mã hóa và kiểm tra phục hồi.
- Sau rollback ứng dụng, luôn xác minh schema DB tương thích và smoke các luồng chính.
- Nếu DNS/SSL lỗi: kiểm tra GoDaddy A/CNAME, `dig`, Nginx `server_name`, `nginx -t`, Certbot và cổng 80/443.

## 15. Verification, Validation, Acceptance

**Verification có thể chạy:** `npx tsc --noEmit`, `npm run build`, `npm run lint`, `npm test`, `npm run test:e2e`, DB integration (DB riêng), `git diff --check`, kiểm tra HTTP smoke. Log QA cũ từng cho thấy PASS frontend/backend TypeScript và HTTP endpoints, **không xác minh hiện trạng production sau merge**.

**UAT/Validation cần người thực hiện:**

- Products: EN/VI, Published-only, Featured, chi tiết, ảnh, slug, view/click/like.
- News: EN/VI, Draft không public, publish, link detail và SEO.
- Admin: login/logout, mỗi role, CRUD Products/News, restore CMS, Media, Leads.
- Contact: dữ liệu gửi thật và xuất hiện trong Leads, lỗi form, liên kết sản phẩm.
- Favorites: thêm/xóa, refresh, đổi ngôn ngữ.
- CMS: chỉ Published ra public, locale độc lập, history và ảnh nền; **không công khai Draft**.
- Giao diện: lưới căn lề, logo header/footer, hover/active, transitions Figma, màn hình 320/375/768/1024/1440px, bàn phím/mobile.
- Production: DNS/HTTPS, cookie Secure, CORS, upload persistence, tự restart service, backup **và restore thật**.

Một route trả HTTP 200 **không chứng minh** tính năng tương tác hoặc dữ liệu đúng; không đánh dấu release “100% hoàn tất” trước khi UAT & kiểm tra VPS thành công.

## 16. Hướng dẫn phát triển / bảo trì an toàn

1. Luôn bắt đầu từ `main` đã cập nhật; tạo nhánh tính năng mới.
2. Đọc `README.md`, các file `package.json`, controller + DTO + entity, frontend entrypoint liên quan, migration đã có, và các module CSS cùng phạm vi.
3. Trước khi sửa, lập bản đồ **trang → API → service → entity → quyền**; tránh sửa một phía gây lệch dữ liệu.
4. Khi thay schema DB: viết migration, không dùng `synchronize: true`; bổ sung validation và test.
5. Khi thay CMS registry: cập nhật Site Editor, Quick Edit, public render, default translations/Media và test Draft/Published.
6. Khi chỉnh Figma: **không sửa ngoài yêu cầu**, giữ section geometry, gradient, clip-path và transition. Không thêm CSS override chồng chéo nếu có thể sửa đúng selector gốc.
7. Không thay logo tùy ý; asset chính thức cần nhất quán Header/Footer và các trang có SVG inline.
8. Kiểm tra tsc/build/lint/test, browser flows và `git diff`; commit nhỏ, PR review; không đưa secrets, backup/ZIP/CSV vào Git.
9. Sau khi merge, chạy build trên **chính `main`**, tạo release tag và deploy bằng SHA.

## 17. Hướng dẫn cho AI tiếp quản

Khi AI khác nhận repo, cung cấp cùng với yêu cầu:

> Dự án này là MILA GLOBAL (Next.js 16/React 19, NestJS 12, TypeORM/PostgreSQL). Hãy đọc README.md và đối chiếu source HEAD trước khi sửa. Ưu tiên branch main sau merge. Giữ nguyên Figma, transitions, grid, logo, CMS Draft/Published và bảo mật auth. Đọc controller/DTO/service/entity và CSS cascade trước khi thay đổi; tuyệt đối không đoán endpoint hoặc tên file. Mỗi thay đổi phải kèm giải thích, file thay, test TypeScript/build/lint và quy trình rollback. Không sửa hoặc triển khai khi chưa xác minh biến môi trường, migrations và an toàn dữ liệu.

**AI nên kiểm tra theo thứ tự:** `git status -sb` → `package.json` → `frontend/src/app` → `backend/src/app.module.ts` → controller/DTO/entity → `backend/data-source.ts` & migrations → `deploy/` → tự chạy tests. File README là **bản đồ định hướng**, mã nguồn luôn là chuẩn cuối nếu đã có commit mới.

## 18. Những vấn đề đã biết / hướng cải tiến

| Ưu tiên | Vấn đề | Hành động |
|---|---|---|
| P0 | Chưa thực hiện production deploy/UAT của HEAD này | Chạy verification trên `main`, staging, UAT và VPS smoke |
| P0 | Migration CLI + `dotenv/config` cần xác minh clean install | Chạy `npm ci`, `npm run migration:run` trên staging; chốt direct dependency |
| P0 | Backup mới có script local; chưa có off-site/restore drill | Thiết lập cron, lưu ngoài VPS, thử restore |
| P1 | `main` đã commit backup/source ZIP/CSV | Kiểm tra và dọn Git bằng commit riêng, không mất dữ liệu thật |
| P1 | Legal pages vẫn là bản Draft | Doanh nghiệp xác nhận điều khoản, privacy, liên hệ, cookie |
| P1 | Sitemap/canonical EN/VI còn giới hạn | Hoàn thiện hreflang, canonical, dynamic route/cách xử lý query locale |
| P1 | Media xóa chưa kiểm tra CMS references | Mở rộng kiểm tra trước Delete |
| P1 | Header/Footer có thể có SVG logo và PNG khác nhau | Tập trung branding vào asset/component chung |
| P2 | Nhiều CSS file chỉnh grid | Hợp nhất từng bước sau khi chụp visual regression |
| P2 | Observability | Structured logs, metrics, alerting, disk/DB monitoring |

## 19. Checklist trước khi công bố chính thức

- [ ] Mã nguồn trên `main` sạch, không có merge conflict, đã định danh release SHA/tag.
- [ ] Backend/Frontend `npm ci`, TypeScript, build, lint, tests, DB migration staging đều PASS.
- [ ] Đã kiểm tra auth/RBAC, Contact → Lead, CMS Draft/Published, Products/News EN/VI, Upload, Favorites.
- [ ] Đã kiểm tra giao diện đa kích thước và giữ transition/hover/branding đúng mẫu.
- [ ] Domain GoDaddy đã trỏ IP VPS, HTTPS certificate hợp lệ và renew tự động.
- [ ] `NODE_ENV=production`, `FRONTEND_URLS`, `DATABASE_URL`, `JWT_SECRET`, public/internal API URL đúng; không lộ secrets.
- [ ] DB không public, app ports không public, SSH/firewall hợp lý.
- [ ] Nginx, systemd, health và auto-start hoạt động sau reboot.
- [ ] Schema/DB migration và seed admin hợp lệ, không xóa dữ liệu cũ.
- [ ] Backup DB/uploads ngoài VPS, thử phục hồi thành công.
- [ ] Sitemap/robots/canonical trên domain thật và Legal pages đã được phê duyệt.
- [ ] Có tài liệu rollback, người chịu trách nhiệm vận hành và cơ chế xử lý sự cố.

---

**Nguồn ưu tiên khi kiểm tra:** `README.md` này → `frontend/package.json` & `backend/package.json` → `backend/src/main.ts` & `app.module.ts` → `backend/data-source.ts` → controllers/DTO/entities/migrations → trang frontend và CSS → `deploy/`. Khi source thay đổi, cập nhật README trong cùng Pull Request.
