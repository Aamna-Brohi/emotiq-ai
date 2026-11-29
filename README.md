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

## Getting started

Requirements: Node.js and npm.

```bash
npm install
npm run dev
```

Open the local URL printed by Vite. To create a production build:

```bash
npm run build
```

## Status

The responsive marketing site, reusable UI components, and placeholder login and signup forms are in place. Authentication, Supabase, and server-side Gemini integration are not connected yet. The login and signup forms do not send or store information.
