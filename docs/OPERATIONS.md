# Testing and operations

## Verification
Use Node 20 or newer, `npm test` for domain/data and API tests, and `npm run check` for JS parsing. Run the optional end-to-end suite using Python Playwright and Chromium:

```sh
python -m pip install playwright
python -m playwright install chromium
CHROMIUM=/path/to/chrome python scripts/smoke-ui.py
```

The isolated smoke test starts the app on an ephemeral development port, verifies desktop data load, guide, map selection, position, itinerary, completion, export and persistence; mobile checks width and a guide flow. It captures screenshots for visual QA. No external sites, model calls or console interaction are required. The test covers the browser workflow, not actual PS5/Xbox hardware or real production AI.

## Deployment

- Static: publish `public/` only. Relative URLs make the app usable below a GitHub Pages repository prefix. The optional API probe fails safely in static mode. Set repository Pages source to GitHub Actions, then run the manual Pages workflow. HTTPS recommended.
- Local: `npm start` on 127.0.0.1:4317. For development reload use `npm run dev`.
- AI server: keep it local or place behind an authenticated TLS reverse proxy with proper quotas; see [security](SECURITY.md).

## Data updates

Inspect upstream changes and licensing before regenerating. Sparse checkout from the exact upstream commit; see script usage and [source provenance](SOURCES.md). Review data differences, run the invariant tests, and confirm source anchors. Tile count is pinned in a test intentionally; update it with the snapshot only after review.

## Release checklist
- No secret files, captures, user progress or private records.
- Confirm licence notice, source commit, credits and map assets.
- Unit/API checks, UI smoke, mobile layout inspection.
- Update version and change notes; archive git history and static artefact.
- Deploy only authorised destinations; verify production entry URL and offline fallback after deployment.
