# EMOTIQ

**Emotional Intelligence, Every School Day.**

EMOTIQ is an AI-powered Emotional Intelligence (EI) curriculum and lesson planning app for schools, from Kindergarten (KG) to Grade 10. It helps schools plan, deliver, and track age-appropriate EI lessons, supporting teachers with practical lesson plans and giving administrators a shared view of curriculum activity.

## The problem

Schools often lack a structured EI curriculum, teachers have limited time to prepare lessons, students need age-appropriate learning, and administrators have few shared records of what has been taught. EMOTIQ is designed to bring those needs together in one school-focused workflow.

## Tech stack

- React and TypeScript
- Vite
- Tailwind CSS v4 with the official `@tailwindcss/vite` plugin
- React Router
- Lucide React
- Local Fraunces and DM Sans fonts via `@fontsource-variable`

## Project structure

```text
src/
  components/
    dashboard/
    layout/
    lesson/
    teacher/
    ui/
  data/
  hooks/
  pages/
  services/
  types/
supabase/
  functions/
  migrations/
```

## Supabase setup

1. Create a Supabase project.
2. In the Supabase SQL Editor, run `supabase/migrations/001_init.sql`.
3. Then run `supabase/seed.sql` to add the 40 curriculum topics.
4. Copy `.env.example` to `.env.local` and set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` from the project API settings. These are the public project URL and anon/publishable key; never put a service-role key in the frontend.
5. In Supabase Authentication settings, set the site URL and allowed redirect URLs for your local and deployed app.

If email confirmation is enabled, new administrators must confirm their email and then log in. EMOTIQ creates their school and admin profile after their first authenticated session.

## Getting started

Requirements: Node.js and npm.

```bash
npm install
npm run dev
```

On Windows PowerShell, create the local environment file with:

```powershell
Copy-Item .env.example .env.local
```

Open the local URL printed by Vite. To create a production build:

```bash
npm run build
```

## Status

The marketing site, reusable UI components, Supabase schema and seeded curriculum, and administrator/teacher authentication flows are in place. Admin and teacher workspaces are placeholders. Server-side Gemini integration and lesson planning workflows are not connected yet.
