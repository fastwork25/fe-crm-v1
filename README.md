# CRM Dashboard Frontend

Frontend untuk CRM Dashboard  
**Stack:** Next.js 14 (App Router) + TypeScript + Tailwind + Zustand

## Fitur Phase 1 (Auth + RBAC)

- Login page (dark mode)
- Protected dashboard layout + sidebar
- Permission-based menu visibility
- Roles & Permissions management page (create role, assign permissions)
- Auth store (Zustand + cookie)

## Setup

```bash
# 1. Install dependencies
npm install

# 2. Copy env
cp .env.example .env.local

# 3. Pastikan backend sudah jalan di http://localhost:4000

# 4. Run
npm run dev
```

Buka [http://localhost:3000](http://localhost:3000)

## Struktur

```
src/
├── app/
│   ├── login/page.tsx          → Halaman login
│   ├── dashboard/
│   │   ├── layout.tsx          → Protected layout + sidebar
│   │   ├── page.tsx            → Inbox placeholder
│   │   └── roles/page.tsx      → Roles & Permissions
│   ├── layout.tsx
│   └── page.tsx                → Redirect
├── components/
│   ├── ui/                     → Button, Input
│   └── layout/sidebar.tsx
├── lib/
│   ├── api.ts                  → Axios instance
│   ├── auth-store.ts           → Zustand auth store
│   └── utils.ts
└── types/
```

## Catatan

- Token disimpan di cookie (`access_token`)
- Menu sidebar otomatis hide jika user tidak punya permission
- Halaman Roles hanya bisa diakses oleh yang punya `role.manage`
