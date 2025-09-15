# 🗒️ SaaS Notes Application

This is a multi-tenant SaaS notes platform built with **Next.js**, **Supabase**, and **TypeScript**. It’s designed to support multiple organizations with full data isolation, secure authentication, and flexible subscription tiers. I built this project to explore scalable architecture, real-time collaboration, and admin-level control—all wrapped in a clean, responsive UI.

---

## 🔧 Core Features

### 🏢 Multi-Tenant Setup
- Data isolation between tenants (e.g., Acme & Globex)
- Email domain-based user assignment
- Supabase Row Level Security (RLS) for strict access control

### 🔐 Auth & Roles
- JWT authentication via Supabase
- Role-based access (Admin / Member)
- Middleware for secure session handling

### 📝 Notes Module
- Full CRUD for notes
- Real-time sync across sessions
- Rich text support (Markdown-ready)

### 💳 Subscription Logic
- Free plan: 3 notes limit
- Pro plan: Unlimited notes + premium features
- Admin-controlled upgrades/downgrades
- Usage tracking and enforcement

### 👨‍💼 Admin Dashboard
- Manage users and roles
- Monitor notes and activity
- View tenant analytics
- Control subscription status

### 🎨 UI/UX Highlights
- Glassmorphism design touches
- Fully responsive layout
- Dark mode toggle
- Accessible components (ARIA labels included)

---

## 🧪 Tech Stack

| Layer         | Tech Used             |
|---------------|------------------------|
| Frontend      | Next.js 15 (App Router) |
| Database      | Supabase (PostgreSQL)   |
| Auth          | Supabase Auth           |
| Styling       | Tailwind CSS v4         |
| UI Components | shadcn/ui               |
| Language      | TypeScript              |
| Hosting       | Vercel                  |

---

## 🚀 Getting Started

### Prerequisites
- Node.js 18+
- Supabase project
- Vercel account

### Environment Variables
These are auto-configured with Supabase integration:

```env
NEXT_PUBLIC_SUPABASE_URL=your_supabase_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_service_role_key
