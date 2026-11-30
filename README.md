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

## Gemini lesson generation

The lesson generator runs as a Supabase Edge Function. Set the Gemini API key as a server-side function secret; do not add it to `.env.local` or frontend code. Supabase provides the function's Supabase URL and service-role key automatically.

```bash
supabase login
supabase link --project-ref YOUR_PROJECT_REF
supabase secrets set GEMINI_API_KEY=YOUR_GEMINI_API_KEY
supabase functions deploy generate-lesson
```

The function defaults to `gemini-4-hydrogen`. Set `GEMINI_MODEL` to change the primary model, and optionally set `GEMINI_FALLBACK_MODELS` to a comma-separated list of fallback models. The function tries at most two models before returning a curriculum-based starter lesson.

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

The marketing site, Supabase schema and seeded curriculum, administrator and teacher workspaces, curriculum suggestions, and server-side Gemini lesson generation are in place. Teachers can generate, edit, save, and approve lesson plans.


Live Demo & Test Credentials
Live App: https://emotiq-ai-nine.vercel.app

School Administrator Login:
Email: aamnabrohi3@gmail.com
Password: 12345667

Teacher Login:
Email: aambarshine@gmail.com  
Password: salveena321@@
