# Kinaraid — Architecture

## Application
- Next.js App Router with TypeScript, deployed on Vercel.
- Server Components by default; Client Components only for interactive controls.
- Tailwind CSS for styling and Lucide for icons.
- Route handlers for server-side integrations and provider adapters.

## Backend
- Supabase Auth for account identity and sessions.
- Supabase Postgres for household, preferences, food catalog, decisions, plans, and spending.
- Row Level Security on every exposed table.
- Supabase Storage only when a genuine upload use case exists.

## Trust boundaries
- Browser receives only the Supabase publishable key.
- Secret/service-role keys remain server-side and are never exposed in NEXT_PUBLIC variables.
- AI receives narrowly scoped tools and validated structured input; it never receives arbitrary SQL access.
- Restaurant providers are isolated behind adapters and must return source and freshness metadata.

## Performance and cost
- Prefer SQL filtering and deterministic ranking for recommendations; call AI only when language understanding or explanation is useful.
- Cache public food catalog data; never cache private household or user-specific responses publicly.
- Paginate history and plans; avoid unnecessary realtime subscriptions.
- Keep external provider calls server-side and rate-limited.

## Environments
- Local: `.env.local`
- Preview: Vercel Preview environment variables
- Production: Vercel Production environment variables
- `.env.example` contains names only, never secrets.
