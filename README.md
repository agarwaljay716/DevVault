<div align="center">

  <img src="./public/favicon.svg" alt="DevVault logo" width="96" />

  <h1>DevVault</h1>

  <h3>🧠 Your personal vault for learning, building, and growing as a developer.</h3>

  Discover high-quality programming resources, follow roadmaps, read technical PDFs, and keep your entire learning journey in one focused place.

  <p>
    <a href="https://dev-vault-solve-x7.vercel.app"><strong>🚀 Visit the live website</strong></a>
    &nbsp;•&nbsp;
    <a href="#-getting-started">⚡ Get started locally</a>
  </p>

  <p>
    <a href="https://dev-vault-solve-x7.vercel.app">
      <img src="https://img.shields.io/badge/🌐_Live_Demo-Visit_DevVault-7c3aed?style=for-the-badge" alt="Visit the live DevVault website" />
    </a>
    <a href="https://github.com/agarwaljay716/DevVault">
      <img src="https://img.shields.io/badge/GitHub-Source_Code-181717?style=for-the-badge&logo=github" alt="View DevVault source code on GitHub" />
    </a>
  </p>

  <p>
    <img src="https://img.shields.io/badge/React-18-61DAFB?style=flat-square&logo=react&logoColor=20232A" alt="React 18" />
    <img src="https://img.shields.io/badge/TypeScript-Ready-3178C6?style=flat-square&logo=typescript&logoColor=white" alt="TypeScript" />
    <img src="https://img.shields.io/badge/Vite-Fast-646CFF?style=flat-square&logo=vite&logoColor=white" alt="Vite" />
    <img src="https://img.shields.io/badge/Tailwind%20CSS-Styled-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white" alt="Tailwind CSS" />
    <img src="https://img.shields.io/badge/Supabase-Powered-3ECF8E?style=flat-square&logo=supabase&logoColor=111827" alt="Supabase" />
  </p>

</div>

## ✨ Why DevVault?

Learning to code is easier when your resources are organized, searchable, and easy to return to. DevVault turns scattered bookmarks into a personal command center for your developer journey.

> **One vault. Less tab chaos. More learning momentum.** 🚀

## 🎯 What you can do

| | Feature | What it gives you |
| --- | --- | --- |
| 🔎 | **Find faster** | Search, filter, sort, and paginate through developer resources. |
| 🗺️ | **Follow roadmaps** | Track your progress as you move through structured learning paths. |
| 📚 | **Read in one place** | Browse 100+ programming books and PDFs with an embedded viewer. |
| 💾 | **Save your favorites** | Build a personal list of resources worth revisiting. |
| 🧭 | **Explore by technology** | Discover material for Java, C++, Python, JavaScript/TypeScript, C#, Go, Rust, and more. |
| 🌓 | **Choose your vibe** | Switch between light and dark themes for comfortable learning. |
| 🔐 | **Learn securely** | Sign in with Supabase Auth, including password recovery. |
| 🛠️ | **Manage the catalog** | Publish resources, add external links, and manage permitted uploads from the admin area. |

## 🧰 Tech stack

<p>
  <code>⚛️ React</code>&nbsp;
  <code>🔷 TypeScript</code>&nbsp;
  <code>⚡ Vite</code>&nbsp;
  <code>🎨 Tailwind CSS</code>&nbsp;
  <code>🟢 Supabase</code>
</p>

- **Frontend:** React + TypeScript
- **Build tool:** Vite
- **Styling:** Tailwind CSS
- **Backend:** Supabase Auth, PostgreSQL, Row Level Security, and Storage

## 🚀 Getting started

### ✅ Prerequisites

- [Node.js](https://nodejs.org/) and npm
- A [Supabase](https://supabase.com/) project for authentication and persistent data

### 1️⃣ Clone and install

```bash
git clone https://github.com/agarwaljay716/DevVault.git
cd DevVault
npm install
```

### 2️⃣ Configure your environment

Copy the example environment file and add your Supabase project URL and **publishable** (or legacy anon) key:

```bash
cp .env.example .env.local
```

Keep `.env.local` private. Never add a Supabase service-role key to frontend environment variables or commit secrets to Git.

### 3️⃣ Set up Supabase

Run [`supabase/setup.sql`](supabase/setup.sql) in the Supabase SQL Editor. It creates the application schema, policies, and initial catalog data.

Then configure the site URL and allowed redirect URLs in Supabase Authentication settings. For local development, use the URL Vite prints in your terminal, usually `http://localhost:5173`.

### 4️⃣ Start learning

```bash
npm run dev
```

Open the local URL shown by Vite and start exploring. 🎉

## 📦 Useful commands

| Command | Description |
| --- | --- |
| `npm run dev` | Start the local development server |
| `npm run build` | Create a production build |
| `npm run preview` | Preview the production build locally |

## 🗂️ Project structure

```text
src/                 React application, components, data, and utilities
  components/        App interface and feature components
  lib/               Supabase client and backend operations
  utils/              Client-side helpers and storage utilities
supabase/            SQL setup, migrations, and seed data
scripts/             Project maintenance and SQL generation scripts
public/              Static assets and app branding
```

## 🔒 Security notes

- The browser uses the public Supabase URL and publishable/anon key.
- Database access is governed by Row Level Security policies.
- Admin privileges must be managed through trusted Supabase configuration, never client-side UI state alone.
- Resource file access follows the configured Supabase Storage policies.
- User passwords are handled by Supabase Auth and are not stored in DevVault application tables.

## 🤝 Contributing

Ideas, issues, and pull requests are welcome! If you change database behavior, update the SQL migration/setup files alongside the application code so a fresh Supabase project remains easy to configure.

## 📄 License

No license has been specified yet. Until a license is added, all rights remain with the project owner.

<div align="center">

  <h3>⭐ Found this useful? Star the repo and keep building!</h3>

  <a href="https://dev-vault-solve-x7.vercel.app"><strong>Open DevVault →</strong></a>

</div>
