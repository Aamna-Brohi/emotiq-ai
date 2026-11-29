# Copilot Instructions

These rules apply to everything built in this repository.

## Design Rules

- Mobile-first and fully responsive. Test mentally and in the browser at 360px, 390px, 768px and 1280px widths. No horizontal scroll at any width. No overlapping or cut-off text.
- Spacing: use a consistent 4/8px scale. Section padding py-12 md:py-20. Card padding p-5 md:p-6. Consistent gaps; never cram elements together and never leave huge random empty gaps.
- Typography: body text minimum 16px, line-height 1.6; headings use a clear scale (h1 text-4xl md:text-6xl, h2 text-3xl md:text-4xl, h3 text-xl). Form inputs must be at least 16px on mobile. Max line length about 65 characters for paragraphs.
- Fonts: headings in Fraunces, body/UI in DM Sans, installed locally via @fontsource-variable/fraunces and @fontsource-variable/dm-sans (no Inter, no Roboto, no Arial). Configure them in the Tailwind theme as font-heading and font-body.
- Touch targets at least 44px high on mobile. Visible focus states. Good color contrast using the brand palette only: charcoal #2D2D2D, ivory #F8F5F2, white #FFFFFF, softgray #EAE7E4, darkgray #555555.
- Tables must become stacked cards on mobile. Sidebars become a slide-over drawer on mobile.
- Every data screen must have loading (skeleton), empty and error states.
- It must NOT look AI-generated or like a template: no gradient backgrounds or gradient text, no purple/blue neon, no glassmorphism, no emojis in the UI, no generic sparkle icons, no meaningless decorative blobs, no lorem ipsum or placeholder copy, no "Welcome to the future" style filler text. Write specific, honest copy about schools, teachers and emotional learning. Use Lucide icons at a consistent size and stroke width, only where they add meaning.
- Keep a calm, professional, trustworthy tone suitable for school administrators.

## Engineering Rules

- TypeScript strict, no any, no unused code. Reusable components in src/components/ui. Data access only through src/services.
- Never put secrets in frontend code. Only VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY may be used in the frontend.
- Always run `npm run build` at the end and fix all errors.
