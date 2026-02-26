# phase 3: perspective system

goal: switch between people's perspectives, see only what they reported, combine multiple perspectives. by the end, you can choose a person to show only their view of the world, and the graph updates smoothly without resetting.

---

## how perspectives work conceptually

every claim has a `perspectiveId` — the person who reported it. when you view alice's perspective, you see ONLY claims where `perspectiveId === alice.id`. you don't see bob's claims, even if they mention alice.

this means two different people can describe the same relationship differently:
- alice says "bob→charlie: romantic"
- dave says "bob→charlie: friends"

both exist in the database. alice's view shows her version. dave's view shows his. omniscient mode shows both (as separate edges).

**nodes are derived from edges.** when viewing a perspective, you don't show all people — you show only people who appear in visible claims (as source or target). if alice has no claims about dave, dave doesn't appear in alice's view.

---

## the data flow

```
user selects perspective(s)
         ↓
store.setScope({ mode, perspectiveIds })
         ↓
getScopedClaims() filters by scope (calls scopeClaims from permissions.ts)
         ↓
derive visible nodeIds: union of all sourceId and targetId from scoped claims
         ↓
pass scoped claims + visible people to useD3Graph
         ↓
hook diffs against current simulation → incremental update
         ↓
graph smoothly transitions to show only the relevant subgraph
```

the key insight: the graph hook doesn't know about perspectives. it just receives a set of claims and people. the perspective filtering happens upstream (in the store's `getScopedClaims`). this separation means the graph code never needs to understand the permission model.

---

## UI for perspective selection

### top bar: active perspective indicator

show what you're currently viewing:
- "viewing: alice's perspective" (single mode)
- "viewing: alice + bob" (multi mode)
- "viewing: everyone" (omniscient mode)

include a dropdown to quick-switch to any person's perspective. the dropdown lists all people (display name from names[0]).

### sidebar: people panel with checkboxes

each person in the people list gets a checkbox. checking/unchecking a person adds/removes them from the perspective set.

**interaction with scope modes:**
- unchecking all boxes → switch to omniscient (show everything)
- checking one box → single mode
- checking multiple → multi mode
- "select all" button → omniscient
- "deselect all" button → omniscient (same effect as select-all, since no selection = show everything)

alternatively, you could make "deselect all" show nothing. think about what's more useful for the operator. probably omniscient-as-default makes more sense — you actively narrow down by selecting perspectives rather than opting in.

### left-clicking nodes

clicking a node in the graph toggles that person in the perspective selection. this is the fastest way to explore: "what does alice see? now what does bob see? what do they both see together?"

---

## deriving visible nodes

once you have scoped claims, you need to determine which nodes to show. the rule:

**show any person who appears as `sourceId` or `targetId` in any visible claim.**

```
visibleNodeIds = new Set()
for each scoped claim:
  visibleNodeIds.add(claim.sourceId)
  visibleNodeIds.add(claim.targetId)
```

note: the perspective owner might not appear as source/target in any of their claims (e.g., they only report third-party relationships like "bob→charlie: dating"). in that case, the perspective owner's node won't be visible. this is correct — they're an observer, not a participant. if you want to always show the perspective owner, explicitly add their ID to the visible set.

---

## graph updates on perspective change

when the scope changes, the scoped claims and visible nodes change. the graph hook receives new data and needs to update.

this uses the same incremental update mechanism from phase 2:
1. diff new nodes against current simulation nodes
2. remove nodes that are no longer visible (they'll smoothly disappear if you fade them out first, or just vanish if you prefer)
3. add new nodes that appeared
4. update links
5. reheat gently

**the visual effect:** when you switch from alice's perspective to bob's, some nodes/edges fade away and new ones appear. the nodes that were in both views stay roughly where they were. this feels smooth and keeps the user oriented.

**pitfall:** if you aggressively remove nodes from the simulation, the remaining nodes snap into a very different layout because the force balance changed. consider keeping "ghost" nodes briefly (zero opacity, still in simulation) to maintain layout stability during transitions, then removing them after a short delay. this is an optional polish though — try without it first.

---

## omniscient vs synthesis views

omniscient mode (`scope.mode === "omniscient"`) shows ALL claims from ALL perspectives. this is NOT the same as a synthesis view.

in omniscient mode:
- if alice says "bob→charlie: romantic" and dave says "bob→charlie: friends", you see TWO edges between bob and charlie (different types, different perspectives)
- every claim is a separate edge

in a synthesis view (e.g., corroborated):
- the synthesis SQL aggregates across perspectives
- you might see ONE edge between bob and charlie with metadata like "2 witnesses"
- the edges are derived from query results, not raw claims

the graph hook doesn't care which mode produced the data — it just renders whatever edges it receives. but the edges come from different pipelines:
- perspective/omniscient → `getScopedClaims()` → raw claims as edges
- synthesis view → alasql query → query result rows mapped to edges

this is wired up in phase 5 (synthesis engine). for now, just make sure the graph hook accepts any array of edge-like objects.

---

## multi-perspective edge display

in multi mode (multiple perspectives selected), you might see multiple claims between the same pair from different perspectives. these should render as separate edges (offset curves, like the multi-edge handling from phase 2).

optionally: visually distinguish which perspective each edge comes from. ideas:
- label the edge with the perspective owner's name
- use a secondary color tint per perspective
- show perspective info in tooltip on hover

this is optional for v1 — the raw multi-edge display is sufficient.

---

## verify

### checklist

- [ ] selecting one person's perspective shows only their claims
- [ ] nodes not involved in any visible claims disappear
- [ ] selecting multiple perspectives shows claims from all of them
- [ ] omniscient mode shows all claims
- [ ] switching perspectives doesn't reset node positions for nodes that persist across views
- [ ] clicking a node toggles its perspective in the selection
- [ ] the active perspective indicator in the top bar updates correctly
- [ ] empty perspective (person has no claims) shows a meaningful empty state, not a broken graph

### common mistakes

- showing all people regardless of claims → nodes with no edges floating in space
- forgetting to add targetId to visible nodes → one-sided edges
- full simulation restart on perspective change → nodes scatter every time you click
- not handling the "no claims" case → graph renders nothing but no message to the user

---

**next:** [phase 4 — interaction](./04-interaction.md)
