# Workspace

## Overview

This workspace is a pnpm monorepo. The active user-facing product is the `dress-dashboard` React/Vite app, branded as Atelier, served at `/`.

## Dress Dashboard

- Frontend-only boutique dashboard demo.
- Uses fixed in-browser dummy data in `artifacts/dress-dashboard/src/lib/dummyApi.ts`.
- No backend or database is required for the demo; old API/server code remains only as future reference.
- Demo users:
  - CMS admin: `cms@demo.com` / `password123`
  - Store admin: `store@demo.com` / `password123`
- CMS admin sees global analytics and can manage all stores.
- Store admin is scoped to their own `storeId` and sees only that store's analytics, categories, and products.
- Auth state is persisted with Zustand in browser localStorage.

## Current Workflows

- `artifacts/dress-dashboard: web` runs the dashboard preview.
- `artifacts/mockup-sandbox: Component Preview Server` is available for design previews.

## Notes

- The API artifact service registration has been disabled so the project runs as frontend-only.
- Dummy data is stored in browser localStorage under `atelier-dummy-data`.
