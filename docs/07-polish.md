# phase 7: polish

goal: quality-of-life features that round out the experience. search, tags, temporal filtering, path finding, network statistics, anonymous mode. none of these are architecturally complex — they're all features built on top of the existing data layer and graph.

---

## search

### what gets searched

person names (ALL names, not just display name), location, notes, tags. case-insensitive substring match.

### behavior

as the user types in the search bar:
1. filter the people list in the sidebar to show only matches
2. in the graph: highlight matching nodes (brighter color, thicker border), dim everything else (reduced opacity)
3. edges between two matching nodes stay bright. edges involving a non-matching node dim.

### keyboard

- `/` focuses the search input
- `esc` clears search and unfocuses
- the search input should have `autofocus` off by default (don't steal focus on page load)

### implementation

search state lives in zustand (`searchQuery: string`). a selector derives the set of matching person IDs. the graph hook reads the matching set and applies highlight/dim styles. the sidebar reads it and filters the list.

for v1, substring search is fine. if you want fancier fuzzy matching later, you can swap in a library like fuse.js without changing the interface.

---

## tag system

### tags on people

every person has a `tags: string[]` field. tags are freeform strings, same pattern as relationship/gender types.

### tag input

in the person detail panel:
- text input with autocomplete from all existing tags across all people
- ranked by frequency (most-used tags first)
- press enter to add a tag
- tags display as badges/chips with an ✕ to remove
- suggested tags: "work", "family", "friend", "online", "local", "college", "hobby" — show these as quick-add buttons when the tag list is empty

### filtering by tags

add tag filter controls to the sidebar:
- multi-select: checkboxes or clickable tag chips for each existing tag
- toggle between OR mode (person has ANY selected tag) and AND mode (person has ALL selected tags)
- when active: non-matching people are hidden from the graph and sidebar
- tag filter combines with perspective filter and temporal filter (all filters are AND'd together)

store the tag filter state in zustand: `tagFilter: { tags: string[], mode: "or" | "and" }`.

---

## temporal filtering

### the three modes

- **all**: show all claims regardless of dates
- **current**: show only claims WITHOUT an endDate (active relationships)
- **ended**: show only claims WITH an endDate (past relationships)

### UI

simple three-way toggle in the top bar or sidebar. radio buttons, segmented control, or dropdown.

### implementation

apply the temporal filter AFTER perspective scoping but BEFORE passing to the graph. it's another filter in the pipeline:

```
raw claims → scope filter → temporal filter → type visibility filter → graph
```

all these filters compose. the order doesn't technically matter (they're all independent predicates), but applying scope first makes sense conceptually (privacy boundary first).

---

## relationship type filtering

this was partially built in phase 2 (legend with checkboxes). make sure:
- unchecking a type in the legend hides all edges of that type from the graph
- the type filter applies on top of other filters
- state is in `visibleRelationshipTypes: Set<string>`
- new types are auto-added to the visible set when first created (don't make the user manually enable every new type)

---

## path finding

### concept

find the shortest path between two people in the current visible graph. useful for answering "how do I know this person?"

### interaction

1. enter path-finding mode (button or `ctrl+f` shortcut)
2. click first person (or select from dropdown)
3. click second person
4. graph highlights the shortest path, dims everything else

### algorithm

breadth-first search (BFS) on the visible edges. treat edges as directed (they're claims, which are directional). if you want undirected path finding, consider both directions.

BFS is the right choice because:
- we want shortest path (fewest hops), not cheapest path (no edge weights)
- the graph is small (hundreds of nodes), so performance doesn't matter
- BFS is simple to implement correctly

### visualization

- path nodes: highlighted (bright border, maybe larger)
- path edges: highlighted (brighter, thicker)
- non-path elements: dimmed (low opacity)
- text display: "alice → bob → charlie → dave" showing the path

### configuration

- max depth: default 6 (six degrees of separation). configurable.
- if no path found within max depth: show message "no connection within N degrees"

### clearing

button to clear path visualization, or click background, or press escape.

---

## network statistics

### metrics to compute

**basic:**
- total people count
- total claims count (in current view)
- average connections per person

**structural:**
- number of disconnected components (groups of people with no connections between groups)
- largest component size
- most connected person (highest degree — most edges touching them)

**advanced (compute if feasible, skip if complex):**
- betweenness centrality: which people bridge different groups? (expensive: O(V*E) but fine for hundreds of nodes)
- clustering coefficient: how interconnected are each person's neighbors?

### display

collapsible section in the sidebar. updates whenever the visible graph changes (perspective switch, filter change, etc.).

### implementation notes

all metrics operate on the CURRENTLY VISIBLE graph (after all filtering). they respect the perspective scope.

compute on-demand: when the stats panel is open, compute metrics from the current visible edges/nodes. debounce recalculation (don't recompute on every simulation tick, only when the underlying data changes).

for betweenness centrality, if it's too expensive, only compute it when the user explicitly clicks a "compute advanced stats" button.

---

## anonymous mode

### what it does

replaces all person names with stable anonymous identifiers everywhere in the UI: graph labels, sidebar lists, detail panels, search results, exports.

### stable mapping

the mapping must be stable within a session. "alice" is always "Person 1" — it doesn't change when you switch perspectives or filter.

simplest approach: sort all person IDs, assign numbers by index. `Person 1` is the person whose UUID sorts first. this is deterministic and stable as long as the person set doesn't change.

if a person is added, the numbering could shift. if this is annoying, use a Map that assigns numbers on first access and keeps them.

### where it applies

- graph node labels
- sidebar people list
- detail panel names
- search (searching "1" should find "Person 1")
- exports (SVG and PNG use anonymous names)
- interview mode (session log shows anonymous names)
- path finding output

### toggle

button in top bar. state in zustand: `isAnonymousMode: boolean`.

the `getPersonDisplayName(id)` helper in the store already checks this flag and returns the anonymous name instead of the real name. every component that displays a person name should use this helper, not read `person.names[0]` directly.

---

## wipe layout

button in the graph controls. clears all saved positions (x/y/vx/vy) on all people, then restarts the force simulation at full alpha. the graph rearranges from scratch.

already implemented as `wipeLayout()` in the store from phase 1. just need the UI button + the graph hook detecting null positions and restarting.

---

## status bar

a thin bar at the bottom of the viewport showing:
- node count (visible in current view)
- edge count (visible in current view)
- current zoom level (percentage, e.g., "125%")
- current perspective / synthesis view name

updates in real-time. purely informational — no interactions.

---

## keyboard shortcuts help overlay

press `?` to show a modal/overlay listing all shortcuts organized by category:
- navigation (/, esc, space, 0)
- data (a, r, ctrl+z, ctrl+shift+z, ctrl+s)
- view (f, h, i, ?)
- graph (click, right-click, drag behaviors)

dismissible with escape or click-outside.

---

## verify (full app)

at the end of phase 7, the app should be feature-complete for v1. run through the entire flow:

### end-to-end test scenario

1. open the app fresh (no data)
2. create 5 people with different names and gender types
3. enter interview mode with person A, rapid-fire add 10 relationships
4. end interview, switch to person B's perspective, add some claims through the graph UI
5. switch perspectives — verify isolation
6. run the corroborated synthesis view — verify only multi-perspective relationships show
7. write a custom SQL query — verify it works
8. search for a person by their second name — verify found
9. add tags, filter by tags — verify filtering
10. set a relationship's endDate, switch temporal filter to "current" — verify it disappears
11. find a path between two distant people — verify path highlights
12. check network stats — verify counts are correct
13. toggle anonymous mode — verify all names replaced
14. export full database, wipe everything, reimport — verify data restored
15. export person A's perspective, import into fresh instance, go through matching screen
16. undo several actions, redo some — verify history works
17. export SVG and PNG — verify they look correct
18. freeze the graph, manually arrange nodes, take a screenshot, unfreeze

if all of these work, v1 is done.

---

## what comes next

the app is now a fully functional local-first relationship network mapper with:
- multi-perspective data entry with privacy isolation
- force-directed graph visualization
- SQL-based synthesis engine for cross-perspective analysis
- import/export with smart person matching
- undo/redo, search, tags, path finding, stats

**v2** (multi-user hosted): add a thin backend with auth, move PermissionGate to server middleware, replace localStorage repository with API calls. see PLAN.md "future: v2" section.

**v3** (ATProto): replace repository with AT Protocol record reads. see PLAN.md "future: v3" section.
