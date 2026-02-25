# phase 5: synthesis engine

goal: cross-perspective queries via SQL. prebuilt views (omniscient, corroborated, self-reported, etc.) work out of the box. users can write custom SQL. query results map to visual graph properties. by the end, you can answer questions like "what relationships do multiple people agree on?"

---

## how synthesis fits in the architecture

the normal view pipeline is:

```
scope → scopeClaims() → raw claims → graph renders edges
```

the synthesis pipeline replaces the middle:

```
scope → scopeClaims() → load into alasql virtual table → run SQL → map results to edges → graph renders
```

the graph hook doesn't know the difference. it just receives edges and nodes. whether those came from raw claims or a SQL query is invisible to it.

---

## alasql integration

### what alasql is

alasql runs SQL queries on JavaScript arrays. you don't need a database server. you create temporary tables from arrays, run queries, get results back as arrays of objects.

### setting it up

the basic pattern:

```
import alasql from "alasql";

// create a table from an array
alasql("CREATE TABLE claims");
alasql.tables.claims.data = claimsArray;

// run a query
const results = alasql("SELECT * FROM claims WHERE type = 'romantic'");
```

but there's a cleaner approach — use parameterized queries with arrays as bind parameters:

```
const results = alasql("SELECT * FROM ? WHERE type = ?", [claimsArray, "romantic"]);
```

this avoids creating/dropping tables manually. the `?` binds the array as a temporary table inline. this is the pattern you should use.

### the synthesis engine module

create `src/synthesis/engine.ts`. it should expose one main function:

**`runSynthesisQuery(sql, scope) → QueryResult`**

this function:
1. gets scoped claims from the repository (using the PermissionScope)
2. gets all people (people aren't scoped — they're not secret, claims are)
3. runs the SQL query with claims and people as available tables
4. returns `{ columns, rows, error }` — columns are the result column names, rows are the result objects, error is null on success or an error message string on failure

**error handling is important.** users will write broken SQL. the engine must catch errors gracefully and return them as strings, not throw. the UI shows the error message in the SQL editor panel.

### table names available to queries

document these clearly for users:
- `claims` — the scoped claims (already filtered by permission). columns: id, perspectiveId, sourceId, targetId, type, startDate, endDate, notes, createdAt, updatedAt
- `people` — all people. columns: id, names (as JSON string or comma-separated), genderType, location, tags, notes

**pitfall:** alasql doesn't handle complex types (arrays, Maps) in table data well. you need to flatten before loading:
- `names: string[]` → convert to a comma-separated string or just use the first name
- `tags: string[]` → same, or use JSON.stringify
- strip out x/y/vx/vy and other non-queryable fields

create a `prepareClaims()` and `preparePeople()` function that converts store data to flat, alasql-friendly objects.

---

## prebuilt synthesis views

these are saved `SynthesisView` objects with `isBuiltin: true`. they ship with the app and can't be deleted (but could be hidden).

each prebuilt view is defined by its SQL + visual mapping. PLAN.md has the exact SQL for each. here's the conceptual purpose:

### omniscient
show everything from every perspective. same as scope=omniscient but framed as a synthesis view for consistency.

### corroborated
find relationships that multiple people independently agree on. groups claims by (sourceId, targetId, type) and keeps groups with 2+ distinct perspectiveIds. the result has a `witnesses` column — perfect for mapping to edge width.

### self-reported
only claims where the reporter is a participant (perspectiveId equals sourceId or targetId). these are first-hand accounts, not gossip.

### third-party
the opposite: claims where the reporter is NOT a participant. pure gossip/observation.

### consensus
for each (source, target) pair, what's the most commonly reported relationship type? uses GROUP BY + COUNT + ORDER BY. useful for seeing the "majority opinion" about a relationship.

### storing prebuilt views

create a `src/synthesis/prebuilt.ts` file that exports an array of SynthesisView objects. load these into the store's `synthesisViews` map on startup (in `initPersistence` or a dedicated init function). mark them with `isBuiltin: true` so the UI knows not to show delete buttons.

---

## mapping query results to graph data

synthesis queries return generic rows (`Record<string, unknown>[]`). you need to convert these to edges the graph can render.

### required columns

the result MUST have `sourceId` and `targetId` columns. without these, you can't draw edges. if the query doesn't return them, show an error message.

### optional columns

- `type` — maps to RelationshipTypeConfig for color/style
- `witnesses` or any numeric — can be mapped to visual weight
- `perspectiveId` — for attribution (tooltip shows who reported it)
- anything else — shown in tooltip/detail panel

### the mapping function

```
mapQueryResultToGraphData(result: QueryResult, visualMapping: VisualMapping) → SynthesisGraphData
```

this function:
1. validates required columns exist
2. iterates result rows
3. for each row, creates a SynthesisEdge with sourceId, targetId, type, and extra columns
4. collects all nodeIds (union of sourceId and targetId across all rows)
5. returns `{ edges, nodeIds }`

the graph hook then renders these edges using the visual mapping config to determine color, width, opacity, etc.

---

## visual mapping system

the `VisualMapping` on a SynthesisView defines how result columns map to visual properties.

### how each mapping works

**edgeColor:**
- `"type"` → use the color from RelationshipTypeConfig for the edge's type value
- `"fixed"` → use `fixedEdgeColor` for all edges
- `"someColumn"` → map the column's values to colors (need a color scale — either categorical or sequential depending on the column type)

**edgeWidth:**
- `"fixed"` → use `fixedEdgeWidth` for all edges
- `"witnesses"` → map the numeric column to width. scale linearly, e.g., 1 witness = 2px, 5 witnesses = 10px. clamp to a min/max range.

**edgeOpacity, edgeStyle** — same patterns.

**nodeSize:**
- `"fixed"` → all nodes same size
- `"degree"` → count how many edges each node has in the result set, map to size

### for v1: keep it simple

implementing the full column-mapping system with automatic color scales is a lot of work. for v1, focus on:
- `"type"` for edgeColor (already have the configs)
- `"fixed"` for everything else
- `"witnesses"` → edgeWidth for the corroborated view specifically

you can expand the mapping system later.

---

## SQL editor UI

the user needs a way to write, test, and save custom synthesis views.

### the component

a panel (sidebar tab or modal) with:
- **text area** for SQL input. syntax highlighting is nice but not required for v1. a monospace `<textarea>` works.
- **"run" button** to execute the query and see results in the graph
- **error display** below the textarea, shows SQL errors in red
- **result preview** (optional) — show the first few rows as a table so users can verify their query before rendering
- **"save" button** with a name field to save the view for reuse
- **visual mapping config** — for v1, just a few dropdowns (edge color: type/fixed, edge width: fixed/column name)

### UX flow

1. user clicks "new custom view" in synthesis panel
2. SQL editor opens with a template (e.g., `SELECT * FROM claims`)
3. user edits the SQL
4. user clicks "run" → query executes, graph updates to show results
5. if error → show error message, graph reverts to previous view
6. if success → user can optionally save with a name
7. saved views appear in the synthesis panel alongside prebuilt views

### documenting available tables

the SQL editor should show a help/reference section listing:
- available table names (claims, people)
- column names for each table
- example queries (copy-paste the prebuilt view SQLs)

this is critical — users can't write queries if they don't know the schema.

---

## activating synthesis views

### the sidebar synthesis panel

lists all synthesis views:
- prebuilt views at the top (with descriptions)
- user-saved views below
- click to activate → runs the query, graph renders results
- currently active view is highlighted
- "deactivate" to return to normal perspective view

### switching between perspective and synthesis modes

when a synthesis view is active:
- the scope changes to omniscient (synthesis views need all claims)
- the graph shows synthesis results, not raw claims
- the perspective selector in the top bar shows the synthesis view name
- the legend might show different info (e.g., "edge width = witness count")

when deactivated:
- scope returns to whatever it was before
- graph returns to showing raw scoped claims

store the previous scope so you can restore it on deactivation.

---

## verify

### checklist

- [ ] prebuilt "omniscient" view shows all claims (same as omniscient scope)
- [ ] prebuilt "corroborated" view shows only edges with 2+ distinct perspectives
- [ ] prebuilt "self-reported" view shows only claims where reporter is participant
- [ ] prebuilt "third-party" shows the complement of self-reported
- [ ] custom SQL query runs and shows results in the graph
- [ ] SQL errors display gracefully (red error text, graph doesn't break)
- [ ] saving a custom view persists it across page reloads
- [ ] visual mapping: corroborated view shows thicker edges for more witnesses
- [ ] switching between synthesis view and perspective view doesn't break the graph
- [ ] deactivating a synthesis view restores the previous scope

### common mistakes

- not flattening array fields before loading into alasql → weird SQL behavior or errors
- not catching alasql errors → uncaught exception crashes the app
- forgetting to scope claims before passing to alasql → synthesis views ignore permissions
- hardcoding table creation/dropping → leftover tables from previous queries interfere
- not validating sourceId/targetId in results → graph tries to render edges to nonexistent nodes

---

**next:** [phase 6 — import/export + undo/redo](./06-import-export.md)
