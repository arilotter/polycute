# phase 1: foundation

goal: dev environment, type definitions, zustand store, localStorage persistence, permission system. no UI. by the end you should be able to open a browser console and create people, create claims, scope by perspective, and see everything survive a page reload.

---

## dev environment

### nix flake

write a `flake.nix` that provides a devShell with node 22 and pnpm. that's all you need. if you've never written a flake before, the pattern is:

- `inputs`: nixpkgs (use unstable for latest node) + flake-utils
- `outputs`: use `eachDefaultSystem` to make it work on linux and mac
- `devShells.default`: a `mkShell` with `nodejs_22` and `nodePackages.pnpm` in `buildInputs`

enter the shell with `nix develop`.

### project scaffold

inside the nix shell, use `pnpm create vite . --template react-ts` to scaffold the project. then install deps:

**runtime:** zustand, immer, d3-force, d3-selection, d3-zoom, d3-drag, alasql
**dev:** @types/d3-* (force, selection, zoom, drag), tailwindcss, @tailwindcss/vite

each dep and why:
- **zustand** — state management. like redux but you define a store as a plain object with functions. no action types, no reducers, no dispatch.
- **immer** — write "mutating" code that produces immutable updates. zustand has built-in immer middleware.
- **d3-*** — graph physics and SVG manipulation. we import specific modules, not all of d3.
- **alasql** — runs SQL on JS arrays in the browser. powers synthesis queries.
- **tailwindcss** — utility CSS. v4 uses CSS-based config, just `@import "tailwindcss"` in your CSS file.

### vite config

minimal: react plugin + tailwindcss plugin. nothing else needed.

### tsconfig

enable `strict: true` and `noUncheckedIndexedAccess: true`. the latter makes `array[0]` return `T | undefined` instead of `T`, forcing you to handle missing indices. catches real bugs.

### verify

`pnpm dev` should show a page. strip the template down to a dark background with "ships" text. if you see it, your env works.

---

## type definitions

create `src/types/index.ts`. every data structure lives here. read the PLAN.md data model section — it has the field-by-field breakdown. here's the conceptual guide to what you're defining and why.

### Person

the key design decisions:
- **`names: string[]`** not `name: string`. all names are equal. first one displays. different friend groups call people different things. search checks all of them.
- **`uuidAliases: string[]`** stores foreign UUIDs from imports. when you import alice's data and match her "bob" (uuid X) to your "bob" (uuid Y), X goes into Y's uuidAliases. next import from alice auto-matches.
- **`genderType: string`** not an enum. freeform. autocomplete suggests existing values ranked by usage.
- **`x, y, vx, vy`** are layout state saved by d3. they're on Person for convenience but they're NOT "data" — undo/redo ignores them, updatedAt doesn't change when they change.

### Claim

the atomic unit. "person `perspectiveId` says that `sourceId` has relationship `type` with `targetId`."

important: all three IDs can be different people, or the same person. alice (perspective) can say bob (source) is dating charlie (target). or alice can say alice is dating bob (self-reported). or alice can say bob is dating bob (weird but valid, don't restrict it).

`type` is freeform string, same as genderType. no predefined enum.

### type visual configs (RelationshipTypeConfig, GenderTypeConfig)

these map freeform type strings to visual properties (color, line style, shape). they're auto-created the first time a new type string is used, with colors from a curated palette. users can override any property.

important: `usageCount` tracks how many claims/people use this type. autocomplete uses this for ranking — most-used types appear first.

### PermissionScope

three modes: `"single"` (one person's PoV), `"multi"` (set of perspectives), `"omniscient"` (everything). this is the privacy boundary's config object.

### SynthesisView and VisualMapping

a named SQL query + config for how to map result columns to visual properties (edge color, width, opacity, etc.). `isBuiltin` distinguishes prebuilt views from user-created ones. the visual mapping system is described in detail in docs/05-synthesis.md.

### AppState

split into three conceptual layers:
1. **`data: DataState`** — people, claims, configs. participates in undo/redo and export. this is the "truth."
2. **view state** — scope, filters, anonymous mode, etc. persists across sessions but NOT in undo/redo history.
3. **UI state** — selected node, context menu position, interaction mode. ephemeral. doesn't persist at all.

this separation matters because undo should restore data without changing your zoom level or which panel is open.

### use Map, not arrays or plain objects

`Map<string, Person>` instead of `Person[]` because O(1) lookup by ID. instead of `Record<string, Person>` because Maps have cleaner APIs (`.has()`, `.values()`, `.size`).

**pitfall:** Maps don't JSON.stringify natively. you need custom serialization (see persistence section below).

---

## zustand store

create `src/store/useStore.ts`.

### the pattern

zustand stores are created with `create()`. you pass a function that receives `set` (to update state) and `get` (to read current state), and returns an object with state + actions:

```typescript
const useStore = create<State & Actions>()(
  subscribeWithSelector(
    immer((set, get) => ({
      // state fields...
      // action methods...
    }))
  )
);
```

**middleware stacking order matters:** `subscribeWithSelector` wraps `immer` wraps the store function. `subscribeWithSelector` lets you subscribe to specific slices of state (needed for auto-save). `immer` lets you write direct mutations inside `set()`.

### actions to implement

refer to the StoreActions interface in PLAN.md. the important patterns:

**addPerson / addClaim:** generate a UUID, create the object, `set((s) => { s.data.people.set(id, person) })`. after creating, call `ensureGenderTypeConfig` / `ensureRelTypeConfig` to auto-create visual configs if the type string is new.

**addClaim with `mutual` option:** when mutual is true, create TWO claims — the original and a copy with sourceId/targetId swapped. they're independent after creation. deleting one doesn't delete the other.

**deletePerson cascade:** when deleting a person, iterate all claims and delete any where the person appears as perspectiveId, sourceId, OR targetId. if you forget one of these three checks, you'll have orphan claims referencing a deleted person.

**ensureRelTypeConfig / ensureGenderTypeConfig:** check if a config exists for the type string. if not, auto-create one using the color palette (next unused index). this is how freeform types get visual properties without a setup step.

**getScopedClaims:** THE privacy boundary. reads `scope` from state, filters claims accordingly. everything downstream calls this, never reads `data.claims` directly.

**updateNodePosition:** updates x/y/vx/vy on a person. does NOT update `updatedAt` — layout is not data.

### pitfalls

1. **don't call `get()` inside a `set()` callback.** inside `set((s) => { ... })`, use `s` to read state. `get()` reads the OLD state before the mutation.

2. **immer + Map requires immer >= 10.** older versions don't proxy Maps correctly and mutations silently no-op. check your version.

3. **`subscribeWithSelector` is required for selective subscriptions.** without it, `useStore.subscribe(selector, callback)` throws.

---

## localStorage persistence

create `src/data/storage.ts`.

### the serialization problem

`JSON.stringify(new Map(...))` produces `"{}"`. you need to convert Maps to plain objects before serializing and back after deserializing. write `mapToObject` and `objectToMap` helpers.

same issue with `Set` — convert to/from arrays.

### what to save

two separate localStorage keys:
1. **data state** (people, claims, configs, synthesis views) — this is the "database"
2. **view state** (scope, filters, anonymous mode, legend visibility) — user preferences

they're separate because data gets imported/exported and participates in undo/redo. view state doesn't.

### debounced auto-save

don't write to localStorage on every mutation. debounce with ~500ms delay. rapid operations (typing, dragging) batch into one write.

### wiring it up

create a `src/data/persistence.ts` module with an `initPersistence()` function that:
1. loads saved data state from localStorage → `loadDataState` into the store
2. loads saved view state → merge into store
3. subscribes to `state.data` changes → debounced save
4. subscribes to view state changes → save

call `initPersistence()` once in `main.tsx` before rendering.

### pitfall

localStorage has a ~5-10MB quota per origin. the ships dataset is tiny (~100KB) so you won't hit it. but wrap saves in try/catch anyway — if someone has a lot of browser extensions eating their quota, a save failure shouldn't crash the app.

---

## permission gate

create `src/data/permissions.ts`. this module is **deliberately isolated**: pure functions, no imports from zustand/react/browser APIs.

### functions to implement

- **`scopeClaims(claims, scope)`** — filter claims by PermissionScope. this is the core privacy function. switch on scope.mode: omniscient returns everything, single filters by one perspectiveId, multi filters by a set.
- **`canViewClaim(claim, scope)`** — per-claim check. same logic as scopeClaims but for a single claim.
- **`canRunSynthesis(scope)`** — v1: always returns true. v2: check auth.
- **`validateScope(requestedScope, userId?)`** — v1: pass-through. v2: downgrade unauthorized scopes.

### why this is separate

this exact file moves to the server in v2. no changes needed — it's already pure functions with no browser dependencies. the only difference is that v2 fills in the auth checks that v1 stubs out.

**the grep rule:** if you `grep -r "perspectiveId"` and find filtering logic anywhere OUTSIDE this module, that's a privacy bug. all perspective scoping goes through `scopeClaims`.

---

## verify everything works

expose the store on `window` temporarily. open browser console. run through this sequence:

1. create 3 people (alice, bob, charlie) with different gender types
2. create claims: alice says alice→bob romantic, alice says bob→charlie friends, bob says bob→alice romantic
3. set scope to alice's perspective → getScopedClaims should return 2
4. set scope to bob's perspective → getScopedClaims should return 1
5. set scope to omniscient → getScopedClaims should return 3
6. reload the page → all data should still be there
7. check dev tools → Application → localStorage: you should see your serialized data

### checklist

- [ ] pnpm dev starts clean
- [ ] person creation generates UUIDs and auto-creates gender type config
- [ ] claim creation auto-creates relationship type config with palette color
- [ ] addClaim with mutual: true creates TWO claims
- [ ] deletePerson cascade-deletes all associated claims
- [ ] getScopedClaims filters correctly for single/multi/omniscient
- [ ] data survives page reload
- [ ] wipeLayout nulls out all position fields

### common mistakes

- forgot subscribeWithSelector middleware → subscribe with selector throws
- immer < 10 → Map mutations silently fail
- calling get() inside set() → reads stale state
- forgot to cascade-delete claims on person deletion → orphan claims
- forgot to serialize Maps → localStorage contains empty objects

---

## what you have after phase 1

the entire data layer. no UI beyond a dark rectangle. but you can create the full data model, scope by perspective, and everything persists. the rest of the app is UI on top of this.

**next:** [phase 2 — graph visualization](./02-graph.md)
