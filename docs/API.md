# API (optional local model server)

Static hosts serve `public/` only. No server routes are needed for offline retrieval.

| Method | Path | Response |
|---|---|---|
| GET | /api/status | `{"configured":false,"vision":false}` |
| POST | /api/guide | `{"text":"...","mode":"model-interpretation"}` |

POST requires same-origin JSON, explicit `consent: true`, boolean `spoiler`, a question of at most 500 characters, and a bounded source-context object:

```json
{
  "question": "Where is the nearest station?",
  "context": {
    "title": "Closest unvisited matches",
    "body": "Community map references",
    "steps": [],
    "places": ["Port Gellhorn Train Station"]
  },
  "image": null,
  "consent": true,
  "spoiler": true
}
```

Image must be a JPEG, PNG or WebP data URL; optional, vision config must be enabled, MIME/signature validated and bounded. Full body limit 2.2 MB. Context title/description and lists are limited by `validateRequest`. Maximum two requests concurrently; timeout 30 s. Provider endpoint and model are controlled by server environment, which accepts HTTPS or loopback HTTP.

Errors are JSON with only a generic `error` string. 400 invalid data, 403 missing same-origin or JSON, 405 method, 413 oversized declared body, 429 busy, 502 unavailable model, 503 disabled. Unknown static paths return 404. The browser gracefully restores the offline result on model failure. No external model was used by the regression tests; mock responses exercise the contract.
