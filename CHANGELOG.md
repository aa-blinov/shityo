# Changelog

All notable changes to Shityo are recorded here. Dates use the release date.

## [Unreleased]

## [0.3.0] - 2026-12-12

### Added

- Full English localization of the remaining Russian surfaces: the pattern
  glossary (64 terms with definitions and sources, `glossary.en.json`),
  block-passport check titles, sources, methods and notes, seam edge labels
  and piece names in the editor readout. The default locale now follows the
  browser language when no preference is saved.
- English screenshots in `docs/screenshots/` (editor, home, clients, guide,
  block passports, sign-in) with a reproducible `npm run screenshots`
  script that also audits visible text for leftover Russian.
- Coded API errors: `detail` carries `{code, message, params}` and the
  frontend translates by `error.<code>` dictionary keys, so backend error
  texts (auth, records, drafts) render in the selected UI language.
- GitHub Pages landing page in English (`site/`, workflow `pages.yml`),
  also set as the repository homepage.
- Dependency refresh merged from Dependabot, including the SvelteKit 3 /
  Vite 8 / Tailwind CSS 4 migration (kit config in `vite.config.ts`,
  `$lib` kept as an explicit alias, env via `src/env.ts`), Python
  dependencies with Ruff 0.17, and updated GitHub Actions.

## [0.2.0] - 2026-12-12

### Added

- Production Docker deployment: backend and frontend images plus
  `docker-compose.prod.yml` with authenticated MongoDB, internal-only
  backend, healthchecks and log rotation.
- Database readiness endpoint `GET /api/health/ready` (503 when MongoDB is
  down); `/api/health` stays a plain liveness probe.
- `SHITYO_DISABLE_DOCS=1` hides the FastAPI docs and OpenAPI schema; prod
  compose sets it together with secure session cookies.
- Security headers (`X-Content-Type-Options`, `Referrer-Policy`) on API and
  frontend responses.
- Bootstrap and local launcher scripts for a fresh checkout.
- Wrapper for the pinned house-style checker in local development.
- Public repository infrastructure, locked dependencies and golden-repo checks.

### Fixed

- 3D preview on knitwear: free edges follow their seam chains, so necklines
  and hems no longer lay down in stair-steps or diagonal folds (ADR-030).
- The production frontend proxy only forwards `/api` and `/api/...`, times
  out a hung backend after 120 s, and drains connections on SIGTERM/SIGINT.
- CI browser tests use the runner's Python instead of a missing virtualenv.
- Dependabot now targets the actual frontend and e2e npm projects.

## [0.1.0] - 2026-11-04

### Added

- Four deterministic garment blocks with contour validation.
- 2D construction edits, seam comparison and approximate 3D visualization.
- Full-scale PDF layouts, calibration sheets and assembly maps.
- Browser-local named designs, undo/redo and validated JSON transfer.
- An attributed catalog of 85 patterns from three external publishers.
