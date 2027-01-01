# Private mobile AI deployment

The public GitHub Pages map remains offline-command only. The separate Vercel deployment is for your personal, noncommercial mobile use.

1. Import devmunro/vicepilot-ai into a personal **Hobby** project. Framework: **Other**, root directory default, output directory **public**, build command blank. Do not upgrade or enable billing. The repository includes vercel.json and zero-dependency Node /api functions.
2. In Settings > Deployment Protection, choose **Vercel Authentication / All Deployments**. Remove any public exceptions, shareable links, and unnecessary access. Check production and preview URLs in an incognito or signed-out browser: neither may allow unauthenticated access. Keep this enabled.
3. In AI Studio, confirm the new Gemini project is **Free tier**, billing is disabled, and the listed free models are available. Rotate any key previously pasted in a chat. Do not enable billing, search or grounding tools.
4. In Vercel Settings > Environment Variables, add the following to **Production only**, not Preview or Development. Keep secret values in Vercel's Secret type. Do not paste them into Git, a URL, browser developer tools, or chat.

| Key | Value |
|---|---|
| GEMINI_API_KEY | Secret: new Gemini API key |
| VP_ACCESS_TOKEN | Secret: unique randomly generated token, at least 32 characters (letters, numbers, _ + . / ! $ % -, preferably random 48-character alphanumeric). Keep in password manager. Must differ from Gemini API key. |
| VP_GEMINI_FREE_ONLY | true |
| VP_VERCEL_PROTECTED | true **only after signed-out test of All Deployments** |
| VP_PUBLIC_ORIGIN | Exact canonical HTTPS production origin, e.g. https://YOUR-PROJECT.vercel.app (no trailing slash) |

Ensure automatic Vercel System Environment Variables are enabled: VERCEL=1, VERCEL_ENV=production. Preview/local runtimes fail closed. Environment variables apply to a new deployment; redeploy **once** after all values are set.

5. On your mobile, open the canonical Vercel URL and sign in with Vercel. The canonical map checks the private status first and redirects a locked device to **/api/unlock**. Enter your separate private access token, never the Gemini key. It is checked in constant time and replaced with an HttpOnly, Secure, SameSite=Strict, HMAC-signed cookie valid for seven days. After successful unlock the page redirects to the normal map. Open /api/unlock later to lock the device or reauthenticate. Rotating the access token and redeploying invalidates all older cookies.
6. Check /api/status on that origin. Before unlocking it shows gemini:false; after unlocking, gemini:true. No secret is returned. Use voice/text and explicitly Send. Offline matches are handled locally first, preserving the quota. Only unresolved queries with retrieved candidates use Gemini after your explicit consent.

## Security and cost boundaries

- All Deployments/Vercel Authentication is an external prerequisite; the operator confirms it before setting the flag. The API separately requires the HMAC-signed session regardless of the protection setting. No user-supplied Vercel identity or forwarded headers are trusted.
- The Gemini endpoint checks canonical origin, exact method, content type, a 100 KB streaming body limit, explicit consent, known candidate shape and model result IDs. Model responses cannot change progress. Fixed free-tier model allowlist: Gemini 4 Hydrogen, then Gemini 3.8 Flash, then Gemini 3.5 Flash-Lite. Only an upstream 429 can trigger one fallback per command. A model cooldown honors Retry-After (minimum one minute); every attempt counts toward the same caps. Low/minimal thinking, 1,024 output-token cap, strict JSON output; no search/grounding tools, paid features or audio uploads. Google free-tier project billing must remain disabled. [Official model pricing](https://aistudio.google.com/docs/pricing).
- In-memory cap is 4 requests per minute, 15 per rolling 24 hours and 1 in-flight per warm serverless instance. Serverless instances can scale/restart, so this is **not a durable project-wide cap**; the billing-disabled Google free-tier quota is the hard provider boundary. A separate free WAF rate-limit rule matching /api/voice can further limit abuse without adding infrastructure. Enable it only if the dashboard confirms no charges. No external database or paid service added.
- If the API is unconfigured, unlocked session absent, cross-origin, preview, or upstream quota exhausted, offline commands still work. Vercel API routes are intentionally not deployed to GitHub Pages.
- Static GitHub Pages never redirects to unlock because it has no protected API; the public Pages release remains independent. Do not trigger a needless Pages rebuild.
