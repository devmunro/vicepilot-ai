# VicePilot AI
**A console-first, independent GTA VI map and progress companion.**  
PS5 · Xbox Series X|S · Mobile second screen · Local-first

Keep playing on your console while your phone or laptop handles the checklist. VicePilot combines a licensed interactive community map, source-backed guidance, a manually tracked route and a private capture journal. No account, no mod, no automatic console access.

> v0.1.0 — functional MVP. Independent community project; not associated with Rockstar Games. Community map coverage and third-party guides may be incomplete; verify achievements in-game.

## Features

- **Explore Leonida:** 3,164 named places, 2,011 bundled map tiles, category filters, text search, pan, pinch zoom, accessible result list.
- **Get unstuck:** six concise sourced challenge guides, five spoiler-safe. Search the catalogue or ask for the nearest matching location after manually setting your current position. Unknown requests are explicitly unsupported.
- **Plan a session:** add up to 30 mapped stops and order them by nearest-first Euclidean distance. The displayed path is an itinerary, not turn-by-turn road navigation.
- **Track accomplishments:** mark visited locations, maintain challenge counters, create personal objectives, export and import a JSON backup.
- **Review captures:** import up to three screenshots from the console's own sharing workflow. Images remain local unless selected and explicitly approved for an optional vision-capable provider.
- **Optional AI:** the default offline retrieval engine needs no credentials. Connect an OpenAI-compatible text or vision model on a trusted local server for an interpretation of the same source context. The model cannot change progress or invent authoritative map markers.

## Quick start

Requires Node.js 20+; the core app has zero runtime dependencies.

```sh
git clone https://github.com/devmunro/vicepilot-ai.git
cd vicepilot-ai
npm start
# Open http://127.0.0.1:4317
```

No installation is needed beyond Node. The clone URL is the intended repository; if working from the release archive, extract it and run the same command.

For a phone, deploy the `public/` folder to a static HTTPS host (the offline mode requires no backend). Alternatively, on a trusted LAN, serve with `VP_HOST=0.0.0.0 npm start`, then visit the development computer's LAN IP on port 4317. Ensure provider credentials are unset when exposing it to the LAN. Never expose the sample model server publicly without authentication, TLS, and rate limiting.

### Try a session

1. Choose PS5 or Xbox Series X|S and filter Transport.
2. Ask "Rail Tour" in the guide; inspect linked boarding references.
3. Select a location and choose **Set position**.
4. Ask "Where is the nearest train station?" and add results to the route.
5. Mark stops visited, then increment challenge counters only after confirming the game registered the activity.
6. Export progress from Track; this excludes screenshot bytes.

### Model setup (optional)

Copy `.env.example` to `.env` and set a model and its full OpenAI-compatible chat-completions URL. HTTPS or loopback HTTP are supported. Do not commit credentials. Start with:

```sh
node --env-file=.env server.mjs
```

The Guide tab enables a model switch when the server is configured. You must explicitly approve every model request. A screenshot is sent only after explicitly selecting the capture and confirming the request; enabling `VP_AI_VISION=true` is the developer's declaration that the model supports vision. Actual provider compatibility varies. **No model calls, key or paid service are bundled.** The default retrieval guide is not a generative model.

## Engineering

```
public/
  index.html             semantic application shell
  styles/app.css         responsive tokens and layout
  src/domain.js          pure search, route and progress logic
  src/map.js             tile renderer + pointer/keyboard interaction
  src/app.js             view composition and local state actions
  data/                  transformed, versioned place/tiles manifests
  tiles/                 local licensed tile snapshot
server.mjs               bounded optional AI proxy + static server
scripts/                 deterministic dataset import and browser smoke test
tests/                   node:test unit and API contracts
docs/                    architecture, APIs, security, decisions and sources
```

- [Architecture and data flow](docs/ARCHITECTURE.md)
- [API contract](docs/API.md)
- [Security and privacy](docs/SECURITY.md)
- [Testing and deployment](docs/OPERATIONS.md)
- [Architecture decisions](docs/adr/0001-local-first.md)
- [Sources and attribution](docs/SOURCES.md)

```sh
npm test
npm run check
# Optional Chromium UI regression (Python + Playwright)
python scripts/smoke-ui.py
```

## Data credits

The bundled map and landmarks are **GTA VI Map Tiles and GTA VI Landmarks Data by GTADB.ORG, CC BY 4.0**, pinned to upstream commit `2bee6faca036aea7dfc95e73bdd91b4d0276148e`. Tiles are renamed but not visually modified; landmarks are filtered and categorised. See [source credit](https://map.gtadb.org), [licence](public/tiles/LICENSE-DATA.txt), and [provenance](docs/SOURCES.md). Guide facts are concise original paraphrases with source links. No proprietary game assets or official logos are bundled.

## Limitations / roadmap

- No official completion catalogue, live console progress, live GPS, cloud sync, road routing, online multiplayer helpers or game automation.
- Map detail is capped at native zoom 4. More data can be imported after verifying source permission and accuracy.
- Counters are manual; a county-based challenge requires the user to confirm each county in-game. Community place visits do not count toward official 100%.
- Offline guide uses lexical retrieval; unsupported requests remain unsupported. A language model is optional, fallible and unverified.
- Future: richer independently verified, licensed challenge coordinates; opt-in local semantic indexing; accessible touch detail sheet refinements; offline installability and larger IndexedDB capture storage.

### Map-first update

Full-viewport map, collapsible multi-select layer controls, layer found counts, show-only filters, and activity icons. 3,164 original landmark reports plus 10,235 additional Open GTA 6 Map community reports (not guaranteed unique official objectives). Golf Pro isolates King Gator and Frontier; Mini Golf shows all three courses. WAiNK, bags/stashes, hunting, cards, drone trials and other layers are available. Data is attributed and adapted from [Open GTA 6 Map](https://github.com/fbritoferreira/gta6) under CC BY 4.0. See [sources](docs/SOURCES.md) for limitations and conversion. No additional tile archive, paid build or automatic model requests.

The tracker now indexes all 80 in-game challenges in eight groups, and a separate mapped 100% checklist. Natural-language commands such as Show me all bags, Show WAiNK locations, or Show all mini golf switch the actual map layers. Photo references load only for the selected pin; image files are not stored in this repository.

## V5: voice-first map (private Gemini optional)

The initial map displays all mapped markers, clustered at wide zoom; click a cluster to zoom in. Open Layers or speak a category name to show only that category. “Hide all markers” clears markers; “Show all markers” restores them. “Stunt jumps” selects all 130 game-file source reports, excluding other stunt categories and avoiding 38 unmatched alternative reports in the broader community layer. Counts are not official achievement requirements. Type a command or tap the microphone in supported browsers. Tap the microphone to begin browser speech recognition; the microphone tap is an opt-in and may trigger a browser permission dialog. Interim words appear in the editable command field as you speak. Tap again to stop, correct the text, then explicitly press Send. Speech never sends a command automatically. The browser speech provider may process your audio; VicePilot does not store it. Unsupported or denied speech falls back to typing or the phone keyboard microphone.

Examples: "show all markers", "hide all markers", "show gas stations", "next meditation spot", "find the Kingfisher", "mark meditation A", "unmark meditation A", "mark all Kenton relics" (confirmed), "undo". Pin labels identify records in the current data snapshot; source identity is the stored stable ID. Ambiguous names display matching locations and never automatically change progress. The route remains manual; there is no GPS or console integration. Progress is held in this browser and can be backed up.

The static GitHub Pages preview uses offline parsing only. Browser speech recognition may be online even without Gemini. For a private local Gemini server, create a new restricted API key, verify AI Studio Free tier billing is disabled, then privately populate the ignored .env from .env.example. Set VP_GEMINI_FREE_ONLY=true and run node --env-file=.env server.mjs. Keep the server loopback-only; never expose a shared public endpoint using your key. For mobile access on another device, authenticated private HTTPS access with a server-side secret and strict quota policy would be needed (not part of this static release). No key belongs in Pages assets, source control, localStorage or URL parameters. See https://aistudio.google.com/docs/pricing for current free eligibility; quotas can change. Free tier inputs may be used by Google to improve products. Explicit opt-in sends only the fictional game command and bounded matching location/layer descriptions. The model selects known IDs for navigation only, not progress changes. The server caps 4 requests/minute and 15/rolling 24 hr, one in-flight, no retries. If quota/auth/model is unavailable the offline map remains usable. Model responses and request shape have mocked tests; live Gemini is not verified until the private key is configured.

### Additional data

scripts/import-gta6help.py imports selected factual community markers from [GTA6Help](https://gta6help.com/map/data/) under CC BY 4.0, adapted with stable source IDs, category mapping, and conservative 18 metre same-layer matching, or a unique exact name within 200 m (source coordinates retained for comparison). It retains existing progress IDs for overlays and preserves source URLs and source verification labels. Source photo links are external (not copied). The open community map is not official and reports may be incomplete, duplicated across sources or differ from achievement totals. Existing Open GTA 6 Map / GTADB credits apply; Jean Ropke and GTA Base are UX/guide references only, not copied source code or media. Refresh from the same input only after reviewing changes and IDs. The local JSON catalogue is dependency-free and read-only; progress and model actions are separate. SQL can be introduced when authenticated cross-device sync is required; it is unnecessary for single-user offline markers.

## Private mobile deployment and map layout

See [VERCEL.md](VERCEL.md) for a production-only private Vercel Gemini backend. A collapsible vertical icon rail leaves the map dominant; marker rendering uses spatial buckets, and repeated filters are cached. GitHub Pages remains browser-speech and local-command only.

### Voice roadmap

The current browser supports editable live speech transcripts, explicit send, common speech variations, category aliases, directional extrema, manual-position distance, contextual “another one”, completion correction and undo, source links and guide search. An unmatched request stays explicit; a named navigation request may use Gemini only after private setup and consent. Further priorities: validate live Gemini against real spoken mobile queries; add a larger misrecognition regression corpus and synonyms; improve contextual follow-up and disambiguation; verify map framing on real devices; and expand concise verified guides, video links, and accessible icon categories without inventing locations or achievement requirements.

### Reference-map icon atlas

VicePilot uses the actual community-drawn [Open GTA 6 Map pin sprite](https://gta6.fbritoferreira.com/mobile/sprite@2x.png), not Rockstar's proprietary icons. The original atlas is CC BY 4.0 and is stored as a visually identical lossless WebP to save transfer/storage. Same pin glyphs are used in rail and map canvas; broad unknown categories fall back to the project's documented open-source Lucide icons. See [atlas attribution](public/assets/pins/LICENSE.txt) and [Lucide license](public/assets/pins/LUCIDE-LICENSE.txt).

### Map roadmap

Follow-on work: enrich the verified spoiler-safe 100% checklist; add licensed/source-linked location photos; district/county filtering; smarter routes through unfinished objectives; verified spawn chapter/time context where known; preserve stable location IDs; improve backup/import resilience; keep canvas and clustering fast on older phones; prepare a versioned catalogue for future Online coverage. Do not assume unverified game requirements or spawn conditions.

### County focus and contextual voice

Select one of five counties or say “show collectibles in Kelly County”. The map fits its sourced county outline and dims outside; filtering, search, selection and voice navigation stay in that county until cancelled. Clear restores the previous map camera and layer selection. The community boundary data is [GTADB gtageolib](https://github.com/rolux/gtageolib), CC BY 4.0: 857 administrative pieces dissolved along shared edges into exact supplied boundary rings, not Rockstar official survey lines. No guessed geometry or large geographic download is included. Some offshore reports are outside all counties.

“Show the petrol station next to Chapter 2 motel” resolves the Starlet Motel source landmark, then finds the nearest mapped petrol station; the selected pin offers up to three nearby unvisited records within 250 m. Distances are straight-line, not roads. “Mark Golf Pro complete”, “I've done Rail Tour”, “mark 2 Rail Tour”, “unmark Rail Tour” use bounded native challenge counters independently of map pin progress; a multi-challenge change requires confirmation and voice undo supports either type. Recording remains explicit Send, and the editable voice input rotates examples while idle.

### Map and checklist refinement

The challenge checklist and guide now share reference-map pictograms, concise progress labels and accessible completion controls. The eye-off spoiler toggle means spoilers are hidden; eye-on enables hints, with fixed toolbar size. Quick Show All / Hide All icons reset the global map without deleting progress. The left rail includes common activities and location categories and scrolls independently. “Zoom into Vice City” or “Zoom into Port Gellhorn” fits the exact supplied GTADB area extents (111 named areas, CC BY 4.0), not invented coordinates. The player pin is a manually set fictional position: tap Set position and the map, or drag the existing pin; it is never live console positioning. Future: map view history, favourites, improved named district labels, shareable pin links and broader next-unfinished workflows.

Gemini status is deliberately inside Map layers. Until the server confirms the private provider is available, it shows “Gemini not connected”. If connected, successful request usage is counted in the current tab only; it is not Google project quota. See Google AI Studio for actual limits. The server limits 4 per minute and 15 per 24 hours per warm server instance, and never enables billing.

### Compact map controls and progress

The map-first layout uses Mobbin's general filter-chip and map-card patterns as inspiration, not copied designs. Five county wordmarks use the actual GTADB-sourced county names and community boundaries with original typography; official Rockstar county logos are not claimed. Inactive counties are muted and the selected county is highlighted. Quick markers are a fixed two-column palette with global show/hide controls (a wider compact arrangement on very short screens), no scrolling rail. “Another nearby” stays with the last grounded category/location; “near me” refers to your manual position. The progress summary distinguishes completed and remaining goals and the percentage of the selected checklist, not GTA's official overall percentage. Location cards show the nearest sourced landmark and fictional straight-line direction from a manual pin when available. Exact ancestor tile crops provide progressive rendering, visible marker clusters cache at unchanged camera, and overlapping max-zoom markers retain IDs for explicit selection.
