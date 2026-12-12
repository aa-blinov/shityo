# Screenshots

English UI (locale `en`), demo data only: a fictional atelier, client and
measurements, no real client data and no external publisher photography.

- `editor.png` — the pattern editor with a saved tee order
- `home.png` — orders in progress and the block catalogue
- `clients.png` — the client registry
- `guide.png` — the pattern guide and glossary
- `blocks.png` — block passports with seam and reference checks
- `login.png` — sign-in

Regenerate after a UI change:

```bash
docker compose up -d mongo
npm run build --prefix frontend
npm run screenshots --prefix e2e
```

The script starts its own backend and built frontend (ports
`SCREENSHOT_API_PORT` / `SCREENSHOT_UI_PORT`), registers a demo atelier via
the API, and prints any Cyrillic lines left in the visible text per page.
Browser test screenshots are generated under e2e/test-results and are not
committed.
