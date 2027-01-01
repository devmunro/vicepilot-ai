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
