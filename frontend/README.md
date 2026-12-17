# LedgerFlow frontend

Use Node 24 (verified with 24.18.0). From this directory run `npm ci` on a fresh checkout, then `npm run dev`. Vite forwards relative `/api/v1` requests to http://localhost:8080 unchanged. The shell makes no API calls.

Open `/` for the entry page or `/b/00000000-0000-4000-8000-000000000001/dashboard` to inspect navigation. The path only selects a layout. No session, membership check, business data or commands exist here. Language defaults to en-GB and lasts until reload. Profile persistence and route guards belong to later slices.

## Boundaries

- `src/app` composes providers, routing and navigation.
- Add each feature under `src/features/<feature>` with its own routes, forms, components and query hooks. Verify access before rendering protected content and scope query keys by business and filters.
- `src/shared` holds independent theme and locale utilities. Keep shared code independent of features.

## Local checks

- `npm run lint`, `npm run format:check`, `npm run typecheck` and `npm run build`. Use `npm run format` to apply Prettier.
- `npm run test -- --run` runs jsdom tests separately.
- `npm run storybook` opens the component explorer. Inspect Application/AppShell at 320, 768, 1024 and 1440 px. Check Escape, Tab, Enter and focus after navigation.
- With Playwright Chromium available, run `npx storybook tools test run --changed`, `npx storybook tools test run`, `npx vitest --project storybook run` and `npm run build-storybook`.
