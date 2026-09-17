# MILA GLOBAL — MASTER PROJECT GUIDE V2
## Full-stack Corporate Marketing Website — From Zero to Production

> **Document status:** Implementation-ready master guide  
> **Project:** Mila Global  
> **Primary purpose:** Corporate marketing + product presentation + lead generation  
> **Architecture goal:** MVP nhỏ, code sạch, modular/OOP ở backend, dễ bảo trì và mở rộng trong tương lai  
> **Primary locales:** Vietnamese (`vi`) and English (`en`)

---

# 0. ĐỌC PHẦN NÀY TRƯỚC KHI CODE

## 0.1 Mục tiêu của project

Mila Global **không phải ERP, marketplace hay e-commerce ở MVP**.

Business flow chính:

```text
Khách truy cập website
        ↓
Hiểu Mila Global là ai
        ↓
Hiểu năng lực / sản phẩm
        ↓
Xem sản phẩm
        ↓
Xem chi tiết sản phẩm
        ↓
Tin tưởng thương hiệu
        ↓
Request Quote / Contact
        ↓
Lead được lưu vào database
        ↓
Admin xử lý lead
```

## 0.2 Nguyên tắc kiến trúc

> **Không xây tương lai ngay hôm nay. Chỉ thiết kế hôm nay sao cho tương lai có thể được thêm vào mà không phải rewrite hệ thống.**

MVP:

```text
Home
About
Products
Product Detail
News
News Detail
Contact
Favorite
Request Quote / Inquiry
Admin
i18n
SEO
Analytics
Security
Testing
Deployment
```

Tương lai có thể thêm độc lập:

```text
Solutions
Services
Projects / Case Studies
Industries
Documents
Advanced Search
CRM Integration
Quotation
Customer Portal
E-commerce
```

Không code các module tương lai trước khi business cần.

---

# 1. CUSTOMER EXPERIENCE

## 1.1 Sitemap MVP

```text
Mila Global
│
├── /vi
├── /en
│
├── /vi/products
├── /en/products
│
├── /vi/products/:slug
├── /en/products/:slug
│
├── /vi/news
├── /en/news
│
├── /vi/news/:slug
├── /en/news/:slug
│
└── Contact
```

Home là landing/corporate page dài:

```text
Navbar
  ↓
Hero
  ↓
About Mila Global
  ↓
Capabilities / Why Mila Global
  ↓
Featured Products
  ↓
Trust / Certifications / Partners
  ↓
News
  ↓
Contact / CTA
  ↓
Footer
```

Nếu business sau này cần:

```text
Solutions
Services
Projects
Industries
```

thì thêm route/module độc lập.

---

# 2. HOME PAGE

## 2.1 Navbar

Desktop:

```text
Logo | About | Products | News | Contact | Language
```

Mobile:

```text
Logo | Menu
```

Navigation:

```text
Logo/Home → /
About → #about
Products → #products
News → #news
Contact → #contact
```

Dùng:

```css
html {
  scroll-behavior: smooth;
}
```

Không cần tạo `useSmoothScroll.ts` chỉ cho anchor scrolling.

`/` redirect về `/vi`.

## 2.2 Hero

Hero phải trả lời nhanh:

```text
Mila Global là ai?
Mila Global làm gì?
Phục vụ ai?
Giá trị khác biệt là gì?
CTA tiếp theo là gì?
```

CTA đề xuất:

```text
Explore Products
Request a Quote
Contact Us
```

Không dùng text/claim chưa được doanh nghiệp xác nhận.

## 2.3 About

Nội dung:

```text
Company introduction
Story
Capabilities
Markets
Quality
Certificates / partners nếu có thật
```

## 2.4 Featured Products

Home chỉ hiển thị khoảng:

```text
3–6 products
```

Thứ tự:

```text
featured = true
        ↓
sortOrder
        ↓
engagement signal nếu cần
```

Admin vẫn là người kiểm soát `featured`.

## 2.5 Trust

Có thể hiển thị:

```text
Certificates
Partners
Markets
Experience
Quality standards
```

Chỉ dùng thông tin thật.

## 2.6 News

Home hiển thị:

```text
featured news
hoặc
latest published news
```

## 2.7 Contact

Contact nằm gần cuối Home:

```text
Name *
Company
Email *
Phone
Country
Product interested in
Message *
```

---

# 3. PRODUCTS

## 3.1 Product card

```text
┌─────────────────────────────┐
│                             │
│          IMAGE              │
│                             │
├─────────────────────────────┤
│ Product name                │
│ Short description           │
│                             │
│ ♡              More Details │
└─────────────────────────────┘
```

Favorite:

```text
♡ → ♥
```

Accessibility:

```text
Add to favorites
Remove from favorites
```

## 3.2 Product detail

Route:

```text
/vi/products/:slug
/en/products/:slug
```

Content:

```text
Product name
Cover image
Short description
Full description
Specifications
Applications
Features
Favorite
Request a Quote
Contact Us
```

SEO metadata động theo locale.

## 3.3 Product ranking

Không dùng `likeCount` làm ranking duy nhất.

MVP:

```text
featured
→ sortOrder
→ optional engagement
```

---

# 4. FAVORITE

Customer:

```http
POST /products/:id/like
```

Backend:

```text
1. Validate ID
2. Check Product exists
3. Rate limit
4. Increment likeCount
5. Return result
```

MVP có thể lưu trạng thái đã like bằng:

```text
localStorage
hoặc
cookie
```

Nhưng:

> localStorage/cookie chỉ phục vụ UX, không phải security hoặc anti-abuse.

Nếu request thất bại:

```text
optimistic UI
→ request
→ success: giữ state
→ fail: rollback state
```

---

# 5. NEWS

## 5.1 Listing

```text
/vi/news
/en/news
```

Pagination từ đầu.

## 5.2 Detail

```text
/vi/news/:slug
/en/news/:slug
```

Content:

```text
Title
Date
Cover
Excerpt
Content
Related news
```

Public chỉ hiển thị:

```text
PUBLISHED
```

Admin có thể xem:

```text
DRAFT
PUBLISHED
ARCHIVED
```

---

# 6. LEAD / CONTACT

## 6.1 Form

```text
Name *
Company
Email *
Phone
Country
Product interested in
Message *
```

Backend:

```http
POST /leads
```

Flow:

```text
DTO validation
      ↓
Rate limit
      ↓
Save Lead
      ↓
Send notification email
```

**Quan trọng:**

```text
DB save thành công
        ↓
Email lỗi
        ↓
Lead vẫn phải tồn tại
```

Không rollback Lead chỉ vì Resend lỗi.

## 6.2 Lead source

Nên lưu:

```text
source
```

Ví dụ:

```text
home_contact
product_detail
news
direct_contact
```

Sau này marketing analytics sẽ biết lead đến từ đâu.

---

# 7. MVP SCOPE

## 7.1 Bắt buộc

```text
[ ] Home
[ ] About
[ ] Products
[ ] Product Detail
[ ] News
[ ] News Detail
[ ] Contact
[ ] Favorite
[ ] Request Quote / Inquiry
[ ] Admin Login
[ ] Admin Dashboard
[ ] Admin Products
[ ] Admin News
[ ] Admin Leads
[ ] Admin Media
[ ] Admin Users
[ ] Vietnamese
[ ] English
[ ] SEO
[ ] Security
[ ] Analytics / GTM
[ ] Testing
[ ] Deployment
[ ] Backup
```

## 7.2 Chưa làm

```text
[ ] Solutions
[ ] Services
[ ] Projects
[ ] Industries
[ ] AI
[ ] Recommendation engine
[ ] Advanced CRM
[ ] Complex permission matrix
[ ] Enterprise DAM
[ ] E-commerce
[ ] Customer portal
```

---

# 8. TECH STACK

## 8.1 Frontend

```text
Next.js App Router
TypeScript
Tailwind CSS
next-intl
next-themes
```

React:

```text
Functional components
Hooks
Server Components khi phù hợp
Client Components chỉ khi cần interactivity/browser API
```

Không ép OOP vào React.

## 8.2 Backend

```text
NestJS
TypeScript
TypeORM
PostgreSQL
Passport
JWT
class-validator
class-transformer
Helmet
@nestjs/throttler
bcrypt
```

OOP/module architecture chủ yếu ở backend.

## 8.3 Infrastructure

```text
GitHub
Vercel              → Next.js
Railway / VPS       → NestJS
PostgreSQL          → Database
Cloudflare R2       → Images / media
Resend              → Email
Google Tag Manager  → Analytics
```

Provider có thể thay đổi sau này.

---

# 9. KIẾN TRÚC TỔNG THỂ

```text
                         MILA GLOBAL
                              │
             ┌────────────────┴────────────────┐
             │                                 │
         CUSTOMER                             ADMIN
             │                                 │
             ↓                                 ↓
          Next.js                            Next.js
             │                                 │
             └────────────────┬────────────────┘
                              ↓
                         NestJS REST API
                              │
             ┌────────────────┼────────────────┐
             ↓                ↓                ↓
        PostgreSQL            R2              Resend
             │                │                 │
             │                │                 └── Email
             │                └── Media
             │
             ├── Users
             ├── Products
             ├── ProductTranslations
             ├── News
             ├── NewsTranslations
             ├── Media
             └── Leads
```

---

# 10. MONOREPO / FOLDER STRUCTURE

Repository:

```text
mila-global/
│
├── frontend/
│
├── backend/
│
├── docs/
│
├── .gitignore
├── README.md
└── package.json                # optional root workspace
```

Không bắt buộc dùng monorepo tooling phức tạp ở MVP.

Có thể dùng một Git repository chứa:

```text
frontend/
backend/
docs/
```

---

# 11. FRONTEND FOLDER STRUCTURE

Mục tiêu sau khi hoàn thành:

```text
frontend/
├── app/
│   ├── [locale]/
│   │   ├── layout.tsx
│   │   ├── page.tsx
│   │   ├── products/
│   │   │   ├── page.tsx
│   │   │   └── [slug]/
│   │   │       └── page.tsx
│   │   └── news/
│   │       ├── page.tsx
│   │       └── [slug]/
│   │           └── page.tsx
│   │
│   ├── admin/
│   │   ├── login/
│   │   ├── layout.tsx
│   │   ├── page.tsx
│   │   ├── products/
│   │   ├── news/
│   │   ├── leads/
│   │   ├── media/
│   │   └── users/
│   │
│   ├── sitemap.ts
│   ├── robots.ts
│   └── globals.css
│
├── components/
│   ├── layout/
│   │   ├── Navbar.tsx
│   │   └── Footer.tsx
│   │
│   ├── home/
│   │   ├── Hero.tsx
│   │   ├── AboutSection.tsx
│   │   ├── CapabilitySection.tsx
│   │   ├── ProductSection.tsx
│   │   ├── TrustSection.tsx
│   │   ├── NewsSection.tsx
│   │   └── ContactSection.tsx
│   │
│   ├── products/
│   │   ├── ProductCard.tsx
│   │   ├── ProductGrid.tsx
│   │   ├── FavoriteButton.tsx
│   │   └── ProductDetail.tsx
│   │
│   ├── news/
│   │   ├── NewsCard.tsx
│   │   └── NewsList.tsx
│   │
│   ├── forms/
│   │   └── LeadForm.tsx
│   │
│   └── ui/
│
├── hooks/
├── lib/
│   ├── api/
│   ├── auth/
│   ├── analytics/
│   └── utils/
│
├── types/
├── config/
├── messages/
│   ├── vi.json
│   └── en.json
│
├── public/
├── middleware.ts
├── next.config.ts
├── tsconfig.json
├── package.json
├── .env.local
└── .env.example
```

---

# 12. BACKEND FOLDER STRUCTURE

Mục tiêu:

```text
backend/
├── src/
│   ├── auth/
│   │   ├── auth.module.ts
│   │   ├── auth.controller.ts
│   │   ├── auth.service.ts
│   │   ├── dto/
│   │   │   └── login.dto.ts
│   │   ├── guards/
│   │   │   └── jwt-auth.guard.ts
│   │   └── strategies/
│   │       └── jwt.strategy.ts
│   │
│   ├── users/
│   │   ├── users.module.ts
│   │   ├── users.controller.ts
│   │   ├── users.service.ts
│   │   ├── users.repository.ts
│   │   ├── entities/
│   │   │   └── user.entity.ts
│   │   └── dto/
│   │
│   ├── products/
│   │   ├── products.module.ts
│   │   ├── products.controller.ts
│   │   ├── products.service.ts
│   │   ├── products.repository.ts
│   │   ├── entities/
│   │   │   ├── product.entity.ts
│   │   │   └── product-translation.entity.ts
│   │   └── dto/
│   │       ├── create-product.dto.ts
│   │       └── update-product.dto.ts
│   │
│   ├── news/
│   │   ├── news.module.ts
│   │   ├── news.controller.ts
│   │   ├── news.service.ts
│   │   ├── news.repository.ts
│   │   ├── entities/
│   │   │   ├── news.entity.ts
│   │   │   └── news-translation.entity.ts
│   │   └── dto/
│   │
│   ├── leads/
│   │   ├── leads.module.ts
│   │   ├── leads.controller.ts
│   │   ├── leads.service.ts
│   │   ├── leads.repository.ts
│   │   ├── entities/
│   │   │   └── lead.entity.ts
│   │   └── dto/
│   │
│   ├── media/
│   │   ├── media.module.ts
│   │   ├── media.controller.ts
│   │   ├── media.service.ts
│   │   ├── r2.service.ts
│   │   ├── entities/
│   │   │   └── media.entity.ts
│   │   └── dto/
│   │
│   ├── seo/
│   ├── health/
│   ├── common/
│   │   ├── decorators/
│   │   ├── guards/
│   │   ├── interceptors/
│   │   ├── filters/
│   │   ├── pipes/
│   │   ├── constants/
│   │   └── types/
│   │
│   ├── config/
│   ├── database/
│   ├── app.module.ts
│   └── main.ts
│
├── migrations/
├── scripts/
│   └── seed-admin.ts
├── test/
├── .env
├── .env.example
├── package.json
└── tsconfig.json
```

---

# 13. OOP / MODULE RULES

Mỗi backend module có trách nhiệm riêng:

```text
Module
 ├── Controller
 ├── Service
 ├── Repository
 ├── Entity
 └── DTO
```

Flow:

```text
HTTP Request
     ↓
Controller
     ↓
DTO validation
     ↓
Service
     ↓
Repository
     ↓
Database
```

Không:

```text
Controller
   ↓
Database trực tiếp
```

Không nhét business logic lớn vào Controller.

Service chịu business logic.

Repository chịu data access.

Entity mô tả persistence model.

DTO mô tả input/output contract phù hợp.

---

# 14. PHASE -1 — BUSINESS / CONTENT / DESIGN CONTRACT

**Không code trước phase này.**

Chuẩn bị:

```text
Company name
Logo
Logo variants
Brand colors
Fonts
Company introduction
Company story
Capabilities
Markets
Certificates
Partners
Contact information
Phone
Email
Address
Social links
Product list
Product images
Product specifications
News examples
VI content
EN content
```

Nếu chưa có dữ liệu thật:

```text
mock data
```

nhưng phải đánh dấu:

```text
MOCK / PLACEHOLDER
```

Không để developer vô tình đưa fake claims lên production.

## 14.1 Chốt design tokens

```text
Brand primary
Brand secondary
Background
Foreground
Muted
Border
Card
Success
Warning
Error
```

Typography:

```text
Heading
Body
Caption
Button
Navigation
```

Spacing:

```text
xs
sm
md
lg
xl
2xl
```

Components:

```text
Button
Input
Textarea
Select
Card
Badge
Modal
Toast
Pagination
```

---

# 15. PHASE 0 — MÁY WINDOWS

## 15.1 Kiểm tra PowerShell

Mở PowerShell:

```powershell
$PSVersionTable
```

## 15.2 Kiểm tra Git

```powershell
git --version
```

Nếu chưa có Git, cài Git for Windows từ website chính thức của Git.

Sau khi cài:

```powershell
git --version
```

## 15.3 Kiểm tra Node.js

```powershell
node -v
npm -v
```

Nếu chưa có Node.js, cài bản **LTS**.

Sau đó đóng/mở lại PowerShell:

```powershell
node -v
npm -v
```

## 15.4 Kiểm tra editor

Khuyến nghị:

```text
VS Code
```

Extensions có thể dùng:

```text
ESLint
Prettier
Tailwind CSS IntelliSense
GitLens
```

Không bắt buộc cài tất cả.

## 15.5 PostgreSQL

Cần có:

```text
PostgreSQL
pgAdmin
```

Kiểm tra:

```powershell
psql --version
```

Nếu `psql` chưa nằm trong PATH, có thể dùng pgAdmin hoặc thêm PostgreSQL `bin` vào PATH.

---

# 16. TẠO PROJECT DIRECTORY

PowerShell:

```powershell
mkdir mila-global
cd mila-global
```

Tạo các folder:

```powershell
New-Item -ItemType Directory -Path frontend
New-Item -ItemType Directory -Path backend
New-Item -ItemType Directory -Path docs
```

---

# 17. GIT INITIALIZATION

```powershell
git init
git branch -M main
```

Tạo `.gitignore` ở root:

```gitignore
node_modules/
.next/
dist/
coverage/
.env
.env.*
!.env.example
*.log
.DS_Store
.vscode/
```

Nếu team có file env template cần commit:

```text
.env.example
```

được phép commit.

Secret thật:

```text
.env
.env.local
```

không commit.

Kiểm tra:

```powershell
git status
```

---

# 18. GITHUB REPOSITORY

Tạo repository riêng trên GitHub:

```text
mila-global
```

Sau đó:

```powershell
git remote add origin <YOUR_GITHUB_REPOSITORY_URL>
git remote -v
```

Không ghi URL giả vào code.

Commit đầu tiên:

```powershell
git add .
git commit -m "chore: initialize project"
git push -u origin main
```

---

# 19. BRANCHING

Không làm feature trực tiếp trên `main`.

Ví dụ:

```powershell
git switch -c feature/frontend-foundation
```

Các branch:

```text
feature/frontend
feature/backend
feature/auth
feature/products
feature/news
feature/media
feature/leads
feature/admin
feature/seo
feature/analytics
fix/...
refactor/...
docs/...
```

Workflow:

```text
feature/*
    ↓
push
    ↓
Pull Request
    ↓
review/test
    ↓
main
```

---

# 20. FRONTEND SETUP

Từ root:

```powershell
npx create-next-app@latest frontend
```

Nếu CLI hỏi, chọn:

```text
TypeScript       → Yes
ESLint           → Yes
Tailwind CSS     → Yes
src/ directory   → tùy architecture; guide này dùng app/ trực tiếp
App Router       → Yes
Turbopack        → tùy
Import alias     → Yes
```

Sau đó:

```powershell
cd frontend
```

Cài package:

```powershell
npm install next-intl next-themes
```

Kiểm tra:

```powershell
npm run dev
```

Mở:

```text
http://localhost:3000
```

Dừng server:

```text
Ctrl + C
```

---

# 21. FRONTEND ENV

Tạo:

```text
frontend/.env.example
```

Nội dung:

```env
NEXT_PUBLIC_API_URL=http://localhost:3001
NEXT_PUBLIC_GTM_ID=
```

Tạo local env:

```powershell
Copy-Item .env.example .env.local
```

Sau đó sửa:

```env
NEXT_PUBLIC_API_URL=http://localhost:3001
NEXT_PUBLIC_GTM_ID=
```

### Quy tắc

`NEXT_PUBLIC_*`:

```text
Có thể xuất hiện trong browser bundle.
```

Không đặt:

```text
DATABASE_URL
JWT_SECRET
R2_SECRET_ACCESS_KEY
RESEND_API_KEY
```

vào frontend.

---

# 22. TAILWIND / DESIGN TOKENS

Tailwind version có thể thay đổi theo thời điểm cài package.

Không hardcode một version chỉ vì guide được viết tại một thời điểm.

Với Tailwind v4, có thể tổ chức token trong CSS:

```css
@import "tailwindcss";

@theme inline {
  --color-brand-primary: ...;
  --color-brand-secondary: ...;
  --color-background: ...;
  --color-foreground: ...;
}
```

Sử dụng semantic token:

```text
background
foreground
muted
border
primary
secondary
card
```

Không rải màu brand bằng hex ở hàng trăm component.

Ví dụ tốt:

```tsx
className="bg-brand-primary text-white"
```

thay vì:

```tsx
className="bg-[#123456]"
```

ở mọi nơi.

---

# 23. I18N SETUP

Locales:

```text
vi
en
```

Messages:

```text
messages/
├── vi.json
└── en.json
```

Ví dụ:

```json
{
  "navbar": {
    "home": "Trang chủ",
    "about": "Giới thiệu",
    "products": "Sản phẩm",
    "news": "Tin tức",
    "contact": "Liên hệ"
  }
}
```

English:

```json
{
  "navbar": {
    "home": "Home",
    "about": "About Us",
    "products": "Products",
    "news": "News",
    "contact": "Contact"
  }
}
```

Không hardcode text cần dịch trong component.

Dynamic content:

```text
Database
    ↓
ProductTranslation
NewsTranslation
```

Static UI:

```text
messages/vi.json
messages/en.json
```

---

# 24. LOCALE ROUTING

Mục tiêu:

```text
/
→ /vi
```

Public:

```text
/vi
/en

/vi/products
/en/products

/vi/products/:slug
/en/products/:slug

/vi/news
/en/news

/vi/news/:slug
/en/news/:slug
```

Admin không cần locale bắt buộc:

```text
/admin
```

---

# 25. BACKEND SETUP

Từ root:

```powershell
cd ..
nest new backend
```

Nếu Nest CLI chưa có:

```powershell
npm install -g @nestjs/cli
```

Kiểm tra:

```powershell
nest --version
```

Sau đó:

```powershell
cd backend
```

---

# 26. BACKEND DEPENDENCIES

Cài:

```powershell
npm install @nestjs/typeorm typeorm pg
npm install @nestjs/config
npm install class-validator class-transformer
npm install @nestjs/passport passport passport-jwt
npm install @nestjs/jwt
npm install bcrypt
npm install @nestjs/throttler
npm install helmet
```

Types:

```powershell
npm install -D @types/bcrypt
```

Nếu cần Swagger:

```powershell
npm install @nestjs/swagger
```

Test packages có thể dùng theo stack được chọn bởi Nest project:

```text
Jest
Supertest
```

---

# 27. BACKEND ENV

Tạo:

```text
backend/.env.example
```

```env
NODE_ENV=development
PORT=3001

DATABASE_URL=postgresql://postgres:YOUR_PASSWORD@localhost:5432/mila_global

JWT_SECRET=CHANGE_ME
JWT_EXPIRES_IN=1d

FRONTEND_URLS=http://localhost:3000

R2_ACCOUNT_ID=
R2_ACCESS_KEY_ID=
R2_SECRET_ACCESS_KEY=
R2_BUCKET_NAME=
R2_PUBLIC_BASE_URL=

RESEND_API_KEY=
RESEND_FROM_EMAIL=
LEAD_NOTIFICATION_EMAIL=

ADMIN_EMAIL=
ADMIN_PASSWORD=
```

Tạo local:

```powershell
Copy-Item .env.example .env
```

**Không commit `.env`.**

---

# 28. DATABASE LOCAL

## 28.1 Tạo database bằng pgAdmin

Mở pgAdmin:

```text
Servers
  ↓
PostgreSQL
  ↓
Databases
  ↓
Create
  ↓
Database name:
mila_global
```

Hoặc dùng SQL:

```sql
CREATE DATABASE mila_global;
```

## 28.2 DATABASE_URL

Ví dụ local:

```env
DATABASE_URL=postgresql://postgres:password@localhost:5432/mila_global
```

Thay:

```text
password
```

bằng password PostgreSQL thật.

Không commit password.

---

# 29. CONFIG MODULE

Trong `app.module.ts`:

```ts
ConfigModule.forRoot({
  isGlobal: true,
})
```

Backend lấy env qua:

```ts
ConfigService
```

Không hardcode secret.

---

# 30. DATABASE CONFIG

TypeORM:

```text
synchronize = false
```

Production:

```text
synchronize=false
```

Migration là source of truth của schema.

Development có thể dùng synchronize tạm thời trong giai đoạn cực sớm nếu cần prototype, nhưng phải quay về migration trước khi production.

Khuyến nghị guide này:

```text
Migration-first
```

ngay từ đầu.

---

# 31. DATABASE ENTITY MODEL

## 31.1 User

```text
User
├── id
├── email
├── passwordHash
├── role
├── createdAt
└── updatedAt
```

Roles:

```text
EDITOR
ADMIN
SUPER_ADMIN
```

## 31.2 Media

```text
Media
├── id
├── url
├── filename
├── type
├── mimeType
├── size
├── width
├── height
├── alt
├── uploadedBy
├── createdAt
└── updatedAt
```

File thật:

```text
Cloudflare R2
```

Database chỉ lưu:

```text
URL / object key / metadata
```

## 31.3 Product

```text
Product
├── id
├── coverMediaId nullable
├── status
├── featured
├── sortOrder
├── viewCount
├── clickCount
├── likeCount
├── createdAt
└── updatedAt
```

Status:

```text
DRAFT
PUBLISHED
ARCHIVED
```

## 31.4 ProductTranslation

```text
ProductTranslation
├── id
├── productId
├── locale
├── name
├── slug
├── shortDescription
├── description
├── seoTitle
├── seoDescription
├── createdAt
└── updatedAt
```

Constraints:

```text
UNIQUE(productId, locale)
UNIQUE(locale, slug)
```

Ví dụ:

```text
vi → may-bom-cong-nghiep
en → industrial-pump
```

Không đặt một `slug` chung trên Product.

## 31.5 News

```text
News
├── id
├── coverMediaId nullable
├── status
├── featured
├── publishedAt
├── createdAt
└── updatedAt
```

## 31.6 NewsTranslation

```text
NewsTranslation
├── id
├── newsId
├── locale
├── title
├── slug
├── excerpt
├── content
├── seoTitle
├── seoDescription
├── createdAt
└── updatedAt
```

Constraints:

```text
UNIQUE(newsId, locale)
UNIQUE(locale, slug)
```

## 31.7 Lead

```text
Lead
├── id
├── name
├── company
├── email
├── phone
├── country
├── message
├── source
├── productId nullable
├── status
├── createdAt
└── updatedAt
```

Status:

```text
NEW
CONTACTED
QUALIFIED
CLOSED
SPAM
```

Future optional fields:

```text
assignedTo
solutionId
projectId
industryId
```

Không thêm trước khi business cần.

---

# 32. FUTURE DATABASE EXTENSION

Khi business cần:

```text
Solution
SolutionTranslation

Service
ServiceTranslation

Project
ProjectTranslation

Industry
IndustryTranslation

Article
ArticleTranslation

ProductCategory
ProductCategoryTranslation

ProductDocument
ProductSpecification
ProductGallery
```

Pattern:

```text
Entity
Translation
DTO
Service
Controller
Repository
Admin UI
Public UI
SEO
Migration
Tests
```

Không phá Product/News/Lead hiện tại.

---

# 33. MIGRATION WORKFLOW

Mỗi schema change:

```text
Entity change
    ↓
Generate/Create migration
    ↓
Review migration
    ↓
Run local
    ↓
Run tests
    ↓
Commit migration
```

Tên migration:

```text
001-create-users
002-create-media
003-create-products
004-create-product-translations
005-create-news
006-create-news-translations
007-create-leads
```

Không:

```text
production DB edit manually
```

rồi quên cập nhật migration.

---

# 34. ERROR CONTRACT

Không dùng các error code không liên quan như:

```text
GIFT_NOT_FOUND
INVALID_RECIPIENT_ID
DECRYPT_FAILED
UNSUPPORTED_VERSION
```

Dùng:

```text
VALIDATION_ERROR
UNAUTHORIZED
FORBIDDEN
NOT_FOUND

PRODUCT_NOT_FOUND
NEWS_NOT_FOUND
LEAD_NOT_FOUND
MEDIA_NOT_FOUND

DUPLICATE_SLUG
MEDIA_UPLOAD_FAILED
RATE_LIMITED
INTERNAL_ERROR
```

Response:

```json
{
  "statusCode": 404,
  "code": "PRODUCT_NOT_FOUND",
  "message": "Product not found"
}
```

Frontend xử lý logic dựa trên `code`, không parse text `message`.

---

# 35. HTTP STATUS CONTRACT

```text
200 OK
201 Created
204 No Content

400 Bad Request
401 Unauthorized
403 Forbidden
404 Not Found
409 Conflict
422 Unprocessable Entity nếu architecture dùng riêng
429 Too Many Requests

500 Internal Server Error
```

Không cần dùng 422 nếu toàn hệ thống đã thống nhất validation bằng 400.

Điều quan trọng là:

> Chọn một contract và dùng nhất quán.

---

# 36. GLOBAL VALIDATION

Trong `main.ts`:

```ts
app.useGlobalPipes(
  new ValidationPipe({
    whitelist: true,
    forbidNonWhitelisted: true,
    transform: true,
  }),
);
```

Ý nghĩa:

```text
whitelist
→ bỏ field không nằm trong DTO

forbidNonWhitelisted
→ reject request có field lạ

transform
→ transform type khi DTO cần
```

Frontend validation:

```text
UX
```

Backend validation:

```text
Security + correctness
```

---

# 37. SECURITY FOUNDATION

## 37.1 Helmet

```ts
app.use(helmet());
```

## 37.2 CORS

Env:

```env
FRONTEND_URLS=http://localhost:3000
```

Production:

```env
FRONTEND_URLS=https://www.example.com
```

Nếu có nhiều origin, parse allowlist.

Không dùng:

```text
*
```

cho authenticated workflow.

## 37.3 JWT

JWT lưu trong:

```text
HttpOnly cookie
```

Không:

```text
localStorage
sessionStorage
```

Cookie production:

```text
httpOnly=true
secure=true
sameSite=lax
```

## 37.4 Password

```text
bcrypt
```

Không plaintext.

Không log:

```text
password
JWT
API key
R2 secret
database URL
```

---

# 38. CSRF

MVP:

```text
HttpOnly cookie
SameSite=Lax
CORS allowlist
```

Nếu sau này deployment/auth workflow cần strict CSRF protection:

```text
CSRF token
```

có thể được bổ sung.

Không tuyên bố `SameSite` là giải pháp cho mọi CSRF scenario.

---

# 39. RATE LIMITING

Dùng:

```text
@nestjs/throttler
```

Sensitive endpoints:

```text
POST /auth/login
POST /leads
POST /products/:id/like
POST /products/:id/click
```

có limit phù hợp.

Anti-spam production có thể bổ sung:

```text
CAPTCHA / Turnstile
honeypot
IP/user-agent heuristics
```

nếu thực tế có spam.

---

# 40. AUTH MODULE

Structure:

```text
auth/
├── auth.module.ts
├── auth.controller.ts
├── auth.service.ts
├── dto/
│   └── login.dto.ts
├── guards/
│   └── jwt-auth.guard.ts
└── strategies/
    └── jwt.strategy.ts
```

Login:

```http
POST /auth/login
```

Flow:

```text
Validate DTO
    ↓
Find user
    ↓
bcrypt.compare()
    ↓
Create JWT
    ↓
Set HttpOnly cookie
    ↓
Return safe user information
```

Không return:

```text
passwordHash
JWT secret
```

Logout:

```http
POST /auth/logout
```

→ clear cookie.

---

# 41. ADMIN SEED

Script:

```text
scripts/seed-admin.ts
```

Command:

```powershell
npm run seed:admin
```

Env:

```env
ADMIN_EMAIL=
ADMIN_PASSWORD=
```

Flow:

```text
read env
→ validate
→ hash password
→ find existing user
→ create if missing
```

Nếu user đã tồn tại:

```text
không tạo duplicate
```

Không hardcode admin password trong source.

---

# 42. RBAC

## EDITOR

```text
read products
read news
read leads
```

## ADMIN

```text
EDITOR
create/edit products
upload media
create/edit news
manage leads
```

## SUPER_ADMIN

```text
ADMIN
delete products
delete news
manage users
```

Backend mới là security boundary.

Frontend chỉ:

```text
hide/show UI
```

Backend vẫn phải:

```text
Guard
Role check
Permission check
```

---

# 43. PRODUCT API

## Public

```http
GET /products?page=1&limit=12
GET /products/:slug
POST /products/:id/view
POST /products/:id/click
POST /products/:id/like
```

## Admin

```http
GET /admin/products
POST /admin/products
PATCH /admin/products/:id
DELETE /admin/products/:id
```

## Public list

Response:

```json
{
  "items": [],
  "meta": {
    "page": 1,
    "limit": 12,
    "total": 0,
    "totalPages": 0
  }
}
```

Pagination từ đầu.

## Public detail

`GET /products/:slug` phải:

```text
locale
→ find translation by locale + slug
→ verify product published
→ return localized product
```

Draft/archived không được public như published.

---

# 44. PRODUCT CREATE / UPDATE

Admin create:

```text
Product
+
ProductTranslation[vi]
+
ProductTranslation[en]
```

Transaction:

```text
BEGIN
    create/update Product
    create/update VI translation
    create/update EN translation
COMMIT
```

Nếu lỗi:

```text
ROLLBACK
```

Slug conflict:

```text
409 DUPLICATE_SLUG
```

---

# 45. PRODUCT TRACKING

## View

```http
POST /products/:id/view
```

## Click

```http
POST /products/:id/click
```

## Like

```http
POST /products/:id/like
```

Trước counter mutation:

```text
check product exists
```

Nếu không:

```text
404 PRODUCT_NOT_FOUND
```

Rate limit chống abuse.

---

# 46. NEWS API

Public:

```http
GET /news?page=1&limit=12
GET /news/:slug
```

Admin:

```http
GET /admin/news
POST /admin/news
PATCH /admin/news/:id
DELETE /admin/news/:id
```

Public query:

```text
status = PUBLISHED
```

Admin query:

```text
all statuses
```

---

# 47. MEDIA / CLOUDFLARE R2

## Upload flow

```text
Admin
  ↓
JWT
  ↓
RBAC
  ↓
DTO / multipart validation
  ↓
MIME validation
  ↓
Magic-byte validation nếu áp dụng
  ↓
Size validation
  ↓
Generate safe object key
  ↓
Upload R2
  ↓
Create Media record
  ↓
Return media metadata
```

## MVP limits

```text
max 5 MB
jpg
jpeg
png
webp
```

Nếu cần PDF:

```text
application/pdf
```

được thêm explicit.

## Không dùng filename client trực tiếp làm object path

Dùng:

```text
UUID/randomized key
```

Ví dụ:

```text
products/2026/09/uuid.webp
```

## Không lưu binary image trong PostgreSQL

DB:

```text
metadata + object reference
```

R2:

```text
actual file
```

---

# 48. MEDIA METADATA

Tối thiểu:

```text
filename
mimeType
size
width
height
alt
uploadedBy
createdAt
```

`alt` rất quan trọng cho accessibility/SEO.

---

# 49. LEADS + RESEND

Public:

```http
POST /leads
```

DTO:

```text
name
company
email
phone
country
productId?
message
source
```

Flow:

```text
Validate
    ↓
Rate limit
    ↓
Verify optional product
    ↓
Save Lead
    ↓
Try send Resend email
    ↓
Return success
```

Nếu email fail:

```text
log error
Lead remains saved
```

Admin:

```http
GET /admin/leads
PATCH /admin/leads/:id/status
```

---

# 50. FRONTEND API LAYER

Không rải:

```ts
fetch("http://localhost:3001/...")
```

khắp component.

Tạo:

```text
lib/api/
├── client.ts
├── products.ts
├── news.ts
├── leads.ts
└── auth.ts
```

Ví dụ:

```ts
productsApi.getList()
productsApi.getBySlug()
productsApi.like()
```

Mục tiêu:

```text
Component
   ↓
API abstraction
   ↓
Backend
```

Sau này đổi REST provider/backend URL dễ hơn.

---

# 51. FRONTEND COMPONENT RULES

Component nên nhỏ và có trách nhiệm rõ:

```text
Navbar
Footer
Hero
ProductCard
ProductGrid
FavoriteButton
LeadForm
NewsCard
Pagination
```

Không tạo component khổng lồ:

```text
HomePageEverything.tsx
```

Không tạo abstraction chỉ để abstraction.

Rule:

> Chỉ tách component khi nó có reuse, trách nhiệm rõ, hoặc giúp page dễ đọc/bảo trì.

---

# 52. SERVER VS CLIENT COMPONENT

Mặc định:

```text
Server Component
```

Dùng Client Component khi cần:

```text
useState
useEffect
event handler
localStorage
browser API
interactive favorite
mobile menu state
```

Ví dụ:

```text
ProductCard
→ có thể Server Component

FavoriteButton
→ Client Component
```

Không biến toàn bộ Home thành:

```text
"use client"
```

nếu không cần.

---

# 53. FAVORITE FRONTEND

Flow:

```text
User clicks favorite
        ↓
Optimistic UI
        ↓
POST /products/:id/like
        ↓
Success
        ↓
Keep state
```

Failure:

```text
rollback
show error
```

localStorage key có thể:

```text
mila:favorites
```

Chỉ lưu product IDs hoặc state cần thiết.

---

# 54. CONTACT FORM FRONTEND

States:

```text
idle
loading
success
error
```

Validation:

```text
name required
email valid
message required
```

Submit:

```text
POST /leads
```

Success:

```text
clear form
show confirmation
```

Error:

```text
show safe error
```

Không expose:

```text
RESEND_API_KEY
DATABASE_URL
JWT_SECRET
```

---

# 55. ADMIN UI

Routes:

```text
/admin/login
/admin
/admin/products
/admin/news
/admin/leads
/admin/media
/admin/users
```

Admin layout:

```text
Sidebar
Topbar
Main content
```

Dashboard MVP:

```text
Products
News
New Leads
Popular / viewed products
```

Không cần làm dashboard analytics quá phức tạp.

---

# 56. ADMIN PRODUCTS

Table:

```text
Image
Name
Status
Featured
Views
Clicks
Likes
Updated
Actions
```

Create/Edit:

```text
VI
    name
    slug
    shortDescription
    description
    seoTitle
    seoDescription

EN
    name
    slug
    shortDescription
    description
    seoTitle
    seoDescription

Cover image
Status
Featured
Sort order
```

Actions:

```text
Create
Edit
Delete
Publish
Archive
Feature/Unfeature
Replace image
```

---

# 57. ADMIN NEWS

Editor:

```text
VI title
VI slug
VI excerpt
VI content
VI SEO

EN title
EN slug
EN excerpt
EN content
EN SEO

Cover
Status
Featured
PublishedAt
```

Actions:

```text
Create
Edit
Publish
Archive
Delete
Feature
```

---

# 58. ADMIN LEADS

Table:

```text
Name
Company
Email
Phone
Country
Product
Status
Source
Created
```

Status:

```text
NEW
CONTACTED
QUALIFIED
CLOSED
SPAM
```

Admin có thể:

```text
open lead
change status
filter
search
```

---

# 59. ADMIN MEDIA

Features:

```text
Upload
Preview
Search
Delete
```

Display:

```text
filename
type
size
dimensions
alt
uploadedBy
createdAt
```

Không cho user không có permission upload/delete.

---

# 60. ADMIN USERS

MVP:

```text
List users
Create user nếu business cần
Change role
Deactivate nếu business cần
```

Không để:

```text
EDITOR
```

tự nâng role cho chính mình.

`SUPER_ADMIN` quản lý role.

---

# 61. SEO

## Static page

Mỗi page có:

```text
title
description
canonical
Open Graph
```

## Product

Từ:

```text
ProductTranslation.seoTitle
ProductTranslation.seoDescription
```

## News

Từ:

```text
NewsTranslation.seoTitle
NewsTranslation.seoDescription
```

## Sitemap

```text
/sitemap.xml
```

Bao gồm:

```text
/vi
/en
/vi/products
/en/products
product URLs
news URLs
```

Chỉ đưa public URLs.

## Robots

```text
/robots.txt
```

Admin:

```text
noindex
```

Draft:

```text
không public
không sitemap
```

## Canonical

Localized URL phải canonical đúng locale.

## Hreflang

```text
vi
en
```

## Structured data

Có thể dùng:

```text
Organization
WebSite
BreadcrumbList
Product
Article
```

Chỉ khai báo schema phản ánh dữ liệu thật.

---

# 62. ANALYTICS / GTM

Không xây analytics database riêng ở MVP.

GTM events:

```text
page_view

product_view
product_click
product_like

request_quote_start
contact_start
contact_submit

phone_click
email_click
whatsapp_click

download_brochure
download_datasheet
```

Nếu không có brochure/datasheet:

```text
không track event giả
```

Business event quan trọng hơn vanity metrics.

---

# 63. ACCESSIBILITY

Phải có:

```text
Semantic HTML
alt text
keyboard navigation
visible focus
adequate contrast
form labels
aria-label khi cần
button đúng semantics
link đúng semantics
```

Favorite:

```html
<button aria-label="Add to favorites">
```

Không dùng `<div onClick>` thay button khi hành động là button.

---

# 64. RESPONSIVE

Test:

```text
Mobile
Tablet
Desktop
Large desktop
```

Đặc biệt:

```text
Navbar
Hero
Product grid
Images
Forms
Contact
Footer
Admin sidebar
Tables
```

Admin table trên mobile phải có strategy:

```text
horizontal scroll
hoặc
responsive card/list
```

---

# 65. PERFORMANCE

Ưu tiên:

```text
next/image
responsive images
lazy loading
pagination
server rendering phù hợp
small client bundle
avoid unnecessary JS
avoid duplicate API calls
```

Không fetch toàn bộ products/news nếu chỉ cần 3–6 items.

Home:

```text
featured products → limit
latest news → limit
```

---

# 66. CACHING

Không cache mọi thứ ngay từ đầu.

MVP:

```text
cache public content nếu framework strategy phù hợp
invalidate khi admin publish/update
```

Khi scale:

```text
Redis
CDN caching
revalidation strategy
```

chỉ thêm khi có nhu cầu thực tế.

---

# 67. HEALTH CHECK

Backend:

```http
GET /health
```

Response:

```json
{
  "status": "ok"
}
```

Có thể mở rộng:

```text
database connectivity
```

nhưng không expose sensitive information.

Health check dùng cho:

```text
deployment
monitoring
uptime
```

---

# 68. SWAGGER / API DOCUMENTATION

Development:

```text
enabled
```

Production:

```text
disabled
```

hoặc:

```text
protected
```

Không public unrestricted admin API documentation nếu không cần.

---

# 69. TESTING STRATEGY

## Unit

Test:

```text
AuthService
ProductsService
NewsService
LeadService
MediaService
```

## Integration

Test:

```text
Database
Auth
Products
News
Leads
Media
```

## E2E

Customer:

```text
Home
→ Products
→ Product Detail
→ Favorite
→ Contact
→ Submit Lead
```

Admin:

```text
Login
→ Product CRUD
→ Feature Product
→ News CRUD
→ Leads
→ Media
```

---

# 70. MANUAL TEST — PUBLIC

```text
[ ] / redirects to /vi
[ ] /vi loads
[ ] /en loads
[ ] logo works
[ ] navbar works
[ ] mobile menu works
[ ] language switch works
[ ] About anchor works
[ ] Products anchor works
[ ] News anchor works
[ ] Contact anchor works
[ ] hero CTA works
[ ] featured products show
[ ] product card works
[ ] favorite works
[ ] product detail works
[ ] news listing works
[ ] news detail works
[ ] pagination works
[ ] contact validation works
[ ] contact submit works
[ ] success state works
[ ] error state works
```

---

# 71. MANUAL TEST — BACKEND

```text
[ ] GET /health
[ ] GET /products
[ ] GET /products/:slug
[ ] POST product view
[ ] POST product click
[ ] POST product like
[ ] GET /news
[ ] GET /news/:slug
[ ] POST /leads
[ ] POST /auth/login
[ ] POST /auth/logout
[ ] GET admin products
[ ] POST admin products
[ ] PATCH admin products
[ ] DELETE admin products
[ ] GET admin news
[ ] POST admin news
[ ] PATCH admin news
[ ] DELETE admin news
[ ] GET admin leads
[ ] PATCH lead status
[ ] upload media
[ ] delete media
```

---

# 72. SECURITY TEST

```text
[ ] invalid DTO rejected
[ ] unknown DTO fields rejected
[ ] unauthenticated admin rejected
[ ] EDITOR cannot delete
[ ] ADMIN permissions correct
[ ] SUPER_ADMIN permissions correct
[ ] rate limit works
[ ] CORS allowlist works
[ ] Helmet enabled
[ ] JWT is HttpOnly
[ ] production cookie Secure
[ ] passwords hashed
[ ] secrets absent from frontend
[ ] upload MIME validation
[ ] upload size validation
[ ] unsafe filenames not trusted
[ ] drafts not public
[ ] admin not indexed
```

---

# 73. DEVELOPMENT COMMANDS

## Frontend

```powershell
cd frontend
npm install
npm run dev
```

Production build test:

```powershell
npm run build
npm run start
```

## Backend

```powershell
cd backend
npm install
npm run start:dev
```

Production build:

```powershell
npm run build
npm run start:prod
```

## Lint

```powershell
npm run lint
```

## Test

```powershell
npm run test
```

Nếu project script khác do CLI version tạo ra:

> Giữ script thực tế trong `package.json` làm source of truth; không sửa package.json chỉ để khớp guide.

---

# 74. DAILY DEVELOPMENT WORKFLOW

Mỗi ngày:

```powershell
git switch feature/your-feature
git pull
```

Code.

Sau đó:

```powershell
npm run lint
npm run test
```

Nếu frontend:

```powershell
cd frontend
```

Nếu backend:

```powershell
cd backend
```

Kiểm tra:

```powershell
git status
git diff
```

Commit:

```powershell
git add .
git commit -m "feat: add product listing"
```

Push:

```powershell
git push -u origin feature/your-feature
```

Mở Pull Request.

---

# 75. CONVENTIONAL COMMITS

```text
feat:
fix:
refactor:
docs:
test:
chore:
security:
perf:
```

Ví dụ:

```text
feat: add product detail page
fix: rollback favorite state on request failure
refactor: separate product repository
test: add lead service tests
security: restrict admin media upload
docs: update environment setup
```

---

# 76. WINDOWS / POWERSHELL RULE

Không đưa Linux-only commands vào workflow chính:

```text
mkdir -p
touch
rm -rf
```

PowerShell:

```powershell
New-Item -ItemType Directory -Path folder
New-Item -ItemType File -Path file
Remove-Item -Recurse -Force folder
Copy-Item source destination
```

Nếu command có khác biệt OS:

```text
ghi rõ Windows PowerShell
hoặc
ghi rõ alternative
```

---

# 77. ENVIRONMENT MANAGEMENT

## Development

Frontend:

```text
frontend/.env.local
```

Backend:

```text
backend/.env
```

## Example files

Commit:

```text
frontend/.env.example
backend/.env.example
```

Không commit:

```text
frontend/.env.local
backend/.env
```

## Production

Không upload `.env` lên GitHub.

Set variables trực tiếp trên:

```text
Vercel
Railway
VPS
```

tùy provider.

---

# 78. ENV VARIABLE CLASSIFICATION

## Frontend public

```env
NEXT_PUBLIC_API_URL=
NEXT_PUBLIC_GTM_ID=
```

## Backend secret

```env
DATABASE_URL=
JWT_SECRET=
R2_ACCESS_KEY_ID=
R2_SECRET_ACCESS_KEY=
RESEND_API_KEY=
ADMIN_PASSWORD=
```

Rule:

> Nếu secret được đưa vào `NEXT_PUBLIC_*`, secret đã bị expose.

---

# 79. R2 SETUP CHECKLIST

Trước khi code upload:

```text
[ ] Cloudflare account
[ ] R2 enabled
[ ] Bucket created
[ ] Access credentials created
[ ] Public/custom domain strategy decided
[ ] CORS configured if browser upload flow requires it
[ ] Bucket permissions reviewed
```

Env:

```env
R2_ACCOUNT_ID=
R2_ACCESS_KEY_ID=
R2_SECRET_ACCESS_KEY=
R2_BUCKET_NAME=
R2_PUBLIC_BASE_URL=
```

Không commit credentials.

---

# 80. RESEND SETUP CHECKLIST

```text
[ ] Resend account
[ ] API key
[ ] Sending domain configured if production uses custom domain
[ ] From address decided
[ ] Notification recipient decided
```

Env:

```env
RESEND_API_KEY=
RESEND_FROM_EMAIL=
LEAD_NOTIFICATION_EMAIL=
```

Development có thể dùng provider test configuration nếu phù hợp.

Không gửi email bằng secret từ frontend.

---

# 81. GTM SETUP CHECKLIST

```text
[ ] Google Tag Manager account
[ ] Container created
[ ] Container ID
[ ] Consent/privacy strategy decided
[ ] Events defined
[ ] Production domain tested
```

Env frontend:

```env
NEXT_PUBLIC_GTM_ID=
```

Không nhúng arbitrary tracking scripts trực tiếp vào component nếu GTM đã là tracking layer chính.

---

# 82. API CONTRACT SUMMARY

## Auth

```http
POST /auth/login
POST /auth/logout
GET  /auth/me
```

## Products

```http
GET    /products
GET    /products/:slug
POST   /products/:id/view
POST   /products/:id/click
POST   /products/:id/like
```

## Admin Products

```http
GET    /admin/products
POST   /admin/products
PATCH  /admin/products/:id
DELETE /admin/products/:id
```

## News

```http
GET    /news
GET    /news/:slug
```

## Admin News

```http
GET    /admin/news
POST   /admin/news
PATCH  /admin/news/:id
DELETE /admin/news/:id
```

## Leads

```http
POST   /leads
```

## Admin Leads

```http
GET    /admin/leads
PATCH  /admin/leads/:id/status
```

## Media

```http
POST   /admin/media
GET    /admin/media
DELETE /admin/media/:id
```

## Health

```http
GET /health
```

---

# 83. API RULES

Mọi endpoint:

```text
Validate
Authenticate nếu cần
Authorize nếu cần
Execute service
Return standard response
```

Public endpoints:

```text
GET /products
GET /products/:slug
GET /news
GET /news/:slug
POST /leads
```

Admin endpoints:

```text
/admin/*
```

Backend guard phải xác nhận quyền.

---

# 84. PUBLIC DATA RULE

Public API không trả:

```text
passwordHash
internal secrets
private admin metadata
draft content
internal storage credentials
```

Chỉ return fields cần cho public website.

---

# 85. ADMIN DATA RULE

Admin có thể xem:

```text
draft
published
archived
lead status
media metadata
```

nhưng vẫn phải qua RBAC.

---

# 86. PRODUCT CONTENT RULE

Product content có:

```text
VI
EN
```

Nếu một locale thiếu translation:

MVP nên chọn một policy rõ ràng:

```text
Không public product ở locale đó
```

hoặc:

```text
Fallback locale
```

Khuyến nghị cho corporate site:

```text
Không publish locale nếu content bắt buộc chưa hoàn chỉnh.
```

Tránh trang `/en` nhưng toàn bộ nội dung lại là tiếng Việt.

---

# 87. NEWS CONTENT RULE

News chỉ public khi:

```text
status = PUBLISHED
```

và nếu cần:

```text
publishedAt <= now
```

Draft không xuất hiện:

```text
listing
detail
sitemap
```

---

# 88. SLUG RULE

Slug thuộc translation:

```text
ProductTranslation.slug
NewsTranslation.slug
```

Constraint:

```text
UNIQUE(locale, slug)
```

Ví dụ:

```text
VI:
may-bom-cong-nghiep

EN:
industrial-pump
```

Slug phải:

```text
lowercase
URL-safe
stable
human-readable
```

Không tự đổi slug tùy ý sau khi URL đã public.

Nếu đổi slug trong tương lai:

```text
301 redirect
```

có thể được bổ sung.

---

# 89. SEO CONTENT RULE

Mỗi public content nên có:

```text
name/title
short description/excerpt
content
seoTitle
seoDescription
cover
```

Không để:

```text
seoTitle = "Untitled"
seoDescription = ""
```

ở production.

---

# 90. DATABASE INDEXING

Tối thiểu cân nhắc index cho:

```text
ProductTranslation(locale, slug)
NewsTranslation(locale, slug)
Product(status, featured)
Product(sortOrder)
News(status, publishedAt)
Lead(status, createdAt)
```

Không index mọi column.

Index dựa trên query thực tế.

---

# 91. PAGINATION

Public list:

```text
page
limit
```

Backend validate:

```text
page >= 1
limit > 0
limit <= MAX_LIMIT
```

Ví dụ:

```text
limit max = 100
```

Không cho:

```text
limit=999999
```

---

# 92. SEARCH

MVP chưa bắt buộc search.

Khi cần:

```text
PostgreSQL full-text search
```

có thể là bước đầu.

Khi scale lớn:

```text
Meilisearch
Typesense
Elastic
```

Không xây search engine riêng từ MVP.

---

# 93. FAVORITE LIMITATION

Favorite hiện tại là:

```text
engagement signal
```

Không phải:

```text
account-level permanent favorite system
```

Nếu tương lai cần user accounts cho customer:

```text
Customer
CustomerFavorite
```

có thể thêm.

Không thiết kế customer authentication chỉ vì favorite ở MVP.

---

# 94. DARK MODE

Có thể giữ:

```text
next-themes
```

nhưng priority:

```text
1. Brand identity
2. Responsive
3. Accessibility
4. Performance
5. Light mode
6. Dark mode
```

Nếu Mila Global brand chỉ cần light mode:

```text
không bắt buộc triển khai dark UI
```

---

# 95. OBSERVABILITY

MVP:

```text
server logs
deployment logs
health endpoint
email error logs
R2 upload error logs
```

Sau này:

```text
Sentry
structured logging
alerting
uptime monitoring
```

Không cần đưa observability enterprise vào MVP.

---

# 96. BACKUP

Production:

```text
PostgreSQL backups
R2 retention/versioning nếu phù hợp
```

Phải biết:

```text
backup ở đâu
tần suất
retention
cách restore
```

Backup không có nghĩa là backup đã được restore-test.

Định kỳ nên kiểm tra:

```text
backup
→ restore test
→ verify data
```

---

# 97. DEPLOYMENT ARCHITECTURE

```text
                       INTERNET
                           │
                           ↓
                       DOMAIN / DNS
                           │
             ┌─────────────┴─────────────┐
             ↓                           ↓
         Vercel                       Backend
        Next.js                    Railway / VPS
             │                           │
             │                           ├── PostgreSQL
             │                           ├── R2
             │                           └── Resend
             │
             └────────── HTTPS API ──────┘
```

Analytics:

```text
Browser
  ↓
GTM
```

---

# 98. STAGING

Nếu project cần staging thật:

```text
staging frontend
staging backend
staging database
staging R2
staging email
```

Tách production.

Không dùng:

```text
production DB
```

để test migration.

Vercel Preview có thể hỗ trợ preview frontend, nhưng:

> Preview deployment không tự động đồng nghĩa với một môi trường staging backend/database hoàn chỉnh.

---

# 99. PRODUCTION ENVIRONMENT

Frontend:

```env
NEXT_PUBLIC_API_URL=https://api.example.com
NEXT_PUBLIC_GTM_ID=GTM-XXXX
```

Backend:

```env
NODE_ENV=production
PORT=3001
DATABASE_URL=...
JWT_SECRET=...
JWT_EXPIRES_IN=...
FRONTEND_URLS=https://www.example.com
R2_ACCOUNT_ID=...
R2_ACCESS_KEY_ID=...
R2_SECRET_ACCESS_KEY=...
R2_BUCKET_NAME=...
R2_PUBLIC_BASE_URL=...
RESEND_API_KEY=...
RESEND_FROM_EMAIL=...
LEAD_NOTIFICATION_EMAIL=...
```

Thay `example.com` bằng domain thật.

---

# 100. PRODUCTION COOKIE

Production:

```text
HttpOnly = true
Secure = true
SameSite = Lax
```

Nếu frontend/backend nằm khác site và cần cross-site cookie:

> Phải thiết kế lại cookie/CORS/CSRF strategy; không chỉ đổi `SameSite=None` một cách máy móc.

---

# 101. DOMAIN

Khuyến nghị:

```text
www.example.com
api.example.com
```

hoặc architecture tương đương.

DNS:

```text
www
api
```

HTTPS bắt buộc.

Không hardcode production URL trong component.

---

# 102. PRODUCTION MIGRATION

Trước deploy:

```text
[ ] backup
[ ] verify DATABASE_URL
[ ] run migrations
[ ] verify schema
[ ] seed required admin
[ ] start backend
[ ] GET /health
[ ] test auth
[ ] test public API
```

Không dùng:

```text
synchronize=true
```

trên production.

---

# 103. GO-LIVE ORDER

```text
1. Create production database
2. Configure backup
3. Create R2 production bucket
4. Configure R2 credentials
5. Configure Resend
6. Deploy backend
7. Set backend env
8. Run migrations
9. Seed SUPER_ADMIN
10. Verify /health
11. Verify API
12. Deploy frontend
13. Set frontend env
14. Configure domain
15. Configure CORS
16. Verify cookies
17. Verify SEO
18. Verify GTM
19. Submit test lead
20. Verify email
21. Verify lead in admin
22. Test mobile
23. Test production smoke flow
```

---

# 104. PRODUCTION SMOKE TEST

Customer:

```text
Open domain
  ↓
Home
  ↓
Products
  ↓
Product Detail
  ↓
Favorite
  ↓
Request Quote
  ↓
Lead saved
  ↓
Email received
```

Admin:

```text
/admin/login
  ↓
Dashboard
  ↓
Products
  ↓
Create/Edit
  ↓
Upload image
  ↓
Publish
  ↓
Public website reflects change
  ↓
News
  ↓
Leads
  ↓
Change lead status
```

---

# 105. PERFORMANCE CHECK

```text
[ ] Home loads quickly
[ ] Hero image optimized
[ ] Product images optimized
[ ] No huge unoptimized assets
[ ] Mobile tested
[ ] Client JS limited
[ ] API calls not duplicated
[ ] Pagination works
[ ] R2/CDN works
```

Core Web Vitals targets có thể dùng làm benchmark:

```text
LCP
CLS
INP
```

Không coi một con số cố định là guarantee cho mọi thiết bị/network.

---

# 106. SEO CHECK

```text
[ ] title
[ ] description
[ ] canonical
[ ] hreflang
[ ] sitemap
[ ] robots
[ ] Open Graph
[ ] structured data
[ ] noindex admin
[ ] drafts not indexed
[ ] correct locale URLs
[ ] no duplicate slug
```

---

# 107. SECURITY CHECK

```text
[ ] HTTPS
[ ] JWT HttpOnly
[ ] Secure cookie
[ ] SameSite configured
[ ] CORS allowlist
[ ] Helmet
[ ] Throttler
[ ] DTO validation
[ ] bcrypt
[ ] secrets outside Git
[ ] upload validation
[ ] file size limit
[ ] RBAC
[ ] Swagger protected/disabled
[ ] production migration
[ ] logs do not expose secrets
```

---

# 108. CONTENT CHECK

```text
[ ] Company information is real
[ ] Product information is real
[ ] Images are owned/licensed
[ ] Certificates are real
[ ] Partners are real
[ ] Contact information is correct
[ ] VI content reviewed
[ ] EN content reviewed
[ ] SEO content reviewed
[ ] Placeholder text removed
```

---

# 109. DEFINITION OF DONE — PRODUCT

```text
[ ] Entity
[ ] Migration
[ ] VI translation
[ ] EN translation
[ ] locale slug
[ ] unique locale slug
[ ] DTO
[ ] Service
[ ] Repository
[ ] Controller
[ ] Public list
[ ] Public detail
[ ] Pagination
[ ] View
[ ] Click
[ ] Like
[ ] Admin CRUD
[ ] Media
[ ] Featured
[ ] Sort order
[ ] SEO
[ ] Validation
[ ] RBAC
[ ] ProductCard
[ ] FavoriteButton
[ ] ProductDetail
[ ] Request Quote
[ ] Unit tests
[ ] Integration tests
[ ] Manual tests
```

---

# 110. DEFINITION OF DONE — NEWS

```text
[ ] Entity
[ ] Migration
[ ] VI
[ ] EN
[ ] Locale slug
[ ] Unique locale slug
[ ] List
[ ] Detail
[ ] Pagination
[ ] Admin CRUD
[ ] Cover
[ ] Featured
[ ] Publish status
[ ] PublishedAt
[ ] SEO
[ ] Frontend
[ ] Tests
```

---

# 111. DEFINITION OF DONE — LEAD

```text
[ ] Form
[ ] DTO
[ ] Validation
[ ] Rate limit
[ ] Product reference validation
[ ] DB save
[ ] Email
[ ] Email failure does not rollback
[ ] Admin list
[ ] Status update
[ ] Source tracking
[ ] Tests
```

---

# 112. DEFINITION OF DONE — MEDIA

```text
[ ] Auth
[ ] RBAC
[ ] MIME validation
[ ] Size validation
[ ] Safe object key
[ ] R2 upload
[ ] Media DB record
[ ] Metadata
[ ] Alt
[ ] Admin preview
[ ] Delete
[ ] Tests
```

---

# 113. DEFINITION OF DONE — AUTH

```text
[ ] Login DTO
[ ] bcrypt compare
[ ] JWT
[ ] HttpOnly cookie
[ ] Secure production cookie
[ ] SameSite
[ ] Logout
[ ] JWT strategy
[ ] Auth guard
[ ] Roles guard
[ ] /auth/me
[ ] Rate limit
[ ] Tests
```

---

# 114. DEFINITION OF DONE — DEPLOYMENT

```text
[ ] Production DB
[ ] Backup
[ ] Migration
[ ] Backend env
[ ] Frontend env
[ ] R2
[ ] Resend
[ ] Frontend deployment
[ ] Backend deployment
[ ] Domain
[ ] HTTPS
[ ] CORS
[ ] Cookie
[ ] Health
[ ] SEO
[ ] GTM
[ ] Smoke test
[ ] Lead email test
[ ] Admin login test
```

---

# 115. IMPLEMENTATION ORDER

Đây là thứ tự thực tế nên làm:

```text
PHASE -1
Business / Content / Design Contract

PHASE 0
Machine setup

PHASE 1
Git repository

PHASE 2
Next.js foundation

PHASE 3
NestJS foundation

PHASE 4
Environment/config

PHASE 5
PostgreSQL / TypeORM

PHASE 6
Entities / migrations

PHASE 7
Validation / error contract / security core

PHASE 8
Auth / RBAC

PHASE 9
Products backend

PHASE 10
Media / R2

PHASE 11
News backend

PHASE 12
Leads / Resend

PHASE 13
Frontend layout / i18n

PHASE 14
Home

PHASE 15
Products / Favorite / Product Detail

PHASE 16
News / News Detail

PHASE 17
Contact

PHASE 18
Admin

PHASE 19
SEO

PHASE 20
GTM / Analytics

PHASE 21
Testing / Security / Performance

PHASE 22
Git release

PHASE 23
Staging

PHASE 24
Production

PHASE 25
Post-launch monitoring / backup / maintenance
```

---

# 116. PHASE -1 ACCEPTANCE

Không bắt đầu code nếu chưa có ít nhất:

```text
[ ] Logo
[ ] Brand direction
[ ] Product list
[ ] Product images
[ ] Company intro
[ ] Contact information
[ ] Basic VI content
[ ] Basic EN content
[ ] Home section structure
[ ] Navigation
[ ] CTA
```

Nếu thiếu:

```text
mock/placeholder
```

được phép.

Nhưng phải đánh dấu rõ.

---

# 117. PHASE 0 ACCEPTANCE

```text
[ ] Git works
[ ] Node works
[ ] npm works
[ ] PostgreSQL works
[ ] VS Code works
[ ] PowerShell works
```

Commands:

```powershell
git --version
node -v
npm -v
psql --version
```

---

# 118. PHASE 2 ACCEPTANCE — FRONTEND

```text
[ ] Next.js runs
[ ] TypeScript works
[ ] Tailwind works
[ ] /vi works
[ ] /en works
[ ] env works
[ ] build works
```

Commands:

```powershell
npm run dev
npm run lint
npm run build
```

---

# 119. PHASE 3 ACCEPTANCE — BACKEND

```text
[ ] NestJS runs
[ ] Port 3001 works
[ ] Config loads
[ ] /health works
[ ] Error handling works
```

Test:

```text
http://localhost:3001/health
```

---

# 120. PHASE 5 ACCEPTANCE — DATABASE

```text
[ ] PostgreSQL installed
[ ] mila_global created
[ ] DATABASE_URL works
[ ] TypeORM connects
[ ] synchronize=false
[ ] first migration runs
```

---

# 121. PHASE 8 ACCEPTANCE — AUTH

```text
[ ] Login works
[ ] Invalid login rejected
[ ] JWT cookie set
[ ] Cookie HttpOnly
[ ] Logout clears cookie
[ ] /auth/me works
[ ] Unauthorized admin rejected
[ ] Roles work
```

---

# 122. PHASE 9 ACCEPTANCE — PRODUCTS

```text
[ ] Product migration
[ ] Translation migration
[ ] Admin create
[ ] Admin edit
[ ] Admin delete
[ ] Featured
[ ] Sort order
[ ] Public list
[ ] Public detail
[ ] Locale slug
[ ] View
[ ] Click
[ ] Like
[ ] Pagination
```

---

# 123. PHASE 11 ACCEPTANCE — NEWS

```text
[ ] News entity
[ ] News translation
[ ] Admin create
[ ] Admin edit
[ ] Publish
[ ] Archive
[ ] Public list
[ ] Public detail
[ ] Pagination
[ ] SEO
```

---

# 124. PHASE 12 ACCEPTANCE — LEADS

```text
[ ] Contact form
[ ] DTO
[ ] Validation
[ ] Rate limit
[ ] Save lead
[ ] Email
[ ] Email failure does not lose lead
[ ] Admin list
[ ] Status
```

---

# 125. PHASE 18 ACCEPTANCE — ADMIN

```text
[ ] Login
[ ] Dashboard
[ ] Products
[ ] News
[ ] Leads
[ ] Media
[ ] Users
[ ] RBAC
```

---

# 126. FUTURE EXTENSION RULE

Khi thêm module:

```text
solutions/
services/
projects/
industries/
```

Không sửa toàn bộ architecture.

Mỗi module:

```text
Backend
├── module
├── controller
├── service
├── repository
├── entity
├── DTO
└── tests

Frontend
├── pages/routes
├── components
├── API client
└── types
```

Database:

```text
entity
+
translation
+
migration
```

Admin:

```text
list
create
edit
publish/archive
```

SEO:

```text
metadata
sitemap
structured data nếu phù hợp
```

---

# 127. FUTURE MODULE ROADMAP

## Phase Future 1

```text
Solutions
Services
Projects
```

## Phase Future 2

```text
Industries
Documents
Case Studies
Advanced Search
```

## Phase Future 3

```text
CRM integration
Quotation
Email automation
```

## Phase Future 4

```text
Customer Portal
Orders
E-commerce
```

Không commit vào MVP roadmap nếu business chưa yêu cầu.

---

# 128. ARCHITECTURE DECISION RULES

Trước khi thêm một feature:

## Câu hỏi 1

Feature có phục vụ:

```text
customer
admin
business
security
SEO
performance
```

không?

Nếu không:

```text
Không ưu tiên.
```

## Câu hỏi 2

Có cần database không?

Nếu không:

```text
Không thêm entity chỉ vì "sau này có thể cần".
```

## Câu hỏi 3

Có thể nằm trong module hiện tại không?

Nếu có:

```text
Mở rộng module.
```

Nếu hoàn toàn khác responsibility:

```text
Tạo module mới.
```

## Câu hỏi 4

Có phá API/schema cũ không?

Nếu có:

```text
migration
versioning
compatibility strategy
```

phải được đánh giá trước.

---

# 129. MAINTENANCE RULES

Khi sửa bug:

```text
Reproduce
  ↓
Write test
  ↓
Fix
  ↓
Run tests
  ↓
Review
  ↓
Deploy
```

Khi đổi database:

```text
Entity
  ↓
Migration
  ↓
Test local
  ↓
Review
  ↓
Staging
  ↓
Production
```

Khi đổi API:

```text
Update backend contract
  ↓
Update frontend API client
  ↓
Tests
  ↓
Deploy
```

---

# 130. CODE QUALITY RULES

Không:

```text
any
```

một cách tùy tiện.

Không:

```text
console.log(secret)
```

Không:

```text
database query trong controller
```

Không:

```text
business logic trong React page
```

Không:

```text
hardcode production URL
```

Không:

```text
secret trong frontend
```

Không:

```text
fake company claims
```

Không:

```text
production schema sửa tay
```

---

# 131. DOCUMENTATION RULES

Mỗi major architecture decision nên có thể ghi trong:

```text
docs/
```

Ví dụ:

```text
docs/
├── architecture.md
├── database.md
├── api.md
├── deployment.md
├── security.md
└── content-model.md
```

Master guide này là:

```text
Single Source of Truth
```

Nhưng README phải có quick start.

---

# 132. README QUICK START

README nên chứa:

```text
# Mila Global

## Requirements
Node.js LTS
PostgreSQL
Git

## Setup

git clone ...
cd mila-global

cd frontend
npm install

cd ../backend
npm install

## Environment
copy .env.example .env

## Database
create mila_global
run migrations

## Run
backend → npm run start:dev
frontend → npm run dev
```

Không copy secret vào README.

---

# 133. FINAL PROJECT TREE

Sau MVP:

```text
mila-global/
│
├── frontend/
│   ├── app/
│   │   ├── [locale]/
│   │   │   ├── page.tsx
│   │   │   ├── products/
│   │   │   └── news/
│   │   ├── admin/
│   │   ├── sitemap.ts
│   │   ├── robots.ts
│   │   └── globals.css
│   │
│   ├── components/
│   ├── hooks/
│   ├── lib/
│   ├── types/
│   ├── config/
│   ├── messages/
│   ├── public/
│   ├── .env.local
│   └── .env.example
│
├── backend/
│   ├── src/
│   │   ├── auth/
│   │   ├── users/
│   │   ├── products/
│   │   ├── news/
│   │   ├── leads/
│   │   ├── media/
│   │   ├── seo/
│   │   ├── health/
│   │   ├── common/
│   │   ├── config/
│   │   ├── database/
│   │   ├── app.module.ts
│   │   └── main.ts
│   │
│   ├── migrations/
│   ├── scripts/
│   ├── test/
│   ├── .env
│   └── .env.example
│
├── docs/
│   ├── architecture.md
│   ├── database.md
│   ├── api.md
│   ├── deployment.md
│   ├── security.md
│   └── content-model.md
│
├── .gitignore
├── README.md
└── LICENSE
```

---

# 134. FINAL DATA MODEL

```text
User
 │
 └── Media.uploadedBy

Product
 ├── ProductTranslation
 └── Media.cover

News
 ├── NewsTranslation
 └── Media.cover

Lead
 └── Product (optional)
```

Future:

```text
Product
 ├── Category
 ├── Gallery
 ├── Specifications
 ├── Documents
 ├── Solutions
 └── Projects
```

---

# 135. FINAL CUSTOMER JOURNEY

```text
                    HOME
                      │
          ┌───────────┼───────────┐
          ↓           ↓           ↓
        About      Products      News
                      │
                      ↓
                Product Detail
                      │
          ┌───────────┼───────────┐
          ↓           ↓           ↓
       Favorite    Request      Contact
                    Quote
                      │
                      ↓
                     Lead
                      │
                      ↓
                    Admin
                      │
                      ↓
              Contact / Follow-up
```

---

# 136. FINAL ADMIN JOURNEY

```text
Admin Login
    ↓
Dashboard
    ↓
Products
    ├── Create
    ├── Edit
    ├── Feature
    ├── Upload media
    └── Publish
    ↓
News
    ├── Create
    ├── Edit
    ├── Publish
    └── Archive
    ↓
Leads
    ├── View
    ├── Filter
    └── Change status
    ↓
Media
    ├── Upload
    ├── Search
    └── Delete
    ↓
Users
    └── Manage roles
```

---

# 137. FINAL ARCHITECTURE PRINCIPLES

1. **Business goal trước technical complexity.**
2. **MVP nhỏ nhưng architecture sạch.**
3. **Marketing website trước, platform lớn sau.**
4. **Không code future feature chỉ vì có thể cần.**
5. **Frontend functional/component-based.**
6. **Backend modular/OOP.**
7. **Controller không chứa business logic lớn.**
8. **Service chịu business logic.**
9. **Repository chịu data access.**
10. **DTO validate mọi input từ client.**
11. **Database production luôn dùng migration.**
12. **JWT chỉ trong HttpOnly cookie.**
13. **Frontend validation không thay backend validation.**
14. **Media file nằm ở R2; database lưu reference/metadata.**
15. **Lead phải được lưu trước khi gửi email.**
16. **Like là engagement feature, không phải ranking tuyệt đối.**
17. **Featured là business control.**
18. **Pagination từ đầu.**
19. **VI/EN từ đầu.**
20. **SEO từ đầu.**
21. **Security từ đầu.**
22. **Analytics tập trung vào business events.**
23. **Không expose secrets.**
24. **Không sửa production DB thủ công.**
25. **Future modules phải có thể thêm độc lập.**
26. **Mọi schema change phải có migration.**
27. **Mọi major feature phải có test/acceptance criteria.**
28. **Mọi production deployment phải có smoke test.**
29. **Content thật phải được xác minh trước production.**
30. **Nếu requirement mới xuất hiện, cập nhật guide/architecture decision trước khi code nếu nó ảnh hưởng schema/API/structure.**

---

# 138. START HERE — CHECKLIST CHO LẦN ĐẦU

Nếu bắt đầu project từ máy trắng, làm đúng thứ tự này:

```text
[ ] 1. Cài Git
[ ] 2. Cài Node.js LTS
[ ] 3. Cài PostgreSQL
[ ] 4. Cài VS Code
[ ] 5. Tạo mila-global/
[ ] 6. git init
[ ] 7. Tạo GitHub repository
[ ] 8. Tạo frontend/
[ ] 9. Tạo backend/
[ ] 10. Tạo docs/
[ ] 11. Create Next.js app
[ ] 12. Create NestJS app
[ ] 13. Install dependencies
[ ] 14. Tạo .env.example
[ ] 15. Tạo local env
[ ] 16. Tạo database mila_global
[ ] 17. Kết nối TypeORM
[ ] 18. Tạo migration system
[ ] 19. Tạo User
[ ] 20. Tạo Media
[ ] 21. Tạo Product
[ ] 22. Tạo ProductTranslation
[ ] 23. Tạo News
[ ] 24. Tạo NewsTranslation
[ ] 25. Tạo Lead
[ ] 26. Tạo Auth
[ ] 27. Tạo RBAC
[ ] 28. Tạo Admin seed
[ ] 29. Tạo Product API
[ ] 30. Tạo R2 upload
[ ] 31. Tạo News API
[ ] 32. Tạo Lead API
[ ] 33. Tạo frontend i18n
[ ] 34. Tạo Navbar/Footer
[ ] 35. Tạo Home
[ ] 36. Tạo Products
[ ] 37. Tạo Favorite
[ ] 38. Tạo Product Detail
[ ] 39. Tạo News
[ ] 40. Tạo Contact
[ ] 41. Tạo Admin
[ ] 42. Tạo SEO
[ ] 43. Tạo GTM
[ ] 44. Test
[ ] 45. Security review
[ ] 46. Staging
[ ] 47. Production
[ ] 48. Backup verification
[ ] 49. Production smoke test
```

---

# 139. PROJECT COMPLETION CRITERIA

Project chỉ được xem là **MVP hoàn thành** khi:

```text
Customer
    ↓
Home
    ↓
Products
    ↓
Product Detail
    ↓
Favorite
    ↓
Contact / Request Quote
    ↓
Lead saved
    ↓
Admin receives lead
```

và:

```text
Admin
    ↓
Login
    ↓
CRUD Products
    ↓
Upload Media
    ↓
CRUD News
    ↓
Manage Leads
```

đồng thời:

```text
VI/EN
SEO
Security
Analytics
Testing
Backup
Deployment
```

đều đã được kiểm tra.

---

# 140. MASTER RULE

> **Mila Global MVP là một corporate marketing website, nhưng codebase là một nền tảng modular có khả năng mở rộng.**

Không làm:

```text
MVP
→ code sơ sài
→ vài năm sau rewrite toàn bộ
```

Cũng không làm:

```text
MVP
→ xây ERP/CRM/e-commerce ngay
→ over-engineering
```

Mà làm:

```text
Clean Architecture
      +
Modular Backend
      +
Stable Database Contracts
      +
Clear API Contracts
      +
Reusable Frontend Components
      +
Security
      +
Testing
      +
Documentation
      ↓
Marketing Website hiện tại
      ↓
Mở rộng khi business thực sự cần
```

**Đây là nguyên tắc cốt lõi của toàn bộ project.**

---

# 141. SOURCE OF TRUTH

Thứ tự ưu tiên khi có mâu thuẫn:

```text
1. Business requirement đã được xác nhận
2. Production architecture decision
3. Database/API contract
4. This master guide
5. README
6. Implementation code
```

Nếu code khác guide nhưng requirement mới đã được xác nhận:

```text
Không sửa code mù.
→ cập nhật architecture/documentation
→ xác định migration/API impact
→ rồi mới implement.
```

---

# 142. VERSIONING

Khi architecture thay đổi lớn:

```text
V2
V3
...
```

Không cần version cho mọi typo.

Nên tăng version khi thay đổi:

```text
database architecture
API contract
authentication strategy
deployment architecture
major content model
```

Current:

```text
MILA GLOBAL PROJECT GUIDE V2
```

---

# END

**Mila Global — Corporate Marketing Website**

```text
Marketing first.
Clean architecture.
Modular backend.
Secure by default.
Easy to maintain.
Ready to extend.
```


---

# V3 COMPLETION LAYER — FROM A BLANK WINDOWS PC TO A PUBLIC MILA GLOBAL WEBSITE

> **Mục đích của phần này:** V2 đã mô tả architecture, module, API, testing và deployment. V3 bổ sung lớp execution/runbook để một developer có thể đi từ máy Windows chưa có gì → cài môi trường → code → GitHub → local database → staging → production → domain public → khách hàng sử dụng → admin tự cập nhật nội dung.
>
> **Quy tắc:** Nếu phần V3 này khác một chi tiết kỹ thuật của V2, V3 là quyết định canonical cho chi tiết đó. Không tự sửa code theo cảm tính; cập nhật contract trước rồi mới implement.

# V3.1 — CANONICAL ARCHITECTURE DECISIONS

## V3.1.1 Public website và Admin là hai khu vực khác nhau

Public:

```text
/
├── /vi
├── /en
├── /vi/products
├── /en/products
├── /vi/products/:slug
├── /en/products/:slug
├── /vi/news
├── /en/news
├── /vi/news/:slug
└── /en/news/:slug
```

Admin:

```text
/admin/login
/admin
/admin/products
/admin/news
/admin/leads
/admin/media
/admin/users
```

**Admin không bắt buộc locale prefix.**

Lý do:

- Admin không phải public SEO content.
- Admin interface có thể chỉ dùng một ngôn ngữ ở MVP.
- Tránh tạo hai bộ route admin `/vi/admin/*` và `/en/admin/*` không cần thiết.
- Public locale routing và admin routing không bị trộn lẫn.

Canonical frontend tree:

```text
frontend/app/
├── [locale]/
│   ├── layout.tsx
│   ├── page.tsx
│   ├── products/
│   │   ├── page.tsx
│   │   └── [slug]/page.tsx
│   └── news/
│       ├── page.tsx
│       └── [slug]/page.tsx
│
├── admin/
│   ├── login/page.tsx
│   ├── layout.tsx
│   ├── page.tsx
│   ├── products/
│   ├── news/
│   ├── leads/
│   ├── media/
│   └── users/
│
├── sitemap.ts
├── robots.ts
└── globals.css
```

## V3.1.2 API version

Canonical production API:

```text
https://api.example.com/api/v1
```

Public:

```text
GET  /api/v1/products?locale=vi&page=1&limit=12
GET  /api/v1/products/:slug?locale=vi
POST /api/v1/products/:id/view
POST /api/v1/products/:id/click
POST /api/v1/products/:id/like

GET  /api/v1/news?locale=vi&page=1&limit=12
GET  /api/v1/news/:slug?locale=vi

POST /api/v1/leads
```

Admin:

```text
POST   /api/v1/auth/login
POST   /api/v1/auth/logout
GET    /api/v1/auth/me

GET    /api/v1/admin/products
POST   /api/v1/admin/products
PATCH  /api/v1/admin/products/:id
DELETE /api/v1/admin/products/:id

GET    /api/v1/admin/news
POST   /api/v1/admin/news
PATCH  /api/v1/admin/news/:id
DELETE /api/v1/admin/news/:id

GET    /api/v1/admin/leads
PATCH  /api/v1/admin/leads/:id/status

POST   /api/v1/admin/media
GET    /api/v1/admin/media
DELETE /api/v1/admin/media/:id

GET    /api/v1/admin/users
POST   /api/v1/admin/users
PATCH  /api/v1/admin/users/:id
```

Backend controller prefix:

```ts
@Controller('api/v1/products')
```

hoặc dùng global prefix:

```ts
app.setGlobalPrefix('api/v1');
```

**Chỉ chọn một cách. Không tạo double prefix.**

## V3.1.3 Locale contract

Frontend URL quyết định locale:

```text
/vi/... → locale = vi
/en/... → locale = en
```

Frontend truyền locale cho backend:

```text
GET /api/v1/products?locale=vi
```

Backend validate:

```text
locale ∈ { vi, en }
```

Không dùng locale mơ hồ dựa hoàn toàn vào browser language cho content URL.

## V3.1.4 Product content contract

Product Detail bắt buộc hỗ trợ:

```text
name
shortDescription
description
specifications
applications
features
seoTitle
seoDescription
```

Để MVP không over-engineer, có thể lưu các cấu trúc này dưới dạng JSONB/structured data trong `ProductTranslation`.

Ví dụ:

```json
{
  "specifications": [
    {
      "label": "Capacity",
      "value": "100 m3/h"
    },
    {
      "label": "Power",
      "value": "15 kW"
    }
  ],
  "applications": [
    "Industrial water systems",
    "Agriculture"
  ],
  "features": [
    "High efficiency",
    "Easy maintenance"
  ]
}
```

Không tạo 5–10 bảng con chỉ cho MVP nếu business chưa cần query riêng từng specification.

## V3.1.5 News content contract

News content phải có format rõ ràng.

Khuyến nghị MVP:

```text
Tiptap JSON
```

hoặc một editor structured JSON tương đương.

Không lưu raw HTML từ browser rồi render trực tiếp mà không sanitization.

Flow:

```text
Admin Editor
    ↓
Structured content
    ↓
DTO validation
    ↓
DB
    ↓
Public renderer
```

Nếu chọn HTML thay vì structured JSON:

```text
HTML
 ↓
sanitize
 ↓
DB
 ↓
render
```

Không render HTML chưa được kiểm soát.

# V3.2 — MÁY WINDOWS: CÀI TOÀN BỘ MÔI TRƯỜNG

## V3.2.1 Máy cần có

```text
Windows 10/11
Internet
Administrator permission
Browser
PowerShell
```

## V3.2.2 Phần mềm bắt buộc

Cài:

```text
1. Git
2. Node.js LTS
3. npm
4. VS Code
5. PostgreSQL
6. pgAdmin (đi kèm PostgreSQL installer trên Windows)
7. Google Chrome hoặc Edge
```

Không cần cài NestJS global ngay từ đầu nếu project dùng `npx`.

## V3.2.3 Link tải chính thức

Git:

```text
https://git-scm.com/download/win
```

Node.js:

```text
https://nodejs.org/en/download
```

VS Code:

```text
https://code.visualstudio.com/download
```

PostgreSQL:

```text
https://www.postgresql.org/download/windows/
```

GitHub:

```text
https://github.com/
```

Docker Desktop là tùy chọn:

```text
https://www.docker.com/products/docker-desktop/
```

Không bắt buộc Docker cho MVP nếu dùng PostgreSQL cài trực tiếp trên Windows.

## V3.2.4 Sau khi cài Git

Mở PowerShell mới:

```powershell
git --version
```

Phải trả về version.

Cấu hình Git:

```powershell
git config --global user.name "YOUR NAME"
git config --global user.email "YOUR_EMAIL"
```

Kiểm tra:

```powershell
git config --global --list
```

## V3.2.5 Sau khi cài Node.js

Đóng PowerShell cũ.

Mở PowerShell mới:

```powershell
node -v
npm -v
```

Phải có cả hai.

**Không hard-code một Node version cũ trong guide.**

Dùng:

```text
Node.js LTS hiện hành
```

và kiểm tra version tương thích của Next.js/NestJS trong `package.json`.

## V3.2.6 PostgreSQL

Sau khi cài PostgreSQL:

```powershell
psql --version
```

Nếu `psql` chưa có trong PATH:

- kiểm tra PostgreSQL đã cài;
- mở lại PowerShell;
- hoặc thêm thư mục `PostgreSQL\...\bin` vào Windows PATH.

Mở pgAdmin và xác nhận PostgreSQL server đang chạy.

## V3.2.7 VS Code extensions

Khuyến nghị:

```text
ESLint
Prettier
GitLens (optional)
PostgreSQL
DotENV
Tailwind CSS IntelliSense
```

Không cài hàng chục extension không cần thiết.

# V3.3 — TẠO PROJECT TỪ ZERO

## V3.3.1 Tạo thư mục

PowerShell:

```powershell
cd $HOME\Documents
mkdir mila-global
cd mila-global
```

## V3.3.2 Git

```powershell
git init
git branch -M main
```

## V3.3.3 Tạo folders

```powershell
mkdir frontend
mkdir backend
mkdir docs
```

## V3.3.4 `.gitignore`

Root:

```gitignore
node_modules/
.next/
dist/
coverage/
.env
.env.*
!.env.example
*.log
.DS_Store
.vscode/
```

Không commit:

```text
.env
.env.local
database password
JWT secret
R2 secret
Resend API key
admin password
```

# V3.4 — GITHUB TỪ ZERO

## V3.4.1 Tạo GitHub repository

Trên GitHub:

```text
New repository
Repository name:
mila-global
```

Không cần tạo README trên GitHub nếu local đã có README.

## V3.4.2 Connect local

```powershell
git remote add origin https://github.com/YOUR_ACCOUNT/mila-global.git
git remote -v
```

## V3.4.3 First commit

```powershell
git add .
git commit -m "chore: initialize Mila Global project"
git push -u origin main
```

Checkpoint:

```text
GitHub repository mở được
Code đã push
Không có .env secret
```

# V3.5 — CREATE NEXT.JS FRONTEND

Từ root:

```powershell
cd frontend
npx create-next-app@latest .
```

Chọn:

```text
TypeScript       Yes
ESLint            Yes
Tailwind CSS      Yes
src/ directory    No
App Router        Yes
Turbopack         Yes nếu CLI hỏi
Import alias      Yes
```

Sau đó:

```powershell
npm install
npm run dev
```

Mở:

```text
http://localhost:3000
```

Checkpoint:

```text
Next.js chạy
```

# V3.6 — CREATE NESTJS BACKEND

Mở PowerShell thứ hai.

```powershell
cd $HOME\Documents\mila-global\backend
npx @nestjs/cli@latest new .
```

Nếu CLI hỏi package manager:

```text
npm
```

Chạy:

```powershell
npm run start:dev
```

Mở:

```text
http://localhost:3001
```

hoặc port thực tế được project cấu hình.

Checkpoint:

```text
NestJS chạy
```

## V3.6.1 Backend dependencies

Cài dependencies cần thiết:

```powershell
npm install @nestjs/config @nestjs/typeorm typeorm pg
npm install @nestjs/passport passport @nestjs/jwt passport-jwt
npm install class-validator class-transformer
npm install helmet cookie-parser
npm install @nestjs/throttler
npm install bcrypt
npm install @aws-sdk/client-s3
npm install resend
```

Dev typings nếu cần:

```powershell
npm install -D @types/bcrypt @types/cookie-parser @types/passport-jwt
```

Không cài package chỉ vì "có thể dùng sau này".

# V3.7 — DATABASE LOCAL

## V3.7.1 Tạo database

Dùng pgAdmin hoặc psql.

psql:

```powershell
psql -U postgres
```

Sau đó:

```sql
CREATE DATABASE mila_global;
```

Kiểm tra:

```sql
\l
```

Thoát:

```sql
\q
```

## V3.7.2 Local DATABASE_URL

Ví dụ:

```env
DATABASE_URL=postgresql://postgres:YOUR_PASSWORD@localhost:5432/mila_global
```

Không copy password thật vào Git.

# V3.8 — ENVIRONMENT FILES

## V3.8.1 Frontend

`frontend/.env.local`

```env
NEXT_PUBLIC_API_URL=http://localhost:3001/api/v1
NEXT_PUBLIC_GTM_ID=
NEXT_PUBLIC_SITE_URL=http://localhost:3000
```

## V3.8.2 Backend

`backend/.env`

```env
NODE_ENV=development
PORT=3001

DATABASE_URL=postgresql://postgres:YOUR_PASSWORD@localhost:5432/mila_global

JWT_SECRET=GENERATE_A_LONG_RANDOM_SECRET
JWT_EXPIRES_IN=1d

FRONTEND_URLS=http://localhost:3000

R2_ACCOUNT_ID=
R2_ACCESS_KEY_ID=
R2_SECRET_ACCESS_KEY=
R2_BUCKET_NAME=
R2_PUBLIC_BASE_URL=

RESEND_API_KEY=
RESEND_FROM_EMAIL=
LEAD_NOTIFICATION_EMAIL=

ADMIN_EMAIL=
ADMIN_PASSWORD=
```

## V3.8.3 Generate JWT secret

Không tự nghĩ secret ngắn.

PowerShell có thể dùng:

```powershell
node -e "console.log(require('crypto').randomBytes(48).toString('base64url'))"
```

Copy kết quả vào:

```env
JWT_SECRET=
```

## V3.8.4 Environment validation

Backend phải fail fast nếu thiếu biến bắt buộc.

Startup:

```text
DATABASE_URL missing
JWT_SECRET missing
```

→ app không được chạy như production bình thường.

Không để lỗi env xuất hiện giữa request đầu tiên.

# V3.9 — DATABASE / TYPEORM / MIGRATIONS

## V3.9.1 Rule

Local có thể dùng development convenience.

Staging/production:

```text
synchronize = false
```

Luôn:

```text
Entity
 ↓
Migration
 ↓
Database
```

## V3.9.2 DataSource

Tạo:

```text
backend/src/database/data-source.ts
```

hoặc root DataSource theo project convention.

DataSource phải đọc `DATABASE_URL` từ env.

## V3.9.3 Migration scripts

`package.json` phải có script thực tế, ví dụ:

```json
{
  "scripts": {
    "migration:generate": "typeorm-ts-node-commonjs -d src/database/data-source.ts migration:generate",
    "migration:run": "typeorm-ts-node-commonjs -d src/database/data-source.ts migration:run",
    "migration:revert": "typeorm-ts-node-commonjs -d src/database/data-source.ts migration:revert"
  }
}
```

**Script trên phải được điều chỉnh theo module format thực tế của project.**

Không copy mù.

Checkpoint:

```powershell
npm run migration:run
```

chạy thành công.

# V3.10 — CREATE DATABASE TABLES

MVP:

```text
User
Media
Product
ProductTranslation
News
NewsTranslation
Lead
```

Relationships:

```text
Product
 └── ProductTranslation[]

News
 └── NewsTranslation[]

Product
 └── Media.cover

News
 └── Media.cover

Lead
 └── Product?
```

Product counters:

```text
viewCount
clickCount
likeCount
```

Product business controls:

```text
featured
sortOrder
status
```

## V3.10.1 Required constraints

Product translation:

```text
UNIQUE(locale, slug)
```

News translation:

```text
UNIQUE(locale, slug)
```

Không cho duplicate public slug trong cùng locale.

# V3.11 — AUTH / ADMIN SEED

## V3.11.1 Roles

```text
EDITOR
ADMIN
SUPER_ADMIN
```

## V3.11.2 Password

Hash bằng bcrypt.

Không lưu plaintext.

## V3.11.3 Seed

```powershell
npm run seed:admin
```

Seed phải:

```text
check email
check existing user
hash password
create/update controlled admin
```

Không log:

```text
ADMIN_PASSWORD
JWT_SECRET
```

## V3.11.4 Login flow

```text
POST /api/v1/auth/login
       ↓
Validate DTO
       ↓
Find user
       ↓
bcrypt compare
       ↓
Create JWT
       ↓
HttpOnly cookie
```

Frontend:

```ts
fetch(url, {
  credentials: "include"
});
```

JWT không nằm trong:

```text
localStorage
sessionStorage
React state
URL
```

# V3.12 — COOKIE / CORS / CSRF

## Same-site recommended topology

Khuyến nghị:

```text
www.mila-global.com
api.mila-global.com
```

Hai subdomain này thuộc cùng site.

Backend:

```text
CORS origin = exact frontend origin
credentials = true
```

Cookie:

```text
HttpOnly=true
Secure=true
SameSite=Lax
```

Không dùng:

```text
origin: *
```

khi credentials bật.

## Mutating requests

Vì admin authentication dùng cookie, production phải có protection phù hợp:

```text
SameSite policy
+
Origin/Referer validation cho mutating admin requests
```

Nếu architecture thật sự trở thành cross-site:

```text
SameSite=None
Secure=true
+
CSRF token strategy
```

Không đổi `SameSite=None` mà không thiết kế CSRF.

# V3.13 — BUILD PRODUCT API

Public:

```text
GET /api/v1/products?locale=vi&page=1&limit=12
```

Home:

```text
featured=true
limit=3..6
```

Detail:

```text
GET /api/v1/products/:slug?locale=vi
```

Interaction:

```text
POST /api/v1/products/:id/view
POST /api/v1/products/:id/click
POST /api/v1/products/:id/like
```

Admin:

```text
GET    /api/v1/admin/products
POST   /api/v1/admin/products
PATCH  /api/v1/admin/products/:id
DELETE /api/v1/admin/products/:id
```

Backend phải enforce:

```text
DTO
Auth
RBAC
Business rules
```

Frontend không phải security boundary.

# V3.14 — PRODUCT HOME FLOW

Public Home:

```text
GET products
 ↓
locale=vi
 ↓
featured products
 ↓
sortOrder
 ↓
limit 3–6
 ↓
ProductCard
```

Card:

```text
Image
Name
Short description
Favorite
More Details
```

More Details:

```text
POST click
 ↓
navigate
 ↓
/vi/products/:slug
```

Detail:

```text
GET product detail
 ↓
render
 ↓
track view
```

Không block page render chỉ vì tracking request.

# V3.15 — FAVORITE ANTI-ABUSE

MVP:

```text
localStorage/cookie
```

chỉ lưu:

```text
user đã like product này ở browser này
```

Backend lưu:

```text
likeCount
```

Backend rate limit.

Không coi localStorage là security.

Nếu tương lai cần chính xác hơn:

```text
anonymous visitor identifier
+
deduplication
```

hoặc customer accounts.

Không xây customer authentication chỉ vì favorite MVP.

# V3.16 — MEDIA / CLOUDFLARE R2

## V3.16.1 Tạo Cloudflare account

```text
https://dash.cloudflare.com/
```

R2:

```text
Storage & databases
→ R2
→ Create bucket
```

Tạo bucket riêng:

```text
mila-global-staging
mila-global-production
```

Không dùng chung staging và production nếu có thể tránh.

## V3.16.2 R2 credentials

Tạo API token/key đúng permission cần thiết.

Env:

```env
R2_ACCOUNT_ID=
R2_ACCESS_KEY_ID=
R2_SECRET_ACCESS_KEY=
R2_BUCKET_NAME=
R2_PUBLIC_BASE_URL=
```

## V3.16.3 Upload flow

```text
Admin
 ↓
NestJS
 ↓
Auth
 ↓
RBAC
 ↓
Validate MIME
 ↓
Validate magic bytes
 ↓
Validate size
 ↓
Generate UUID object key
 ↓
Upload R2
 ↓
Save Media DB
 ↓
Return public URL/reference
```

MVP image:

```text
jpg
jpeg
png
webp
max 5 MB
```

Không tin extension filename.

## V3.16.4 Public media

Khuyến nghị:

```text
media.mila-global.com
```

hoặc R2 public/custom domain tương đương.

Không expose:

```text
R2_ACCESS_KEY_ID
R2_SECRET_ACCESS_KEY
```

cho browser.

# V3.17 — NEWS / RICH CONTENT

Admin:

```text
Create
Edit
Draft
Publish
Archive
```

Public:

```text
PUBLISHED only
```

News content phải sanitize/render an toàn.

Test:

```text
script injection
iframe injection
unsafe URL
malformed HTML
```

Không cho content editor trở thành XSS entry point.

# V3.18 — LEAD GENERATION PRODUCTION FLOW

Form:

```text
Name *
Company
Email *
Phone
Country
Product
Message *
```

Nên bổ sung hidden marketing metadata:

```text
source
pageUrl
utm_source
utm_medium
utm_campaign
referrer
```

Chỉ thu thập dữ liệu thực sự cần.

Flow:

```text
Customer
 ↓
Frontend validation
 ↓
POST /api/v1/leads
 ↓
Backend validation
 ↓
Honeypot / anti-spam
 ↓
Rate limit
 ↓
Save PostgreSQL
 ↓
Send Resend email
```

Nếu email fail:

```text
Lead vẫn tồn tại
```

## V3.18.1 Honeypot

Thêm hidden field không dành cho người dùng.

Nếu bot điền:

```text
reject / ignore
```

Không dựa vào honeypot duy nhất.

## V3.18.2 Production anti-spam

Nếu spam tăng:

```text
Cloudflare Turnstile
```

hoặc provider tương đương.

Không bắt buộc ngay ngày đầu nếu honeypot + rate limit đủ cho MVP.

# V3.19 — RESEND / EMAIL PRODUCTION

Tạo account:

```text
https://resend.com/
```

Production domain:

```text
mail.example.com
```

hoặc domain gửi phù hợp.

Thiết lập DNS records theo Resend Dashboard:

```text
SPF
DKIM
```

và domain email policy phù hợp:

```text
DMARC
```

Env:

```env
RESEND_API_KEY=
RESEND_FROM_EMAIL=
LEAD_NOTIFICATION_EMAIL=
```

Test:

```text
Customer submits
 ↓
Lead DB saved
 ↓
Resend send
 ↓
Admin inbox receives
```

Không coi "API trả 200" là đủ; phải kiểm tra email thực tế.

# V3.20 — FRONTEND API CLIENT

Không viết:

```ts
fetch("http://localhost:3001/...")
```

rải rác trong components.

Tạo:

```text
lib/api/
├── client.ts
├── products.ts
├── news.ts
├── leads.ts
├── auth.ts
└── media.ts
```

`client.ts` đọc:

```text
NEXT_PUBLIC_API_URL
```

Public response types:

```text
types/api.ts
types/product.ts
types/news.ts
types/lead.ts
```

Mục tiêu:

```text
UI
 ↓
typed API client
 ↓
NestJS
```

# V3.21 — NEXT.JS PUBLIC RENDERING

Public marketing pages ưu tiên:

```text
Server Components
```

để SEO tốt.

Client Components chỉ cho:

```text
FavoriteButton
mobile menu state
forms
tracking
browser APIs
```

Không biến toàn bộ website thành Client Component.

Product detail:

```text
Server Component
+
small client tracker
```

News detail tương tự.

# V3.22 — I18N

Canonical:

```text
/vi
/en
```

Messages:

```text
messages/
├── vi.json
└── en.json
```

Language switch:

```text
/vi/products/foo
→
/en/products/foo
```

Nếu translation không tồn tại:

```text
404
```

hoặc policy fallback đã được quyết định trước.

Không để:

```text
/en
```

nhưng content vẫn âm thầm là tiếng Việt nếu business yêu cầu bilingual thật.

# V3.23 — ADMIN CMS FLOW

## Product

```text
Admin Login
 ↓
Products
 ↓
Create/Edit
 ↓
VI
 ↓
EN
 ↓
Cover
 ↓
Specifications
 ↓
Applications
 ↓
Features
 ↓
SEO
 ↓
Featured
 ↓
Sort Order
 ↓
Publish
```

## Public update

```text
Admin Save
 ↓
PostgreSQL
 ↓
Cache invalidation/revalidation
 ↓
Public API
 ↓
Home/Product page
```

Không sửa React source code.

## News

```text
Create
 ↓
VI/EN
 ↓
Cover
 ↓
Content
 ↓
SEO
 ↓
Draft
 ↓
Publish
```

# V3.24 — CACHE / REVALIDATION

MVP không cần Redis.

Public content có thể dùng:

```text
Next.js revalidation
```

Khi Admin update:

```text
invalidate/revalidate relevant tag/path
```

Ví dụ concept:

```text
products
product:industrial-pump
news
news:article-slug
```

Không cache admin responses.

Không cache private lead data.

# V3.25 — SEO PRODUCTION

Mỗi public page:

```text
title
description
canonical
Open Graph
locale
hreflang
```

Dynamic:

```text
generateMetadata()
```

Sitemap:

```text
/sitemap.xml
```

Robots:

```text
/robots.txt
```

Không index:

```text
/admin/*
draft
private API
```

Google Search Console:

```text
1. Add property
2. Verify domain
3. Submit sitemap
4. Inspect key URLs
5. Request indexing where appropriate
```

Không cần request indexing từng URL nếu sitemap hoạt động.

# V3.26 — PRIVACY / LEGAL / CONSENT

Trước production phải chuẩn bị:

```text
Privacy Policy
Cookie/Tracking notice nếu cần
Terms/Disclaimer nếu business cần
Contact information
```

Nếu GTM/analytics đặt cookies hoặc tracking theo jurisdiction:

```text
consent strategy
```

phải được xác định trước.

Không coi GTM là lý do bỏ qua privacy requirements.

# V3.27 — GIT WORKFLOW

Branches:

```text
main
develop (optional)
feature/*
fix/*
```

Mỗi feature:

```powershell
git switch -c feature/product-detail
```

Code.

```powershell
npm run lint
npm run test
npm run build
```

Commit:

```powershell
git add .
git commit -m "feat: add product detail"
git push -u origin feature/product-detail
```

Pull Request:

```text
review
 ↓
CI
 ↓
merge
```

Production chỉ deploy từ branch đã được kiểm soát.

# V3.28 — CI/CD CHECKLIST

GitHub Actions tối thiểu:

```text
frontend:
  npm ci
  npm run lint
  npm run build

backend:
  npm ci
  npm run lint
  npm run test
  npm run build
```

Nếu dùng database integration tests:

```text
temporary PostgreSQL service
```

hoặc test database riêng.

Không chạy migration production từ CI nếu chưa thiết kế quyền/approval rõ ràng.

# V3.29 — STAGING

Tạo riêng:

```text
staging frontend
staging backend
staging DB
staging R2
staging email
```

Domain ví dụ:

```text
staging.example.com
api-staging.example.com
```

Không dùng production database để test migration.

Test staging:

```text
Customer flow
Admin flow
Media
Email
SEO
Mobile
Security
```

# V3.30 — VERCEL FRONTEND DEPLOYMENT

## Step 1

Push code lên GitHub.

## Step 2

Vào:

```text
https://vercel.com/
```

Chọn:

```text
Add New Project
→ Import Git Repository
→ mila-global
```

## Step 3

Nếu monorepo:

```text
Root Directory = frontend
```

## Step 4

Environment Variables:

```env
NEXT_PUBLIC_API_URL=https://api.example.com/api/v1
NEXT_PUBLIC_GTM_ID=GTM-XXXX
NEXT_PUBLIC_SITE_URL=https://www.example.com
```

## Step 5

Deploy.

## Step 6

Kiểm tra:

```text
/vi
/en
/vi/products
/en/products
```

## Step 7

Sau khi domain chính hoạt động:

```text
www.example.com
```

update:

```env
NEXT_PUBLIC_SITE_URL=https://www.example.com
```

Không để production build vẫn trỏ localhost.

# V3.31 — RAILWAY BACKEND DEPLOYMENT

## Step 1

Vào Railway:

```text
https://railway.com/
```

## Step 2

Create Project.

## Step 3

Deploy from GitHub repository.

Nếu monorepo:

```text
Root Directory = backend
```

## Step 4

Add PostgreSQL service.

## Step 5

Backend variables:

```env
NODE_ENV=production
PORT=${PORT hoặc provider-managed}

DATABASE_URL=...
JWT_SECRET=...
JWT_EXPIRES_IN=1d

FRONTEND_URLS=https://www.example.com

R2_ACCOUNT_ID=...
R2_ACCESS_KEY_ID=...
R2_SECRET_ACCESS_KEY=...
R2_BUCKET_NAME=mila-global-production
R2_PUBLIC_BASE_URL=https://media.example.com

RESEND_API_KEY=...
RESEND_FROM_EMAIL=...
LEAD_NOTIFICATION_EMAIL=...

ADMIN_EMAIL=...
ADMIN_PASSWORD=...
```

Không copy local password/secret sang production một cách tùy tiện.

## Step 6

Build:

```powershell
npm run build
```

Start:

```text
npm run start:prod
```

Railway phải dùng port được provider cấp qua:

```text
process.env.PORT
```

## Step 7

Generate backend domain tạm thời.

Test:

```text
https://generated-domain/health
```

Phải trả:

```json
{
  "status": "ok"
}
```

# V3.32 — PRODUCTION DATABASE MIGRATION

Trước migration:

```text
backup
```

Sau đó:

```text
DATABASE_URL production
 ↓
npm run migration:run
 ↓
verify schema
```

Không:

```text
synchronize=true
```

Không sửa production schema bằng pgAdmin thủ công trừ trường hợp emergency procedure có documented rollback/backup.

# V3.33 — PRODUCTION ADMIN SEED

Seed:

```powershell
npm run seed:admin
```

Sau đó login:

```text
https://www.example.com/admin/login
```

hoặc domain admin thực tế.

Test:

```text
login success
logout
invalid password
role restrictions
```

Sau khi seed:

```text
Không giữ password mặc định yếu.
```

Nếu seed password nằm trong provider environment:

```text
rotate/change password
```

sau khi thiết lập nếu policy yêu cầu.

# V3.34 — DOMAIN / DNS

Recommended:

```text
www.example.com
api.example.com
media.example.com
```

DNS:

```text
www → Vercel
api → Railway/custom backend
media → Cloudflare R2 custom domain
```

DNS record cụ thể phụ thuộc domain registrar/provider.

Không hard-code IP nếu provider cấp hostname.

## SSL

Phải kiểm tra:

```text
https://www.example.com
https://api.example.com
```

Không production bằng HTTP.

# V3.35 — PRODUCTION CORS

Backend allowlist:

```text
https://www.example.com
```

Nếu cần apex:

```text
https://example.com
```

chỉ thêm nếu website thực sự dùng.

Không:

```text
*
```

với credentials.

Test:

```text
valid origin → allowed
invalid origin → rejected
```

# V3.36 — PRODUCTION COOKIE TEST

Browser DevTools:

```text
Application
→ Cookies
```

Kiểm tra:

```text
HttpOnly = true
Secure = true
SameSite = Lax
```

Không thấy JWT trong:

```text
localStorage
sessionStorage
```

Test:

```text
login
refresh browser
open admin
logout
```

# V3.37 — PUBLIC LAUNCH CHECKLIST

## Infrastructure

```text
[ ] Domain active
[ ] DNS correct
[ ] HTTPS active
[ ] Vercel deployed
[ ] Backend deployed
[ ] PostgreSQL production active
[ ] Backup enabled
[ ] R2 production bucket active
[ ] Resend domain verified
```

## Environment

```text
[ ] Frontend env correct
[ ] Backend env correct
[ ] No localhost production URL
[ ] No test API key
[ ] No staging database
[ ] No staging R2 bucket
[ ] No staging email recipient
```

## Public website

```text
[ ] / redirects correctly
[ ] /vi works
[ ] /en works
[ ] About works
[ ] Products works
[ ] Product detail works
[ ] Favorite works
[ ] News works
[ ] News detail works
[ ] Contact works
[ ] Request Quote works
```

## Lead

```text
[ ] Test lead submitted
[ ] DB contains lead
[ ] Admin sees lead
[ ] Email received
[ ] Product relation correct
[ ] Source correct
```

## Admin

```text
[ ] Login
[ ] Logout
[ ] Product create
[ ] Product edit
[ ] Product publish
[ ] Product feature
[ ] Image upload
[ ] News create
[ ] News publish
[ ] Lead status
[ ] User role restrictions
```

## SEO

```text
[ ] title
[ ] description
[ ] canonical
[ ] hreflang
[ ] sitemap.xml
[ ] robots.txt
[ ] OG image
[ ] structured data
[ ] admin noindex
[ ] drafts not public
```

## Security

```text
[ ] HTTPS
[ ] HttpOnly cookie
[ ] Secure cookie
[ ] SameSite
[ ] CORS
[ ] Helmet
[ ] rate limit
[ ] DTO validation
[ ] RBAC
[ ] bcrypt
[ ] upload validation
[ ] secrets not in Git
```

# V3.38 — FINAL CUSTOMER-TO-PRODUCTION FLOW

```text
                 DEVELOPER
                    │
                    ↓
             Windows PC setup
                    │
                    ↓
          Node / Git / PostgreSQL
                    │
                    ↓
               Code locally
                    │
                    ↓
                Run tests
                    │
                    ↓
              Git commit
                    │
                    ↓
                GitHub
                    │
          ┌─────────┴─────────┐
          ↓                   ↓
       Vercel               Railway
      Frontend              Backend
          │                   │
          │             PostgreSQL
          │                   │
          │                   ├── R2
          │                   └── Resend
          │
          └──────── HTTPS ────────┐
                                  ↓
                              DOMAIN
                                  │
                                  ↓
                           PUBLIC WEBSITE
                                  │
                   ┌──────────────┼──────────────┐
                   ↓              ↓              ↓
                 Home          Products         News
                   │              │              │
                   │              ↓              ↓
                   │        Product Detail   News Detail
                   │              │
                   └──────────────┼──────────────┘
                                  ↓
                         Contact / Quote
                                  ↓
                              NestJS API
                                  ↓
                             PostgreSQL
                                  ↓
                                Lead
                                  ↓
                               Admin
```

# V3.39 — ADMIN-TO-PUBLIC CONTENT FLOW

Đây là workflow quan trọng nhất sau khi website đã public.

## Thêm Product

```text
Admin
 ↓
/admin/login
 ↓
/admin/products
 ↓
Create
 ↓
Upload image
 ↓
VI content
 ↓
EN content
 ↓
Specifications
 ↓
Applications
 ↓
Features
 ↓
SEO
 ↓
Featured / Sort order
 ↓
Publish
 ↓
PostgreSQL
 ↓
API
 ↓
Cache revalidation
 ↓
Public Home
 ↓
Customer sees Product
```

Không cần:

```text
edit React
git commit
git deploy
```

chỉ để đổi nội dung Product.

## Sửa Product

```text
Admin Edit
 ↓
Save
 ↓
Database
 ↓
Revalidation
 ↓
Public website
```

## Publish News

```text
Admin
 ↓
News
 ↓
Draft
 ↓
Edit
 ↓
Publish
 ↓
PUBLISHED
 ↓
Public listing
 ↓
Sitemap
```

# V3.40 — POST-LAUNCH OPERATIONS

Sau go-live:

```text
Daily
  ↓
Check leads
Check deployment errors
Check email
```

Weekly:

```text
Check backups
Check failed requests
Check R2 usage
Check email deliverability
Check analytics
```

Monthly:

```text
Dependency updates
Security review
Backup restore test
Broken links
SEO audit
Content review
```

Không update production dependency bằng:

```text
npm update everything
```

một cách mù quáng.

Quy trình:

```text
Update dependency
 ↓
branch
 ↓
install
 ↓
lint
 ↓
unit tests
 ↓
build
 ↓
staging
 ↓
smoke test
 ↓
production
```

# V3.41 — TROUBLESHOOTING MAP

## Website không mở

Kiểm tra:

```text
DNS
 ↓
Vercel deployment
 ↓
Domain
 ↓
SSL
```

## Website mở nhưng không có products

Kiểm tra:

```text
NEXT_PUBLIC_API_URL
 ↓
api domain
 ↓
CORS
 ↓
GET /api/v1/products
 ↓
database
 ↓
published/featured query
```

## Admin login không được

Kiểm tra:

```text
POST /api/v1/auth/login
 ↓
CORS credentials
 ↓
cookie
 ↓
JWT_SECRET
 ↓
user
 ↓
bcrypt
```

## Login thành công nhưng admin API 401

Kiểm tra:

```text
credentials: include
 ↓
cookie Domain/Path
 ↓
SameSite
 ↓
Secure
 ↓
CORS credentials
 ↓
JWT strategy
```

## Upload lỗi

Kiểm tra:

```text
R2 credentials
 ↓
bucket
 ↓
permissions
 ↓
MIME
 ↓
size
 ↓
public domain
```

## Lead không có email

Kiểm tra:

```text
Lead DB
 ↓
Resend API
 ↓
sending domain
 ↓
SPF
 ↓
DKIM
 ↓
recipient
 ↓
provider logs
```

Nhớ:

```text
Email failure != Lead failure
```

## Admin sửa nhưng public chưa đổi

Kiểm tra:

```text
DB updated?
 ↓
API returns new content?
 ↓
cache/revalidation?
 ↓
browser cache?
```

# V3.42 — FINAL FILE / ENV CHECK

Trước khi push:

```powershell
git status
```

Nếu thấy:

```text
.env
.env.local
```

dừng lại.

Kiểm tra:

```powershell
git diff --cached
```

Không được có:

```text
JWT_SECRET
DATABASE_URL password
R2_SECRET_ACCESS_KEY
RESEND_API_KEY
ADMIN_PASSWORD
```

Có thể kiểm tra nhanh bằng search trong repository.

# V3.43 — FINAL PROJECT TREE

Canonical:

```text
mila-global/
│
├── frontend/
│   ├── app/
│   │   ├── [locale]/
│   │   │   ├── layout.tsx
│   │   │   ├── page.tsx
│   │   │   ├── products/
│   │   │   │   ├── page.tsx
│   │   │   │   └── [slug]/page.tsx
│   │   │   └── news/
│   │   │       ├── page.tsx
│   │   │       └── [slug]/page.tsx
│   │   │
│   │   ├── admin/
│   │   │   ├── login/page.tsx
│   │   │   ├── layout.tsx
│   │   │   ├── page.tsx
│   │   │   ├── products/
│   │   │   ├── news/
│   │   │   ├── leads/
│   │   │   ├── media/
│   │   │   └── users/
│   │   │
│   │   ├── sitemap.ts
│   │   ├── robots.ts
│   │   └── globals.css
│   │
│   ├── components/
│   │   ├── layout/
│   │   ├── home/
│   │   ├── products/
│   │   ├── news/
│   │   ├── forms/
│   │   └── ui/
│   │
│   ├── lib/
│   │   ├── api/
│   │   ├── auth/
│   │   ├── analytics/
│   │   └── utils/
│   │
│   ├── hooks/
│   ├── types/
│   ├── config/
│   ├── messages/
│   │   ├── vi.json
│   │   └── en.json
│   ├── public/
│   ├── middleware.ts
│   ├── next.config.ts
│   ├── package.json
│   ├── tsconfig.json
│   ├── .env.local
│   └── .env.example
│
├── backend/
│   ├── src/
│   │   ├── auth/
│   │   ├── users/
│   │   ├── products/
│   │   ├── news/
│   │   ├── leads/
│   │   ├── media/
│   │   ├── health/
│   │   ├── seo/
│   │   ├── config/
│   │   ├── database/
│   │   ├── common/
│   │   ├── app.module.ts
│   │   └── main.ts
│   │
│   ├── migrations/
│   ├── scripts/
│   │   └── seed-admin.ts
│   ├── test/
│   ├── package.json
│   ├── tsconfig.json
│   ├── .env
│   └── .env.example
│
├── docs/
│   ├── architecture.md
│   ├── database.md
│   ├── api.md
│   ├── deployment.md
│   ├── security.md
│   └── content-model.md
│
├── .gitignore
├── README.md
└── LICENSE
```

# V3.44 — FINAL ZERO-TO-PUBLIC CHECKLIST

```text
ENVIRONMENT
[ ] Windows ready
[ ] Git installed
[ ] Node.js LTS installed
[ ] npm works
[ ] VS Code installed
[ ] PostgreSQL installed
[ ] pgAdmin works
[ ] PowerShell works

PROJECT
[ ] mila-global created
[ ] Git initialized
[ ] GitHub connected
[ ] frontend created
[ ] backend created
[ ] docs created
[ ] .gitignore correct

LOCAL
[ ] frontend starts
[ ] backend starts
[ ] PostgreSQL starts
[ ] DATABASE_URL works
[ ] migrations work
[ ] /health works

BACKEND
[ ] Auth
[ ] RBAC
[ ] Products
[ ] News
[ ] Leads
[ ] Media
[ ] R2
[ ] Resend
[ ] SEO data
[ ] Validation
[ ] Rate limit
[ ] Error handling

FRONTEND
[ ] i18n
[ ] Navbar
[ ] Hero
[ ] About
[ ] Products
[ ] Product Detail
[ ] Favorite
[ ] News
[ ] News Detail
[ ] Contact
[ ] Admin
[ ] Responsive
[ ] Accessibility

QUALITY
[ ] Unit tests
[ ] Integration tests
[ ] E2E tests
[ ] Lint
[ ] Production build
[ ] Security review

STAGING
[ ] Staging frontend
[ ] Staging backend
[ ] Staging DB
[ ] Staging R2
[ ] Staging email
[ ] Full smoke test

PRODUCTION
[ ] Production DB
[ ] Production backup
[ ] Production R2
[ ] Production Resend
[ ] Production backend
[ ] Production frontend
[ ] Environment variables
[ ] Domain
[ ] DNS
[ ] HTTPS
[ ] CORS
[ ] Cookie
[ ] Migration
[ ] Admin seed
[ ] /health
[ ] Public API

PUBLIC
[ ] Home
[ ] About
[ ] Products
[ ] Product Detail
[ ] News
[ ] News Detail
[ ] Contact
[ ] Request Quote
[ ] VI
[ ] EN
[ ] Mobile

ADMIN
[ ] Login
[ ] Dashboard
[ ] Products CRUD
[ ] News CRUD
[ ] Leads
[ ] Media
[ ] Users
[ ] RBAC

SEO
[ ] Metadata
[ ] Canonical
[ ] Hreflang
[ ] Sitemap
[ ] Robots
[ ] OG
[ ] Structured data
[ ] Search Console

POST-LAUNCH
[ ] Lead test
[ ] Email test
[ ] Backup test
[ ] Restore test
[ ] Monitoring
[ ] Dependency update workflow
```

# V3.45 — DEFINITION OF COMPLETE

Mila Global chỉ được coi là **thật sự public-ready** khi toàn bộ flow sau chạy được trên production:

```text
                     CUSTOMER
                         │
                         ↓
                  https://www...
                         │
                         ↓
                       HOME
                         │
          ┌──────────────┼──────────────┐
          ↓              ↓              ↓
        ABOUT         PRODUCTS         NEWS
                         │              │
                         ↓              ↓
                  PRODUCT DETAIL    NEWS DETAIL
                         │
                  ┌──────┴──────┐
                  ↓             ↓
               FAVORITE      REQUEST QUOTE
                                │
                                ↓
                              LEAD
                                │
                                ↓
                           PostgreSQL
                                │
                                ↓
                              ADMIN
                                │
                 ┌──────────────┼──────────────┐
                 ↓              ↓              ↓
             PRODUCTS         NEWS           LEADS
                 │              │              │
                 ↓              ↓              ↓
             PUBLISH         PUBLISH        STATUS
                 │
                 ↓
           PUBLIC WEBSITE
```

Nếu flow này hoạt động trên **production domain thật**, có HTTPS, database, R2, email, admin, SEO, backup và smoke test, thì website không còn là "project chạy local" nữa mà là **website public có thể đưa cho khách hàng sử dụng**.

# V3.46 — MASTER RULE FINAL

```text
Máy trắng
   ↓
Cài environment
   ↓
Tạo project
   ↓
Git
   ↓
GitHub
   ↓
Frontend
   ↓
Backend
   ↓
Database
   ↓
Migrations
   ↓
Auth / RBAC
   ↓
Products
   ↓
Media / R2
   ↓
News
   ↓
Leads / Resend
   ↓
Public UI
   ↓
Admin CMS
   ↓
SEO
   ↓
Analytics
   ↓
Tests
   ↓
Security
   ↓
Staging
   ↓
Production infrastructure
   ↓
Domain / DNS / HTTPS
   ↓
Production migration
   ↓
Admin seed
   ↓
Smoke test
   ↓
🌍 PUBLIC MILA GLOBAL WEBSITE
   ↓
Customer uses website
   ↓
Admin manages content
   ↓
Future modules added independently
```

**V3 FINAL STATUS**

```text
Project type:
Corporate Marketing + Lead Generation

Frontend:
Next.js + TypeScript + App Router

Backend:
NestJS + TypeScript + TypeORM

Database:
PostgreSQL

Media:
Cloudflare R2

Email:
Resend

Analytics:
GTM

Frontend hosting:
Vercel

Backend hosting:
Railway / VPS

Public:
VI + EN

Admin:
Products + News + Leads + Media + Users

Security:
JWT HttpOnly + RBAC + Validation + Rate Limit + CORS + Helmet

Deployment:
Local → GitHub → Staging → Production → Domain → Public

Architecture:
Modular + Maintainable + Extensible
```

---

# V3.47 — WHAT WAS ADDED / FIXED FROM V2

Các điểm V3 bổ sung hoặc chốt rõ:

```text
[FIX] Admin canonical route không locale-prefixed
[ADD] API /api/v1 versioning
[ADD] API locale contract
[ADD] Product structured specifications/applications/features model
[ADD] News rich-content safety contract
[ADD] Windows zero-to-environment setup
[ADD] Official download destinations
[ADD] Git first-time configuration
[ADD] PostgreSQL local creation
[ADD] JWT secret generation
[ADD] Environment validation requirements
[ADD] TypeORM migration command contract
[ADD] CORS + cookie + CSRF production strategy
[ADD] R2 production/staging separation
[ADD] Resend DNS/email deliverability checklist
[ADD] Lead honeypot/anti-spam layer
[ADD] Typed frontend API client
[ADD] Cache/revalidation flow
[ADD] Privacy/legal/consent checklist
[ADD] GitHub CI/CD baseline
[ADD] Exact Vercel deployment sequence
[ADD] Exact Railway deployment sequence
[ADD] Production DB migration sequence
[ADD] Admin seed production sequence
[ADD] DNS/domain/HTTPS sequence
[ADD] Public launch checklist
[ADD] Post-launch operations
[ADD] Troubleshooting map
[ADD] Final zero-to-public checklist
[ADD] Admin-to-public content update flow
```

# END OF V3 COMPLETION LAYER

