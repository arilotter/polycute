# polycute - implementation plan

## overview

relationship network mapper. you interview friends about their relationships, enter claims from each person's perspective, and visualize/query the resulting graph. privacy-first: each person's view is isolated unless you explicitly run cross-perspective synthesis queries.

the atomic data unit is a **claim**: "person X says that A has relationship R with B." every edge in the system is a claim. the tool is a claim database with a graph visualization frontend and a SQL-based synthesis engine.

### core invariants

- **claims are perspective-owned.** every claim has a perspectiveId. no orphan edges.
- **perspectives are isolated by default.** viewing person X's perspective shows ONLY claims where perspectiveId === X. the data boundary is enforced at the repository layer, not the UI layer.
- **synthesis is explicit opt-in.** cross-perspective queries (omniscient, corroborated, etc.) are distinct modes, not the default view.
- **types are freeform.** relationship types and gender types are not predefined enums. they're user-entered strings with autocomplete from previously-used values, ranked by frequency. visual properties are auto-assigned and optionally customizable.

---

## architecture

```
┌─────────────────────────────────────────────────────────────┐
│                        react ui layer                        │
│  ┌──────────┐  ┌──────────────┐  ┌────────────────────────┐ │
│  │ graph    │  │ sidebar      │  │ synthesis query builder │ │
│  │ (d3 svg) │  │ (people,     │  │ (sql editor + presets) │ │
│  │          │  │  claims,     │  │                        │ │
│  │          │  │  config)     │  │                        │ │
│  └────┬─────┘  └──────┬───────┘  └───────────┬────────────┘ │
│       │               │                      │               │
│       └───────────────┼──────────────────────┘               │
│                       │                                      │
│              ┌────────▼────────┐                             │
│              │  zustand store  │                             │
│              └────────┬────────┘                             │
│                       │                                      │
│              ┌────────▼────────┐                             │
│              │   repository    │  ← permission scoping here  │
│              │   interface     │                             │
│              └────────┬────────┘                             │
│                       │                                      │
│         ┌─────────────┼─────────────┐                       │
│         │             │             │                        │
│    ┌────▼───┐   ┌─────▼────┐  ┌────▼─────┐                 │
│    │ local  │   │  alasql  │  │ export/  │                 │
│    │storage │   │  synth   │  │ import   │                 │
│    │        │   │  engine  │  │          │                 │
│    └────────┘   └──────────┘  └──────────┘                 │
└─────────────────────────────────────────────────────────────┘
```

### key architectural decisions

**react owns UI, d3 owns SVG.** react renders all chrome (sidebar, panels, menus, forms). d3 gets an SVG element via ref and manages the force simulation, node/edge rendering, zoom/pan/drag imperatively. they communicate through zustand but never fight over the same DOM.

**repository pattern for data access.** all reads/writes go through a DataRepository interface. v1 implements this with localStorage. the permission scoping logic (perspectiveId filtering) lives here. when swapping to a backend (v2) or atproto (v3), only the repository implementation changes. UI and synthesis engine are untouched.

**permission logic is segmented.** the repository has an explicit `PermissionScope` that determines what data is visible. this is a separate, clearly-bounded module — easy to extract into middleware when moving to a server.

**alasql for synthesis queries.** synthesis views are SQL queries that run on JS arrays via alasql. the repository feeds scoped data to the engine, the engine runs the query, the result feeds the graph renderer. prebuilt views are saved SQL strings. custom views are user-written SQL.

**freeform types with auto-assignment.** relationship types and gender types are strings, not predefined enums. when a user types a new type string, it gets auto-assigned visual properties (color from a palette, default line style / node shape). users can override visual config per type. autocomplete dropdown suggests previously-used types ranked by usage frequency.

---

## data model

### person

```
Person {
  id:              string (uuid)
  names:           string[] (all names are equal — no "primary". display first, search all)
  uuidAliases:     string[] (UUIDs from other instances that resolved to this person during import)
  genderType:      string (freeform, e.g. "trans woman", "nonbinary", "cis man")
  location:        string | null
  socialMediaLink:  string | null
  notes:           string | null
  tags:            string[]
  x:               number | null  // saved layout position
  y:               number | null
  vx:              number | null  // saved velocity (for simulation continuity)
  vy:              number | null
  createdAt:       string (ISO 8601)
  updatedAt:       string (ISO 8601)
}
```

**names:** a person can be known by many names. "bob", "bobby", "robert" — all equal. the first name in the array is used for display (graph labels, lists), but ALL names are searched during search/autocomplete. names can be reordered to change which one displays.

**uuidAliases:** when importing a perspective from another instance, the matching screen maps imported UUIDs to existing people. the imported UUID gets stored here. on subsequent imports from the same source, matching is automatic — no re-matching needed. this is the "aka-uuid" mechanism.

### claim

the core data primitive. "person `perspectiveId` says that `sourceId` has relationship `type` with `targetId`."

```
Claim {
  id:              string (uuid)
  perspectiveId:   string (Person.id — who reported this)
  sourceId:        string (Person.id — the "from" end of the relationship)
  targetId:        string (Person.id — the "to" end of the relationship)
  type:            string (freeform, e.g. "romantic", "friends", "family", "situationship")
  startDate:       string | null (ISO 8601)
  endDate:         string | null (ISO 8601)
  notes:           string | null
  createdAt:       string (ISO 8601)
  updatedAt:       string (ISO 8601)
}
```

note: `perspectiveId`, `sourceId`, and `targetId` can all be different people. alice (perspective) says bob (source) is dating charlie (target). or alice (perspective) says alice (source) is dating bob (target) — self-reported.

### type visual config

auto-generated on first use, user-overridable.

```
RelationshipTypeConfig {
  type:            string (matches Claim.type)
  color:           string (hex)
  lineWidth:       number
  lineStyle:       "solid" | "dashed" | "dotted"
  endedOpacity:    number (0-1, for relationships with endDate)
  endedLineStyle:  "solid" | "dashed" | "dotted" | null (null = same as lineStyle)
  usageCount:      number (for autocomplete ranking)
}

GenderTypeConfig {
  type:            string (matches Person.genderType)
  color:           string (hex)
  shape:           "circle" | "rectangle" | "diamond" | "hexagon"
  usageCount:      number
}
```

### visual config auto-assignment

when a new type string is used for the first time:

1. check if a config exists for that string → use it
2. if not, create one with:
   - color: next unused color from a curated palette (12-16 distinct, colorblind-friendly colors)
   - line style / shape: sensible default (solid/circle)
   - width: default (2)
3. user can edit any config at any time via settings panel

palette wraps around if exhausted. avoids color collision for the common case (fewer than ~16 types).

---

## data layer

### repository interface

```
DataRepository {
  // --- people ---
  getPeople():                          Person[]
  getPerson(id):                        Person | null
  addPerson(data):                      Person
  updatePerson(id, partial):            Person
  deletePerson(id):                     void  // cascades: deletes all claims involving this person

  // --- claims ---
  getClaims(scope: PermissionScope):    Claim[]
  getClaim(id):                         Claim | null
  addClaim(data):                       Claim
  updateClaim(id, partial):            Claim
  deleteClaim(id):                      void

  // --- type configs ---
  getRelTypeConfigs():                  RelationshipTypeConfig[]
  getOrCreateRelTypeConfig(type):       RelationshipTypeConfig
  updateRelTypeConfig(type, partial):   RelationshipTypeConfig
  getGenderTypeConfigs():               GenderTypeConfig[]
  getOrCreateGenderTypeConfig(type):    GenderTypeConfig
  updateGenderTypeConfig(type, partial): GenderTypeConfig

  // --- synthesis ---
  runSynthesisQuery(sql, scope):        QueryResult

  // --- import/export ---
  exportAll():                          ExportData
  importAll(data):                      void
  exportPerspective(perspectiveId):     PerspectiveExportData
  importPerspective(data):             void

  // --- history ---
  undo():                               void
  redo():                               void
  getHistoryState():                    { canUndo, canRedo, position, length }
}
```

### permission scope

```
PermissionScope {
  mode:  "single"    // one person's perspective only
       | "multi"     // specific set of perspectives
       | "omniscient" // all perspectives (operator mode)
  perspectiveIds:  string[] | null  // null for omniscient
}
```

the repository uses this to filter claims BEFORE anything else touches them. in single mode, `getClaims` returns only claims where `perspectiveId === scope.perspectiveIds[0]`. in omniscient, it returns everything. this is the privacy boundary.

### permission module (segmented for future extraction)

```
PermissionGate {
  scopeClaims(allClaims, scope):        Claim[]     // filters claims by scope
  canViewClaim(claim, scope):           boolean     // per-claim check
  canRunSynthesis(scope):               boolean     // v1: always true. v2: check auth
  validateScope(requestedScope, user):  PermissionScope  // v2: enforce what scopes a user can request
}
```

this module is a pure function layer. no side effects, no state. in v1 it lives client-side and `canRunSynthesis` always returns true. in v2 it moves to middleware and checks auth tokens. the interface stays the same.

---

## synthesis engine

### how it works

1. user selects a synthesis view (prebuilt or custom SQL)
2. repository resolves the PermissionScope → returns scoped claims
3. claims are loaded into alasql as a virtual table
4. the synthesis SQL runs against the virtual table
5. results are mapped back to renderable edges/nodes
6. graph renders the result

### virtual tables available to queries

```sql
-- the main claims table (already scoped by permission)
claims (
  id, perspectiveId, sourceId, targetId, type,
  startDate, endDate, notes, createdAt, updatedAt
)

-- people table (all people, since people aren't secret — claims are)
people (
  id, name, genderType, location, tags, notes
)

-- helper: perspective names for readable output
perspectives AS (
  SELECT DISTINCT perspectiveId, p.name as perspectiveName
  FROM claims c JOIN people p ON c.perspectiveId = p.id
)
```

### prebuilt synthesis views

**omniscient** — everything from every perspective:

```sql
SELECT * FROM claims
```

**corroborated** — exact-match claims from 2+ perspectives:

```sql
SELECT sourceId, targetId, type,
       COUNT(DISTINCT perspectiveId) AS witnesses,
       GROUP_CONCAT(DISTINCT perspectiveId) AS witnessIds
FROM claims
GROUP BY sourceId, targetId, type
HAVING witnesses > 1
```

**self-reported** — claims where the reporter is a participant:

```sql
SELECT * FROM claims
WHERE perspectiveId = sourceId OR perspectiveId = targetId
```

**third-party** — claims where the reporter is NOT a participant:

```sql
SELECT * FROM claims
WHERE perspectiveId != sourceId AND perspectiveId != targetId
```

**consensus** — for each (source, target) pair, the most commonly reported type:

```sql
SELECT sourceId, targetId, type, COUNT(*) as votes
FROM claims
GROUP BY sourceId, targetId, type
ORDER BY sourceId, targetId, votes DESC
```

### custom synthesis views

user writes SQL in a text editor (with syntax highlighting ideally). the query runs on the scoped virtual tables above. results must return columns that the graph renderer can interpret:

**required output columns for graph rendering:**

- `sourceId` and `targetId` (minimum — defines an edge)

**optional output columns:**

- `type` — relationship type (for visual style mapping)
- `witnesses` or any numeric — can be mapped to visual weight
- `perspectiveId` — for attribution
- any other column — shown in tooltip/detail panel

### synthesis visual mapping

the synthesis view definition includes a visual mapping config:

```
SynthesisViewConfig {
  name:          string
  sql:           string
  visualMapping: {
    edgeColor:     "type" | "fixed" | column_name   // what determines edge color
    edgeWidth:     "fixed" | column_name             // e.g. map "witnesses" to width
    edgeOpacity:   "fixed" | column_name
    edgeStyle:     "type" | "fixed"                  // solid/dashed/dotted
    nodeSize:      "fixed" | "degree"                // degree = connection count in results
    // ... extensible
  }
}
```

this lets the user define not just WHAT data to show but HOW to show it. a corroboration view might map `witnesses` to edge width. a self-reported view might use a fixed bright color for self-reported edges.

---

## graph visualization

### d3 force simulation

lives in a `useD3Graph` hook. simulation persists in a ref across renders.

**forces:**

- `forceLink` — pulls connected nodes together (distance based on relationship type? or fixed)
- `forceManyBody` — repulsion between all nodes (prevents overlap)
- `forceCenter` — gentle pull toward center (prevents drift)
- `forceCollide` — collision radius based on node size (prevents label overlap)

**incremental updates (critical for UX):**

- on data change: diff current simulation nodes/links against new data
- add new nodes (spawn near center or near connected nodes)
- remove deleted nodes
- update existing links
- reheat gently: `simulation.alpha(0.3).restart()` — NOT full restart
- existing nodes stay roughly where they are

**layout persistence:**

- person objects store x, y, vx, vy
- on load: initialize simulation from saved positions (low alpha)
- if no saved positions: random init (high alpha)
- debounced save every 1s while simulation is running
- "wipe layout" button: clear all positions, full restart

### SVG structure

```xml
<svg>
  <defs>
    <!-- arrowhead markers, generated per relationship type color -->
  </defs>
  <g class="zoom-container">
    <g class="edges">
      <g class="edge" data-claim-id="...">
        <line class="hit-area" />   <!-- thick invisible click target -->
        <path class="visual" />     <!-- styled visible line -->
        <text class="label" />      <!-- optional: type label or witness count -->
      </g>
    </g>
    <g class="nodes">
      <g class="node" data-person-id="...">
        <path d="..." />            <!-- shape from gender type config -->
        <text>name</text>
      </g>
    </g>
  </g>
</svg>
```

### edge rendering

- **style** from RelationshipTypeConfig (color, width, dash pattern)
- **direction** via arrowhead marker
- **multi-edge**: when multiple claims exist between same pair, offset as curves (bezier) so both are visible
- **ended relationships** (endDate set): reduced opacity + optionally different dash pattern
- **synthesis overlays**: visual mapping from SynthesisViewConfig (width from witness count, etc.)

### node rendering

- **shape** from GenderTypeConfig (circle, rect, diamond, hex)
- **color** from GenderTypeConfig
- **size**: fixed default, or mapped to degree/centrality in synthesis views
- **label**: person name (or anonymous number)

### interactions

**left-click node:** toggle perspective (add/remove from current scope)
**right-click node:** context menu (view details, add relationship, rename, delete)
**right-click edge:** context menu (edit, delete)
**left-click background:** reset to full view
**drag node:** reposition (pin during drag, release to float)
**scroll:** zoom
**drag background:** pan

**add-relationship flow:**

1. right-click source node → "add relationship"
2. type relationship type (freeform, autocomplete dropdown)
3. cursor changes, preview line follows mouse
4. click target node to complete
5. claim created under current active perspective
6. graph reheats gently

**mutual relationship toggle:**

- when creating a claim, optional "this is mutual" checkbox
- if checked: creates TWO claims — A→B and B→A, same type, same perspective, same metadata
- purely syntactic sugar. the data model doesn't have a "mutual" flag — it's just two claims
- useful because most relationships (dating, friends, family) are implicitly bidirectional
- editing/deleting one side does NOT auto-edit/delete the other (they're independent claims after creation)

### force simulation controls

- **freeze/unfreeze toggle** in the top bar or graph controls
- freeze: calls `simulation.stop()`. nodes stay exactly where they are. drag still works (manual positioning).
- unfreeze: calls `simulation.alpha(0.3).restart()`. simulation resumes, nodes settle.
- useful for: manually arranging nodes into a clean layout, taking screenshots, presenting
- visual indicator: snowflake icon or similar when frozen
- keyboard shortcut: `f` to toggle

### legend

- persistent overlay on the graph viewport (bottom-right or top-right corner)
- shows all relationship types currently visible in the graph, with their color + line style
- each entry is a checkbox — toggle visibility per type
- dynamically generated from the claims in the current view (not a static list of all types ever used)
- collapsible to minimize visual clutter
- gender type legend: shows shape + color mapping (optional, toggleable)
- in synthesis views: legend may include additional info (e.g. "edge width = witness count")
- keyboard shortcut: `h` to toggle legend visibility

---

## interview mode

dedicated UX flow optimized for rapid data entry during friend interviews.

### concept

you sit down with a friend. you select their perspective. then you rapid-fire enter their relationships without touching the graph or navigating menus.

### flow

1. activate interview mode (button in top bar, or keyboard shortcut `i`)
2. select who you're interviewing (dropdown, or create new person)
3. perspective auto-locks to that person
4. interview panel appears (replaces or overlays sidebar):

```
┌─────────────────────────────────┐
│ interviewing: alice             │
│                                 │
│ ┌─────────────────────────────┐ │
│ │ person: [autocomplete____]  │ │
│ │ type:   [autocomplete____]  │ │
│ │ mutual: [ ] ← checkbox      │ │
│ │         [add] [add & next]  │ │
│ └─────────────────────────────┘ │
│                                 │
│ added this session:             │
│  • alice → bob (romantic) ✕     │
│  • alice → charlie (friends) ✕  │
│  • bob → charlie (dating) ✕     │
│                                 │
│ [end interview]                 │
└─────────────────────────────────┘
```

5. for each relationship:
   - type a person name (autocomplete from existing, or type new name to create)
   - type a relationship type (autocomplete from existing, ranked by usage)
   - optionally check "mutual"
   - **source defaults to the interviewee** but can be changed (for when alice says "bob and charlie are dating" — source=bob, target=charlie, perspective stays alice)
   - press enter or click "add & next" → claim created, fields clear, cursor returns to person field
6. session log shows everything added, with undo (✕) per entry
7. "end interview" exits the mode, returns to normal view

### why this matters

without this, entering 50 relationships from one interview means: right-click → add relationship → type → click target → repeat. with interview mode it's: type name, tab, type type, enter, repeat. way faster.

---

## UI layout

```
┌──────────────────────────────────────────────────┐
│ top bar: perspective selector | search | controls│
├────────────┬─────────────────────────────────────┤
│            │                                     │
│  sidebar   │         graph viewport              │
│            │            (d3 svg)                  │
│  - people  │                                     │
│    list    │                                     │
│            │                                     │
│  - active  │                                     │
│    persp.  │                                     │
│            │                                     │
│  - synth   │                                     │
│    views   │                                     │
│            │                                     │
│  - config  │                                     │
│            │                                     │
├────────────┴─────────────────────────────────────┤
│ status bar: node count | edge count | zoom level │
└──────────────────────────────────────────────────┘
```

### top bar

- **active perspective indicator**: shows whose PoV you're viewing, or "omniscient" / synthesis view name
- **perspective quick-switch**: dropdown to change active perspective
- **search**: fuzzy search over people (name, location, tags, notes)
- **controls**: undo/redo, anon mode toggle, export/import, wipe layout

### sidebar

- **people panel**: list of all people, with checkboxes for multi-perspective selection. shows first name from names[] + gender type color dot. click to view details.
- **active claims panel**: list of claims visible in current view. filterable by type.
- **synthesis panel**: list of saved synthesis views (prebuilt + custom). click to activate. "new custom view" button opens SQL editor.
- **config panel**: type visual config overrides. palette management. app settings.

### detail panel (overlay/slide-out)

- **person details**: names (all, reorderable, add/remove), gender, location, social link, notes, tags. edit inline.
- **claim details**: perspective, source, target, type, dates, notes. edit inline.
- **person's claims**: all claims involving this person in current scope.

### context menus

- rendered as react components (portaled to body)
- positioned at click coordinates
- dismiss on click-outside or escape

### keyboard shortcuts

| key            | action                            |
| -------------- | --------------------------------- |
| `/`            | focus search                      |
| `a`            | add person                        |
| `r`            | add relationship mode             |
| `ctrl+z`       | undo                              |
| `ctrl+shift+z` | redo                              |
| `space`        | center graph                      |
| `0`            | reset zoom                        |
| `esc`          | cancel current mode / close panel |
| `f`            | freeze/unfreeze simulation        |
| `h`            | toggle legend                     |
| `i`            | interview mode                    |
| `?`            | shortcuts help overlay            |
| `ctrl+s`       | export data                       |

---

## import / export

### full database export/import

- exports everything: people, claims, type configs, synthesis views, layout positions, undo history
- format: single JSON blob
- filename: `polycute-export-{timestamp}.json`
- import: validates structure, confirmation dialog ("this replaces everything"), loads into store

### per-perspective export/import

- **export**: select a person → export all claims where perspectiveId === that person, plus all people referenced in those claims
- format: JSON with `{ perspectiveId, perspectiveName, people[], claims[] }`
- filename: `polycute-perspective-{name}-{timestamp}.json`
- **import**: upload perspective JSON → option to merge (add new claims, skip duplicates) or replace (delete existing claims for that perspective, import fresh)
- **first import from a source**: matching screen shows each imported person, fuzzy-matches against existing people's `names` arrays. user confirms match or creates new. on match: imported UUID added to `uuidAliases`, imported name added to `names` if not already present. all claims remapped to canonical UUID.
- **subsequent imports from same source**: imported UUIDs checked against `uuidAliases` first. if found, automatic match — no user intervention needed. only truly new people trigger the matching screen.
- claim deduplication: match by (perspectiveId, sourceId, targetId, type). skip duplicates, update metadata if changed.

this enables the workflow: give a friend the app (or a blank instance), they fill in their perspective, export it, send it to you, you import it. future imports from the same friend auto-match because their UUIDs are remembered.

### SVG export

- capture current graph viewport as SVG file
- respects current filters / synthesis view
- includes legend
- uses anonymous names if anon mode is on

### image export (PNG)

- rasterize current graph viewport to PNG
- method: serialize SVG to canvas via `new Image()` + `canvas.toDataURL()`, or use a lib like html-to-image
- respects current filters, synthesis view, legend, anonymous mode
- configurable resolution (1x, 2x, 4x for high-DPI)

---

## undo/redo

### what's tracked

- all data mutations: people add/update/delete, claims add/update/delete, type config changes
- snapshot-based: full state snapshot on each mutation

### what's NOT tracked

- view state: zoom, pan, selected perspectives, active synthesis view
- layout: node positions (x, y, vx, vy)
- UI state: open panels, menus

### implementation

- history array of state snapshots in zustand
- historyIndex pointer
- no limit (data is tiny)
- undo: restore snapshot at index - 1
- redo: restore snapshot at index + 1
- new mutation while not at head: truncate future history

---

## search & filtering

### text search

- searches: ALL person names (entire names array), location, notes, tags (all case-insensitive substring)
- results: highlight matching nodes, dim non-matching, filter sidebar list
- keyboard: `/` to focus, `esc` to clear

### tag filtering

- people have freeform tags (string array)
- tag autocomplete from existing tags
- filter: show people with ANY selected tag (OR) or ALL selected tags (AND), toggleable
- combines with perspective filtering and synthesis views

### temporal filtering

- filter claims by temporal state: all / current (no endDate) / ended (has endDate)
- applies on top of perspective/synthesis filtering

### relationship type filtering

- toggle visibility per type string
- legend overlay with checkboxes
- filtered edges hidden from graph

---

## path finding

- "find path" mode: click two people, BFS shortest path
- highlights path nodes/edges, dims everything else
- configurable max depth (default 6)
- respects current perspective/synthesis scope (paths only through visible edges)
- display: "alice → bob → charlie → dave"

---

## network statistics

computed on current visible graph (respects perspective/synthesis scope):

- total people, total claims, average connections per person
- most connected person (degree centrality)
- disconnected components count + largest component size
- betweenness centrality (who bridges groups)
- clustering coefficient

displayed in collapsible sidebar section. updates live.

---

## anonymous mode

- toggle in top bar
- generates stable uuid → number mapping for session
- replaces names everywhere: graph, sidebar, detail panels, exports
- useful for screenshots / sharing without revealing identities

---

## dev environment

### tooling

- **pnpm** — package manager
- **vite** — build tool + dev server + HMR
- **typescript** — strict mode
- **nix flake** — devShell with node, pnpm, and any system deps pinned

### nix flake devShell provides

- node 22 LTS (or latest stable at time of setup)
- pnpm
- optional: playwright for e2e tests if we get there

### stack

- **react 19** — UI layer
- **typescript 5** — strict mode, no any
- **zustand + immer** — state management with immutable updates
- **d3-force, d3-selection, d3-zoom, d3-drag** — graph engine
- **alasql** — client-side SQL for synthesis queries
- **tailwindcss 4** — styling
- **vite** — build

### the site is a static SPA

- `vite build` produces a static `dist/` folder (html + js + css)
- no server runtime needed for v1
- deployable to any static host: github pages, netlify, vercel, or just open `index.html`
- all data lives in localStorage in the user's browser

### project structure

```
polycute-opus/
├── flake.nix
├── flake.lock
├── package.json
├── pnpm-lock.yaml
├── tsconfig.json
├── vite.config.ts
├── tailwind.config.ts
├── index.html
├── src/
│   ├── main.tsx                      # entry point
│   ├── App.tsx                       # root layout
│   │
│   ├── types/
│   │   ├── index.ts                  # Person, Claim, *Config, PermissionScope, etc.
│   │   └── synthesis.ts              # SynthesisViewConfig, QueryResult, VisualMapping
│   │
│   ├── store/
│   │   ├── useStore.ts               # zustand store definition
│   │   └── history.ts                # undo/redo middleware
│   │
│   ├── data/
│   │   ├── repository.ts             # DataRepository interface + localStorage impl
│   │   ├── permissions.ts            # PermissionGate (segmented for future extraction)
│   │   ├── storage.ts                # localStorage read/write helpers
│   │   └── migration.ts             # data format migration if schema changes
│   │
│   ├── synthesis/
│   │   ├── engine.ts                 # alasql query runner
│   │   ├── prebuilt.ts               # prebuilt view definitions (SQL strings + visual mappings)
│   │   └── views.ts                  # user-saved custom view management
│   │
│   ├── graph/
│   │   ├── GraphView.tsx             # react wrapper component for the SVG
│   │   ├── useD3Graph.ts             # d3 force simulation hook
│   │   ├── useD3Zoom.ts              # zoom/pan behavior
│   │   ├── rendering.ts             # node/edge rendering functions
│   │   └── layout.ts                # layout persistence (save/restore positions)
│   │
│   ├── components/
│   │   ├── TopBar.tsx
│   │   ├── Sidebar.tsx
│   │   ├── PeoplePanel.tsx
│   │   ├── ClaimsPanel.tsx
│   │   ├── SynthesisPanel.tsx
│   │   ├── ConfigPanel.tsx
│   │   ├── DetailPanel.tsx
│   │   ├── ContextMenu.tsx
│   │   ├── SearchBar.tsx
│   │   ├── SQLEditor.tsx             # synthesis query editor
│   │   ├── Legend.tsx
│   │   ├── ShortcutsOverlay.tsx
│   │   ├── ImportExportModal.tsx
│   │   └── InterviewPanel.tsx      # interview mode rapid-entry UI
│   │
│   ├── hooks/
│   │   ├── useKeyboardShortcuts.ts
│   │   ├── useSearch.ts
│   │   ├── usePathFinding.ts
│   │   └── useStats.ts
│   │
│   └── utils/
│       ├── colors.ts                 # color palette + auto-assignment
│       ├── ids.ts                    # uuid generation
│       ├── dates.ts                  # date formatting helpers
│       └── anonymous.ts             # anonymous mode name mapping
│
├── TECHNICAL_SPECIFICATION.md        # original spec (reference)
└── PLAN.md                           # this file
```

---

## phased implementation

### phase 1: foundation

**goal:** data model, store, persistence, basic CRUD. no graph yet.

- define all TypeScript types (Person, Claim, \*Config, PermissionScope, etc.)
- implement zustand store with immer
- implement DataRepository (localStorage backend)
- implement PermissionGate module (segmented, pure functions)
- implement auto-assignment for type visual configs (color palette, defaults)
- basic smoke test: can create people, create claims, scope by perspective, persist to localStorage
- set up nix flake + vite + tailwind + pnpm

### phase 2: basic graph

**goal:** see nodes and edges on screen. zoom/pan/drag works.

- implement GraphView component with SVG ref
- implement useD3Graph hook (force simulation, node/edge rendering)
- node shapes from GenderTypeConfig
- edge styles from RelationshipTypeConfig
- zoom/pan via d3-zoom
- node dragging via d3-drag
- incremental simulation updates (no full restart on data change)
- layout persistence (save/restore node positions)
- force freeze/unfreeze toggle
- legend overlay (relationship types with color/style, toggleable visibility per type)

### phase 3: perspective system

**goal:** can switch perspectives, see isolated views, privacy enforced.

- perspective selector in top bar (dropdown of all people)
- multi-perspective selection (checkboxes in sidebar)
- repository scoping: getClaims filters by PermissionScope
- graph updates incrementally when perspective changes
- only nodes involved in visible claims are shown
- "omniscient" mode shows everything

### phase 4: interaction

**goal:** full editing workflow through the graph UI.

- context menus (right-click node, right-click edge)
- add-relationship flow (select type → select target → create claim)
- mutual relationship toggle (creates both A→B and B→A claims)
- inline person creation (type name of non-existent person → create + link)
- detail panels (person details with names[] management, claim details, inline editing)
- freeform type input with autocomplete dropdown (ranked by usage, searches all names)
- delete with cascade (person deletion removes all their claims)
- keyboard shortcuts
- interview mode (rapid-fire entry panel for conducting friend interviews)

### phase 5: synthesis engine

**goal:** cross-perspective queries work. prebuilt + custom views.

- integrate alasql
- implement synthesis engine (load scoped claims into virtual tables, run SQL, return results)
- implement prebuilt views (omniscient, corroborated, self-reported, third-party, consensus)
- synthesis panel in sidebar (list views, click to activate)
- visual mapping system (synthesis view config defines how results map to edge/node properties)
- SQL editor component for custom views
- save/load custom views to localStorage

### phase 6: import/export + undo/redo

**goal:** data safety and portability.

- full DB export/import (JSON)
- per-perspective export/import with UUID alias matching + disambiguation screen
- SVG export (current viewport)
- PNG image export (rasterized)
- undo/redo system (snapshot-based, unlimited history)
- ctrl+z / ctrl+shift+z keyboard bindings

### phase 7: polish

**goal:** quality of life features.

- search (fuzzy, over name/location/tags/notes, highlights in graph)
- tag system (freeform, autocomplete, filter by tags)
- temporal filtering (all / current / ended)
- relationship type filtering (legend checkboxes)
- path finding (BFS, highlight shortest path)
- network statistics (sidebar panel)
- anonymous mode
- "wipe layout" button
- status bar (counts, zoom level)
- shortcuts help overlay (`?`)

---

## future: v2 (hosted multi-user)

when ready to go multi-user:

1. add a thin backend (hono/express or edge functions) that implements DataRepository server-side
2. move PermissionGate to the backend middleware — it enforces scoping based on auth token
3. replace localStorage repository with API client repository (same interface)
4. each user gets their own perspective. operator/admin can run omniscient + synthesis views.
5. synthesis SQL runs server-side against real DB (postgres/sqlite) — alasql queries translate with minimal changes
6. frontend stays the same. repository interface is the seam.

## future: v3 (atproto)

1. each user publishes their claims as AT Protocol records in their PDS
2. repository implementation reads from the AT Protocol network instead of a local/central DB
3. "corroborated" = both ends of a relationship published matching claims
4. synthesis engine queries across federated data
5. privacy model: you control your own records. no central operator.

---

**document version:** 2.0
**date:** 2026-02-25
**status:** ready for implementation review
