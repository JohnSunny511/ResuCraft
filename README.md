# 🚀 ResuCraft AI

> **"GitHub for Resumes"** meets **AI-Powered ATS Keyword Optimization**. 

ResuCraft AI is a premium, production-quality, full-stack personal productivity platform designed to help you manage, optimize, version, and compile master LaTeX resumes using Gemini and containerized LaTeX rendering pipelines.

Unlike multi-tenant SaaS builders, ResuCraft AI is designed as a secure, private, self-contained personal application. It implements a beautiful, state-of-the-art responsive three-panel editing experience with glassmorphism layouts, glowing dark-theme aesthetics, and micro-animations.

---

## ✨ Key Features

1. **🔒 Secure Personal Auth Gateway**: Protects your data at the edge via NextAuth.js. Supports both direct passcode/passphrase credentials fallback (with automatic database admin seeding) and Google OAuth.
2. **📈 Master-Copy Protection Principle**: The application prevents accidental modification of master copies. When you open a version, the platform automatically spawns a dedicated **Working Copy Variant**, safeguarding your historical database snapshots.
3. **three-panel Workstation Layout**:
   - **Left Panel**: Configure page limits, adjust custom optimization overrides, and view version history metadata.
   - **Center Panel**: High-performance LaTeX code editor with scroll-synchronized vertical line numbers, tab-spacing captures, alongside a synchronized PDF preview with zoom scaling. Supports Split view, Preview-only, or LaTeX-only toggles.
   - **Right Panel**: Paste JDs, view the original JD used to optimize old versions, trigger Gemini optimizations, and monitor rich comparison logs showing newly added and removed keywords!
4. **🧠 Structured Gemini Optimization**: Optimizes LaTeX resumes to target JDs for maximum keyword match rates under strict system regulations (keep claims truthful, maintain compile-ready LaTeX formatting, respect strict page boundaries, and suppress hallucinated experience details).
5. **🗑️ Soft Delete & Purge Garbage Collector**: Soft-deleted resumes reside in the Trash Bin showing exact purge timers. Features a lazy-evaluation garbage collection algorithm that automatically purges items older than 10 days out-of-the-box.
6. **🐳 LaTeX Compiling Hooks**: Call an external containerized compiler. Includes a zero-config PDF mock compiling system if no compile service is linked, keeping developer onboarding fast and easy!

---

## 🛠️ Technology Stack

- **Core Framework**: [Next.js (latest App Router)](https://nextjs.org/) + [TypeScript](https://www.typescriptlang.org/)
- **State & Server Sync**: [TanStack Query (React Query)](https://tanstack.com/query/latest)
- **Database Engine**: [MongoDB Atlas](https://www.mongodb.com/atlas) with [Mongoose ODM](https://mongoosejs.com/)
- **Session Auth**: [NextAuth.js (Auth.js)](https://next-auth.js.org/) with secure edge-compatible Middleware
- **Aesthetic Styling**: [Tailwind CSS v4](https://tailwindcss.com/) with Glassmorphic styles, responsive HSL themes, and custom glowing animations
- **AI Core**: [Google Gemini GenAI SDK](https://ai.google.dev/)
- **Iconography**: [Lucide React](https://lucide.dev/)

---

## 📂 Project Architecture

```bash
├── app/
│   ├── api/
│   │   ├── auth/            # Auth.js / NextAuth REST endpoints
│   │   ├── resumes/         # List, search, create, update, delete versions
│   │   │   └── [id]/
│   │   │       ├── compile/ # LaTeX compilation pipeline endpoint
│   │   │       ├── optimize/# Gemini optimization endpoint
│   │   │       └── pdf/     # Streams binary PDF data from database
│   │   └── trash/           # Restores and purges trash bin items
│   ├── layout.tsx           # Global HTML document shell, SEO metadata, fonts
│   ├── login/               # Stunning glassmorphic login screen
│   ├── page.tsx             # Grid-based Dashboard, filters, active master card
│   ├── providers.tsx        # React Query, NextAuth Sessions, and active light/dark toggle
│   └── globals.css          # Tailwind imports, HSL theme configurations, custom styles
├── components/
│   ├── ui.tsx               # Reusable glassmorphic UI library (Buttons, Cards, Modals)
│   └── Navbar.tsx           # Sticky navigation header
├── lib/
│   ├── db.ts                # Mongoose hot-reloading connection pooling
│   └── storage.ts           # PDF Database Snapshot storage adapters
├── models/
│   ├── User.ts              # User credentials schemas
│   ├── ResumeVersion.ts     # Core LaTeX code, JDs, page limit, and AI diff logs schema
│   ├── Trash.ts             # Soft deletion mapping schemas
│   └── PdfSnapshot.ts       # Raw binary PDF snapshots storage schema
├── services/
│   ├── gemini.ts            # Schema-enforced structured JSON output client
│   └── latexCompiler.ts     # LaTeX compilation API hook using native fetch
├── types/
│   └── next-auth.d.ts       # NextAuth session User ID type extensions
├── docker-compose.latex.yml # Future-ready TeX Live compiler configuration
├── middleware.ts            # Edge router security middleware
├── tsconfig.json            # Strict TypeScript compiler flags
└── .env.example             # Documented local environment variable template
```

---

## ⚡ Local Quickstart Guide

### 1. Repository Setup & Dependencies
Ensure you have Node.js 18+ and npm installed. Run inside root workspace directory:
```bash
npm install
```

### 2. Configure Environment Variables
Copy `.env.example` to `.env.local` and populate variables:
```bash
cp .env.example .env.local
```
> [!IMPORTANT]
> Minimum variables required to run in developer-mode:
> - `MONGODB_URI`: Link to local MongoDB or Atlas cluster.
> - `NEXTAUTH_SECRET`: Random 32-character encryption string.
> - `ADMIN_PASSWORD`: A secure passcode used to access the dashboard immediately.
> - `GEMINI_API_KEY`: Key from Google AI Studio.
> 
> *Note:* If `LATEX_COMPILE_URL` is omitted, the compiler service hooks gracefully generate a high-fidelity **Mock Compiled PDF** preview for testing.

### 3. Launch Development Server
Launch the Next.js local server:
```bash
npm run dev
```
Open [http://localhost:3000](http://localhost:3000) in your web browser.

---

## 🐳 Running LaTeX Compilation Service Locally

To run the LaTeX compilation service in the background on your machine using Docker, use the included Docker Compose configuration:

```bash
docker-compose -f docker-compose.latex.yml up -d
```

Once running, update your `.env.local` configuration to route LaTeX source:
```env
LATEX_COMPILE_URL=http://localhost:8080/compile
```
This deploys a TeX Live compiler container that compiles your resumes into PDFs instantly, storing them in your MongoDB Atlas snapshots database.

---

## 🚀 Production Deployment on Vercel

1. **Create MongoDB Atlas Cluster**: Set up a free MongoDB database and record the connection string. Make sure the whitelist allows connection from any IP (`0.0.0.0/0`) since Vercel utilizes dynamic serverless IP ranges.
2. **Setup Vercel Project**: Link your repository to a new project inside the Vercel Dashboard.
3. **Environment Variables**: Add your environmental variables (`MONGODB_URI`, `NEXTAUTH_SECRET`, `NEXTAUTH_URL`, `ADMIN_PASSWORD`, `GEMINI_API_KEY`, `LATEX_COMPILE_URL`) in the Project Settings under the **Environment Variables** tab.
4. **Deploy**: Trigger a production build. Next.js App Router API routes and front-end layout will compile and deploy automatically.

---

## 📝 License
Designed and maintained by Antigravity as a private, high-fidelity developer productivity workspace.
