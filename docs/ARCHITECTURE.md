# Architecture

## System context

The console runs the game independently. The user manually selects places, imports captures and tracks progress in a browser. Neither console nor game is connected to VicePilot. The default system can run with zero external requests after the initial application and map assets load.

```mermaid
flowchart LR
  Console[PS5 / Xbox] -->|player reads screen manually| Player
  Player --> UI[Responsive browser UI]
  UI --> Domain[Pure domain logic]
  UI --> Map[Canvas tile renderer]
  Domain --> Data[Versioned community snapshot]
  Map --> Tiles[Local JPEG tile pyramid]
  UI --> State[(Device localStorage)]
  UI -->|explicit request consent| API[Optional local Node proxy]
  API -->|selected source context only| Provider[Configured model]
  Provider -->|untrusted interpretation| UI
```

## Boundaries

- **Domain**: deterministic functions with no DOM, network, browser storage or model calls. Validates backups, normalises IDs and bounds, matches source records, computes routes, gates story-linked guides.
- **Map**: converts fictional signed coordinates into a 1024-unit north-up world, resolves tile manifests, caches images, tracks a pan/zoom viewport and draws visible markers, completion state, manual position and itinerary. No network tile service. A parallel accessible search result list provides non-canvas interaction.
- **Presentation**: semantic DOM, design tokens, persistent desktop navigation and mobile controls. UI interpolates escaped values only. State changes flow through explicit actions; rendering must not trigger a provider request.
- **Persistence**: schema version 1 normalises data against current catalogue, deduplicates or removes stale IDs, clamps counters, bounds collections and keeps capture bytes out of backups. Browser quota may limit captures.
- **Optional provider**: separate server API. The source-backed result remains independently present and actionable; model output is a fallible interpretation rendered as escaped text. No tools or mutations are available to the model.

## Coordinates and route algorithm

`worldX = (gameX + 16384) / 32`; `worldY = (16384 - gameY) / 32`. In-game metre units, not real-world longitude/latitude. At each route step greedily choose the remaining stop with minimal Euclidean distance from the last stop. Complexity O(n² log n) with n capped at 30; it deliberately does not claim road optimisations or accessibility. With no manual origin, order begins from the first stop. Nearest-location search requires a manual position and excludes visited IDs.

## Data ingestion

Source snapshot is pinned and included in the project. The import script transforms upstream labels, excludes uncertainty and real-world reference fields, and copies native tile JPEG bytes without alteration. Source IDs and original license are retained. Changes must repeat the attribution and schema validation process. No markers invented by model outputs are accepted.

## Design principles

Dark navigation frame, high-contrast amber action colour, category colours accompanied by label text, canvas-first layout, contextual right panel, bottom-tab mobile navigation. Research patterns drawn from Mobbin map interfaces and Jean Ropke's map; no proprietary design assets are used. Touch targets, keyboard controls, visible focus outlines, reduced-motion query and semantic labels support accessible alternatives. Mobile placement and assistive-technology usability should be tested continuously.
