# Knit Companion

A mobile knitting organizer for saving patterns, managing yarn inventory, and tracking projects from cast-on to finished.

## Run & Operate

- `pnpm --filter @workspace/api-server run dev` — run the API server (port 5000)
- `pnpm --filter @workspace/mobile run dev` — run the Android/iOS Expo preview
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- Clerk sign-in is provisioned through Replit Auth; the mobile build receives its publishable key from managed environment configuration.

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- API: Express 5
- DB: PostgreSQL + Drizzle ORM
- Validation: Zod (`zod/v4`), `drizzle-zod`
- API codegen: Orval (from OpenAPI spec)
- Build: esbuild (CJS bundle)

## Where things live

- `artifacts/mobile/app/` — Expo Router screens and tab navigation
- `artifacts/mobile/context/app-data.tsx` — per-account local patterns, yarn, and project data
- `artifacts/mobile/constants/colors.ts` — shared light/dark knitting palette
- `artifacts/api-server/src/middlewares/clerkProxyMiddleware.ts` — production Clerk Frontend API proxy
- `lib/api-spec/openapi.yaml` — API contract source of truth

## Architecture decisions

- Clerk owns account creation, unique usernames, password recovery, and social sign-in.
- Patterns, yarn, and project records are saved in AsyncStorage under the signed-in Clerk user ID; they are currently device-local.
- PDF patterns are copied into the app's document directory. Ravelry patterns are stored as secure links and opened externally.
- Projects require one saved pattern and one inventory yarn when created; removing a linked item unlinks it without deleting the project.

## Product

Users can add and remove PDF or Ravelry patterns, keep a yarn stash linked to patterns, and track knitting projects through New, In progress, On hold, and Finished.

## User preferences

_Populate as you build — explicit user instructions worth remembering across sessions._

## Gotchas

_Populate as you build — sharp edges, "always run X before Y" rules._

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
