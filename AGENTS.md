# AGENTS.md

## Cursor Cloud specific instructions

### Product overview

DIGI Studio Ops (`digi-studio-ops`) is a single-page React operational management app for PT. Digi Kreasi Nusantara. Data is stored in browser `localStorage` with seeded demo data. An optional PHP/MySQL API exists under `public/api/` but is not required for core development.

### Required services

| Service | Command | Notes |
|---------|---------|-------|
| Vite dev server | `npm run dev` | Default `http://localhost:5173`. Use `--host 0.0.0.0` when accessing from outside the VM. |

No Docker, database, or PHP server is needed for standard feature development.

### Standard commands

See `package.json` scripts and `README.md`:

- **Install:** `npm ci` (or `npm install`)
- **Dev:** `npm run dev`
- **Build:** `npm run build` → output in `dist/`
- **Preview production build:** `npm run preview`
- **Typecheck:** `npx tsc --noEmit` (no dedicated lint/test scripts in this repo)

### Node version

Requires **Node.js 22.x** (`engines` in `package.json`).

### Demo login

Use `superadmin@ops.id` / `superadmin` (pre-filled on the login page). Other demo accounts are listed on the login screen.

### Optional MySQL/PHP stack

`public/api/*.php` is **not executed** by the Vite dev server (served as static files). To test MySQL connectivity from Settings, run a separate PHP server, e.g. `php -S localhost:8080 -t public`, and configure `public/api/config.php`.

### Gotchas

- `node_modules` committed or copied from Windows may include wrong native binaries (`lightningcss-win32-*`). Run `rm -rf node_modules && npm ci` on Linux if build fails.
- There is no ESLint, Prettier, or automated test suite configured at the project root.
