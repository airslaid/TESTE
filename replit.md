# Workspace

## Overview

pnpm workspace monorepo using TypeScript. Each package manages its own dependencies.

## Stack

- **Monorepo tool**: pnpm workspaces
- **Node.js version**: 24
- **Package manager**: pnpm
- **TypeScript version**: 5.9
- **API framework**: Express 5
- **Database**: PostgreSQL + Drizzle ORM
- **Validation**: Zod (`zod/v4`), `drizzle-zod`
- **API codegen**: Orval (from OpenAPI spec)
- **Build**: esbuild (CJS bundle)

## Artifacts

### Pedidos ERP Mega (`artifacts/pedidos-erp`)
- **Preview path**: `/`
- **Purpose**: Web app to list and view sales orders from Mega ERP via API
- **Frontend**: React + Vite with TailwindCSS and shadcn/ui
- **Pages**:
  - `/` — Dashboard with order list, filters, and summary stats
  - `/pedidos/:numeroPedido` — Individual order detail page

### API Server (`artifacts/api-server`)
- **Preview path**: `/api`
- **Purpose**: Backend proxy that authenticates with Mega ERP and forwards requests
- **Key routes**:
  - `GET /api/pedidos` — List orders with pagination/filters
  - `GET /api/pedidos/stats/resumo` — Summary stats by status
  - `GET /api/pedidos/:numeroPedido` — Single order detail

## Mega ERP Integration

- **Base URL**: `https://rest.megaerp.online`
- **Auth endpoint**: `POST /api/auth/autenticar` (TenantId in header)
- **Orders endpoint**: `GET /api/vendas/v1/pedidos`
- **Credentials stored in env vars**: `MEGA_TENANT_ID`, `MEGA_USERNAME`, `MEGA_PASSWORD`, `MEGA_BASE_URL`

> **Important**: The user "API.MEGA.AIRSLAID" must have the **"Usuário de APIs"** flag enabled in Mega ERP Cadastro de Usuário for authentication to work.

## Key Commands

- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- `pnpm --filter @workspace/api-server run dev` — run API server locally

See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details.
