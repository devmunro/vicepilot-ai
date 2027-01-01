# Privacy and threat model

## Default
No accounts, analytics, third-party script, or map telemetry. Manual progress and captures reside in device localStorage; exporting progress omits screenshots. Anyone with access to the same browser profile may see local data. Clearing site data removes local progress, so export backups first. Users can delete captures and custom objectives.

## Trust boundaries
The community dataset, browser input, images, imported backups and model output are untrusted. Schema validation constrains imported objects and known IDs; escaped DOM rendering avoids injecting user/model strings as HTML. The capture upload accepts bounded raster formats after browser decode; the API also checks declared MIME and signatures. This is not an image malware scanner.

The server uses security headers, same-origin JSON validation, environment-only provider secrets, HTTPS or loopback HTTP, fixed provider hostname (not controlled by request), no redirects, no error body leakage, request size bounds, concurrency limit and timeout. The model has no tools or state mutation APIs. The prompt asks it to stay within supplied sources, but cannot guarantee accurate or spoiler-free output.

## Opt-in
Enabling model mode alone sends nothing. Each submitted request asks for explicit approval. Only the current question, resolved context and explicitly chosen image are sent. Provider retention, costs and privacy depend on the chosen provider; review before proceeding. Local vision can be used where supported. No real provider was called during development.

## Deployment assumptions
Sample backend is loopback development software, not a multi-tenant internet service. Do not expose provider endpoints to an untrusted network. If hosting publicly, publish the static folder, which has no secrets or backend; before exposing optional AI, require TLS, authentication, per-user authorisation/quotas, logs with sensitive fields redacted, rate limits, allow-listed providers, reverse-proxy validation and abuse monitoring. No assurance is made about a real provider's outputs.
