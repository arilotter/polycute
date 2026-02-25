# phase 4: interaction

goal: full editing workflow. right-click menus, add-relationship flow with mutual toggle, inline person creation, detail panels, freeform type autocomplete, interview mode for rapid data entry. by the end, all CRUD operations are doable through the UI.

---

## context menus

### the pattern

context menus are react components, not d3 elements. they're portaled to `document.body` and positioned absolutely at the right-click coordinates.

**data flow:**
1. d3 detects right-click on a node/edge/background
2. d3 calls a store action: `setContextMenu({ x, y, target: { kind: "node", personId } })`
3. react renders a `<ContextMenu>` component based on `contextMenu` state
4. user clicks a menu item → store action → menu dismissed

**positioning:** use the mouse event's `clientX/clientY` for screen coordinates. watch out for menus going off-screen at edges — clamp to viewport bounds.

**dismissal:** click outside, press escape, or any menu action should call `setContextMenu(null)`.

### node context menu

options:
- **view details** → opens detail panel for this person
- **add relationship** → enters relationship creation mode (see below)
- **rename** → opens inline name editor or focuses name field in detail panel
- **delete** → confirmation dialog, then `deletePerson(id)` (cascades claims)

### edge context menu

options:
- **view details** → opens detail panel for this claim
- **change type** → inline dropdown to change the claim's type
- **delete** → `deleteClaim(id)`, no confirmation needed (it's less destructive than deleting a person)

### background context menu

options:
- **add person** → opens person creation form
- **reset view** → set scope to omniscient, clear selection

---

## add-relationship flow

this is a multi-step interaction. it uses the `interactionMode` state to track where you are in the flow.

### the state machine

```
normal
  → user right-clicks node, picks "add relationship"
  → prompt: type selector (freeform input with autocomplete)
  → user types/selects a relationship type

selecting-relationship-target { sourceId, type }
  → cursor changes (crosshair or custom)
  → optional: preview line follows mouse from source node
  → user clicks another node

  on click target node:
    → addClaim(currentPerspectiveId, sourceId, targetId, type, { mutual })
    → return to normal mode
    → graph reheats gently

  on escape:
    → cancel, return to normal mode
```

**who is the perspective?** the claim is always created under the **currently active perspective**. if you're viewing alice's perspective and add a relationship, it's alice's claim. if you're in omniscient mode, you need to prompt for which perspective to use (or default to... something. think about this UX.)

**pitfall:** what if you're in omniscient mode and try to add a relationship? you need to know whose perspective it belongs to. options:
- require the user to select a perspective first
- show a quick perspective picker as part of the relationship creation flow
- use the most recently used perspective

### mutual toggle

part of the relationship creation flow. when the user picks the type, also show a "mutual" checkbox. if checked, `addClaim` creates both A→B and B→A.

the checkbox should default based on the type — "romantic" is usually mutual, "wants" usually isn't. but this is just a default hint, not enforced. the user can always toggle.

you could build the default-mutual heuristic later. for v1, just default to unchecked.

---

## inline person creation

when the user is typing a person name (in the relationship flow or in interview mode), and the name doesn't match any existing person, offer to create a new person inline.

**the UX:**
1. user types "diana" in the target field
2. autocomplete shows existing people matching "diana" (searches ALL names, not just display names)
3. if no match, show an option at the bottom: "create new person: diana"
4. clicking it calls `addPerson(["diana"], "unknown")` with a default gender type
5. the new person is immediately usable as a relationship target
6. a node for them appears in the graph

**pitfall:** matching should be fuzzy and case-insensitive. "Diana" and "diana" should match. but don't be too aggressive — "di" matching "diana" is fine for autocomplete, but auto-creating on partial match is dangerous.

---

## freeform type autocomplete

both relationship types and gender types use the same pattern: freeform text input with autocomplete dropdown.

**how it works:**
1. user types in an input field
2. as they type, filter existing types by substring match (case-insensitive)
3. rank results by `usageCount` (most-used first)
4. if the typed string doesn't exactly match any existing type, show "create new type: [typed string]" option
5. selecting an existing type uses it. selecting "create new" uses the raw string (config auto-creates via `ensureRelTypeConfig` / `ensureGenderTypeConfig`).

**the dropdown component** is reusable — same component for person name autocomplete, relationship type autocomplete, and gender type autocomplete. the only difference is the data source and what happens on selection.

consider building a generic `AutocompleteInput` component that takes:
- `options: { label: string, value: string, count?: number }[]`
- `onSelect: (value: string) => void`
- `onCreateNew: (text: string) => void`
- `placeholder: string`

---

## detail panels

slide-out panel or sidebar section that shows all metadata for a person or claim.

### person detail panel

- **names:** list of all names, reorderable (drag or arrow buttons). add/remove names. first name in list = display name.
- **gender type:** freeform input with autocomplete
- **location:** text input
- **social media link:** text input (URL)
- **notes:** multiline text input
- **tags:** tag input (see phase 7 for full tag system, but the input can be built now)
- **claims:** list of all claims involving this person in the current scope. each claim shows source→target, type, perspective. clickable to open claim detail.

### claim detail panel

- **perspective:** who reported this (display name, not editable — changing perspective means it's a different claim)
- **source / target:** display names. could be editable (changing source/target is rare but possible)
- **type:** freeform input with autocomplete
- **start date / end date:** date inputs. use native `<input type="date">` for v1.
- **notes:** multiline text input

### editing pattern

all fields are editable inline. when a field changes, call the corresponding store action (`updatePerson` / `updateClaim`). debounce text inputs (~500ms) so you're not firing a store update on every keystroke.

---

## keyboard shortcuts

implement a `useKeyboardShortcuts` hook that listens for keydown events on the document.

**important:** shortcuts should only fire when no input/textarea is focused. otherwise typing "a" in a text field triggers "add person." check `document.activeElement` tag name before handling.

refer to the keyboard shortcuts table in PLAN.md for the full list. the phase 4 shortcuts are:
- `a` → add person
- `r` → add relationship mode
- `esc` → cancel current mode / close panel
- `f` → toggle freeze
- `h` → toggle legend
- `delete` → delete selected node/edge (with confirmation for nodes)

---

## interview mode

dedicated UX for rapid data entry during friend interviews.

### entering interview mode

button in top bar or `i` keyboard shortcut. prompts to select who you're interviewing (person autocomplete — can create new if they don't exist yet). once selected:
- perspective locks to that person
- interview panel appears (replaces or overlays the sidebar)
- normal graph interactions still work in the background

### the interview panel

a streamlined form with three fields:
1. **person** (who are they talking about) — autocomplete input, creates new people inline
2. **type** (what's the relationship) — autocomplete input
3. **mutual** — checkbox

**the flow is designed for keyboard-only speed:**
- focus starts in person field
- type name → tab → type relationship → tab → toggle mutual → enter
- enter creates the claim and clears the fields
- focus returns to person field
- repeat

**source defaults to the interviewee** but can be changed. sometimes alice says "bob and charlie are dating" — in that case source=bob, target=charlie, perspective stays alice. add a small "from" field that defaults to the interviewee but is editable.

### session log

below the form, show a list of everything added this session:
- "alice → bob (romantic)" with an ✕ button to undo/delete
- most recent at top
- this gives immediate feedback and easy correction

### ending interview

"end interview" button closes the panel, unlocks perspective, returns to normal mode. the claims persist — they're already in the store.

### pitfalls

- **don't forget the "from" override.** if every claim's source is always the interviewee, you can't record third-party observations ("bob and charlie are dating" from alice's PoV where source=bob, target=charlie).
- **autocomplete speed matters a lot here.** if the dropdown is laggy, the whole interview flow feels bad. make sure the autocomplete filters quickly (it's just array.filter on a small dataset, should be instant).
- **tab order.** the three fields must be tabbable in order. test that tab moves focus correctly through person → type → mutual → add button.

---

## verify

### checklist

- [ ] right-click a node → context menu appears at cursor position
- [ ] right-click an edge → different context menu appears
- [ ] context menu dismisses on click-outside and escape
- [ ] "add relationship" → type selector → click target → claim created
- [ ] claim appears as an edge in the graph immediately
- [ ] mutual toggle creates two claims (check store — claims map size should increase by 2)
- [ ] typing a new person name in autocomplete → "create new" option appears
- [ ] creating a new person inline → node appears in graph
- [ ] type autocomplete ranks by usage count
- [ ] detail panel shows correct data, edits persist
- [ ] keyboard shortcuts work (a, r, esc, f, h)
- [ ] shortcuts don't fire when typing in an input field
- [ ] interview mode: can rapid-fire enter 10+ claims without touching the mouse
- [ ] interview mode: session log shows all entries with undo
- [ ] interview mode: "from" field defaults to interviewee but can be changed

### common mistakes

- context menu positioned in SVG coordinates instead of screen coordinates → appears in the wrong place when zoomed/panned
- forgetting to set perspectiveId on new claims → orphan claims with no perspective
- autocomplete searching only first name instead of all names → can't find people by alias
- keyboard shortcuts firing inside text inputs → typing "a" opens "add person" instead of typing "a"
- interview mode not clearing fields after enter → have to manually clear each time

---

**next:** [phase 5 — synthesis engine](./05-synthesis.md)
