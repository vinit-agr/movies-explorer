# Repository Guidelines

## Project Structure & Module Organization
- `src/app/` holds Next.js App Router routes, including `(auth)` and `(dashboard)` segments plus API routes under `src/app/api/`.
- `src/components/` contains UI and feature components, grouped by domain (e.g., `discovery/`, `movie/`, `providers/`, `ui/`).
- `src/lib/` provides shared utilities (e.g., `utils.ts`, `stripe.ts`), and `src/types/` stores shared TypeScript types.
- `convex/` contains the backend schema and server actions/queries (e.g., `schema.ts`, `tmdb.ts`, `favorites.ts`).
- `public/` is for static assets.

## Build, Test, and Development Commands
- `pnpm dev` starts the Next.js dev server at `http://localhost:3000`.
- `pnpm convex dev` runs the Convex dev server; keep this running in a separate terminal during development.
- `pnpm build` creates a production build.
- `pnpm start` serves the production build locally.
- `pnpm lint` runs ESLint via Next.js.

## Coding Style & Naming Conventions
- TypeScript + React components are in `.tsx`; keep components named in PascalCase and files in kebab-case (e.g., `movie-card.tsx`).
- Hooks live in `src/hooks/` and follow the `use-*.ts` naming pattern.
- Convex functions are organized by domain (e.g., `favorites.ts`, `watchlist.ts`); keep names descriptive and aligned with the schema in `convex/schema.ts`.
- Follow existing formatting and Tailwind utility patterns in `src/app/globals.css` and component files; run `pnpm lint` before submitting.

## Testing Guidelines
No dedicated test runner is configured yet. Use `pnpm lint` for baseline checks, and prefer adding tests alongside new logic if introducing a framework later (e.g., place tests near `src/` modules with a clear naming convention like `*.test.ts`).

## Commit & Pull Request Guidelines
- Recent commit messages are short, descriptive sentences (no strict convention). Use clear, action-oriented phrasing (e.g., "Fix TypeScript type errors for deployment").
- PRs should include: a concise summary, any relevant screenshots for UI changes, and links to related issues or tasks if available.
- If you touch Convex or auth/webhook flows, note any required env vars or setup steps in the PR description.

## Configuration Notes
- Environment variables live in `.env.local` (see `README.md` for required keys).
- For architecture context, consult `CLAUDE.md` for the current data flow and backend layout.
