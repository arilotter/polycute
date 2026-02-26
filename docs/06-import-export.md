# phase 6: import/export + undo/redo

goal: data safety and portability. export the whole database or a single perspective. import a friend's perspective with smart person matching. undo/redo for all data mutations. by the end, data loss is nearly impossible and friends can contribute their own perspectives.

---

## full database export

### what gets exported

everything in DataState: people, claims, type configs, synthesis views. also include layout positions (x/y/vx/vy on people) so the graph looks the same when re-imported.

### format

```json
{
  "version": 1,
  "exportedAt": "2026-02-25T...",
  "people": [...],
  "claims": [...],
  "relationshipTypeConfigs": [...],
  "genderTypeConfigs": [...],
  "synthesisViews": [...]
}
```

the `version` field is for future schema migrations. if you change the data model later, bump the version and write a migration function.

### implementation

serialize DataState (Maps → plain objects/arrays), wrap in the export envelope, trigger a download. use `URL.createObjectURL(new Blob([json]))` + a temporary `<a>` element with `download` attribute.

filename: `polycute-export-{timestamp}.json`

### full database import

file upload → parse JSON → validate structure (check version, required fields exist) → show confirmation dialog ("this will replace all existing data") → load into store via `loadDataState()`.

validation matters: if someone uploads a corrupted or wrong file, show a helpful error. check that people have ids and names, claims have perspectiveId/sourceId/targetId, etc. don't just blindly load whatever comes in.

---

## per-perspective export

### what gets exported

one person's view of the world:
- the perspective owner (Person object)
- all claims where `perspectiveId === owner.id`
- all people referenced in those claims (anyone appearing as sourceId or targetId)

### format

```json
{
  "version": 1,
  "exportedAt": "...",
  "perspectiveId": "uuid-of-perspective-owner",
  "perspectiveName": "alice",
  "people": [...],
  "claims": [...]
}
```

### the workflow

1. user selects a person in the UI
2. clicks "export perspective"
3. tool gathers their claims + referenced people
4. downloads as `ships-perspective-{name}-{timestamp}.json`

this file can be given to a friend to review, or imported into another instance.

---

## per-perspective import

this is the most complex flow in the app. it involves matching imported people against existing people, handling name mismatches, and avoiding duplicates.

### the import pipeline

```
upload JSON
    ↓
parse + validate structure
    ↓
UUID alias resolution (automatic matches)
    ↓
fuzzy name matching (suggested matches)
    ↓
matching screen (user confirms/corrects)
    ↓
remap claim IDs to canonical UUIDs
    ↓
merge into store (dedup claims, add new people)
```

### step 1: UUID alias resolution

for each person in the import, check if their UUID appears in ANY existing person's `uuidAliases` array. if yes, that's an automatic match — no user intervention needed.

this handles re-imports: the first time you import alice's data, you manually match her people to yours. their UUIDs get stored in uuidAliases. the second time you import from alice, everything auto-matches.

### step 2: fuzzy name matching

for people that didn't match via UUID alias, try name matching:
- compare the imported person's names (all of them) against existing people's names (all of them)
- case-insensitive substring match, or better: a simple string distance metric (Levenshtein, or just normalize and compare)
- rank matches by confidence

for each imported person, produce:
- **auto-match** (high confidence): exactly one existing person shares an exact name
- **suggestions** (medium confidence): one or more existing people have similar names
- **no match**: nobody looks similar → probably a new person

### step 3: the matching screen

a UI that shows each imported person and asks the user to confirm the match:

```
┌──────────────────────────────────────────────────────┐
│ import: alice's perspective (15 people, 42 claims)   │
│                                                      │
│ ┌──────────────────────────────────────────────────┐ │
│ │ "bobby"  →  match: bob (bobby, robert) ✓ auto    │ │
│ │ "charlie" → match: charlie ✓ auto                │ │
│ │ "di"     →  suggestions: diana? danielle?  [▼]   │ │
│ │ "frank"  →  no match found  [create new]         │ │
│ └──────────────────────────────────────────────────┘ │
│                                                      │
│ [import]  [cancel]                                   │
└──────────────────────────────────────────────────────┘
```

for each person:
- auto-matched: shown with green checkmark. user can override.
- suggested: dropdown of possible matches + "create new person" option.
- no match: default to "create new." user can manually search/select an existing person.

### step 4: remap and merge

once matching is confirmed:
1. for each matched person: add the imported UUID to the existing person's `uuidAliases`. add any new names from the import to the existing person's `names` array (if not already present).
2. for each new person (no match): create them in the store with their imported data.
3. remap all claim IDs: replace imported sourceId/targetId/perspectiveId with the canonical (matched) UUIDs.
4. deduplicate claims: for each remapped claim, check if an identical claim already exists (same perspectiveId, sourceId, targetId, type). if yes, skip it (or update metadata if the imported version is newer).
5. add non-duplicate claims to the store.

### pitfalls

- **don't forget to remap perspectiveId too.** if the perspective owner was matched to an existing person, the imported claims' perspectiveId must point to the existing person's UUID.
- **name merge conflicts.** if the imported "bob" has names ["bobby"] and your "bob" has names ["bob", "robert"], the merge should produce ["bob", "robert", "bobby"]. don't overwrite existing names.
- **what if someone was deleted locally but appears in an import?** create them again. imports should be additive — they add data, they don't enforce deletions.

---

## SVG export

capture the current graph viewport as an SVG file.

### approach

the graph is already SVG. you can serialize the SVG element directly:
1. clone the SVG element (don't modify the live one)
2. inline any CSS styles that affect SVG appearance (tailwind classes won't be in the exported file)
3. add the legend as SVG elements within the export
4. optionally apply anonymous names
5. serialize to string via `new XMLSerializer().serializeToString(svg)`
6. trigger download

### pitfall

CSS styles applied via classes (e.g., from tailwind) won't be embedded in the SVG file. SVG exports need inline styles on every element, or a `<style>` block inside the SVG. you'll need to compute and inline the relevant styles during export.

---

## PNG export

rasterize the SVG to a bitmap image.

### approach

1. serialize the SVG to a data URL: `"data:image/svg+xml;charset=utf-8," + encodeURIComponent(svgString)`
2. create an `Image()` element, set its src to the data URL
3. on image load, draw it to a `<canvas>` at the desired resolution
4. `canvas.toDataURL("image/png")` gives you the PNG
5. trigger download

### resolution

offer 1x, 2x, 4x multipliers. for a 1920x1080 viewport, 2x gives you a 3840x2160 PNG. 4x is useful for print or high-DPI displays.

### pitfall

if any SVG elements reference external resources (images, fonts), the Image→Canvas pipeline will taint the canvas and `toDataURL` will throw a security error. keep everything self-contained — no external resources in the SVG. embed fonts as data URLs if needed.

---

## undo/redo

### the model

snapshot-based. on every data mutation, capture a full copy of DataState. store snapshots in an array with an index pointer.

```
history: DataState[] = [snapshot0, snapshot1, snapshot2, ...]
historyIndex: 2 (pointing to current state)
```

**undo:** if historyIndex > 0, restore history[historyIndex - 1], decrement index.
**redo:** if historyIndex < history.length - 1, restore history[historyIndex + 1], increment index.
**new mutation:** take snapshot, push to history, truncate any future entries beyond the current index.

### what gets snapshotted

ONLY DataState: people, claims, type configs, synthesis views. NOT view state (scope, zoom, filters) and NOT layout (x/y/vx/vy).

this means undoing won't change your zoom level or which perspective you're viewing. it only restores data.

### where layout fits

node positions (x/y/vx/vy) are on Person objects, which are in DataState. but we explicitly said layout doesn't participate in undo/redo. two options:

1. **snapshot strips positions:** when taking a snapshot, deep-copy DataState but null out x/y/vx/vy. when restoring, merge the snapshot with current positions (keep current x/y, restore everything else).

2. **snapshot includes positions but they're ignored on restore:** restore everything EXCEPT x/y/vx/vy, which keep their current values.

option 2 is simpler to implement. on restore, iterate people and re-apply current positions.

### implementation location

implement as zustand middleware or as a wrapper around the store's data-mutating actions. the pattern:

- wrap every data-mutating action (addPerson, updatePerson, deletePerson, addClaim, etc.)
- before the mutation: push current DataState snapshot to history
- after: no extra work needed (the mutation IS the new current state)

or: use zustand's `temporal` middleware (zustand has a community middleware for this). but rolling your own is straightforward and gives you full control.

### keyboard bindings

`ctrl+z` (undo) and `ctrl+shift+z` (redo). remember the rule from phase 4: don't fire shortcuts when an input is focused... EXCEPT ctrl+z should work in inputs too (for undoing text edits). this requires nuance:
- when an input is focused: let the browser handle ctrl+z (undo text)
- when nothing is focused: handle ctrl+z as data undo

or: always handle ctrl+z as data undo, and use a different key for text undo. this is a UX decision.

### pitfall: snapshot size

each snapshot is a deep copy of all data. with a few hundred people and a few thousand claims, each snapshot is maybe 50-100KB. unlimited history of 1000 edits = 50-100MB. this fits in memory easily but might strain localStorage if you try to persist history.

for v1: keep history in memory only (lost on page reload). this is fine — undo/redo is for "oops I just deleted alice" within a session, not for time-traveling across sessions.

future: persist history to localStorage or IndexedDB if needed.

---

## verify

### checklist

- [ ] full export downloads a valid JSON file with all data
- [ ] full import loads the data and replaces existing state
- [ ] full import validates structure (rejects garbage files)
- [ ] perspective export includes only the selected person's claims + referenced people
- [ ] perspective import shows matching screen with auto-matched and suggested matches
- [ ] UUID alias matching works on re-import (no matching screen for previously matched people)
- [ ] imported names get added to existing person's names array
- [ ] duplicate claims get skipped during import
- [ ] SVG export produces a valid SVG file that opens in a browser/inkscape
- [ ] PNG export produces a raster image at the correct resolution
- [ ] undo reverts the last data mutation
- [ ] redo re-applies the last undone mutation
- [ ] undo doesn't change view state (zoom, scope, filters)
- [ ] ctrl+z and ctrl+shift+z work
- [ ] multiple consecutive undos walk back through history correctly

### common mistakes

- forgetting to remap perspectiveId during import → claims point to wrong person
- not deep-copying for snapshots → undo "restores" the same object reference (no actual change)
- Map serialization bugs in export → Maps become empty objects in JSON
- SVG export with non-inlined styles → exported SVG looks wrong (no colors, no fonts)
- PNG export with external resources → canvas tainted, toDataURL throws

---

**next:** [phase 7 — polish](./07-polish.md)
