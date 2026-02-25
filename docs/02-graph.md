# phase 2: graph visualization

goal: nodes and edges on screen, driven by d3 force simulation. zoom/pan/drag. freeze/unfreeze. legend. incremental updates that don't reset the whole layout. by the end you should see your data as a living, draggable graph.

---

## the d3+react contract

this is the hardest integration in the project. get the mental model right or you'll fight it forever.

**react and d3 both want to own the DOM.** react renders declaratively from state. d3 manipulates the DOM imperatively. if they both try to manage the same elements, they'll overwrite each other.

**the solution: give them separate territories.**
- react renders ALL chrome: sidebar, panels, menus, top bar, buttons
- react renders a single `<svg>` element and hands d3 a ref to it
- d3 owns EVERYTHING inside that SVG. react never touches it.
- they communicate through zustand state, not through the DOM

this means: no JSX inside the graph. no react components for nodes or edges. d3 creates `<g>`, `<circle>`, `<line>`, `<text>` elements using `d3-selection`. react doesn't know or care what's inside the SVG.

---

## GraphView component

this is the react side. it's thin — just a container.

the component renders an `<svg>` with a ref. it passes data + config to the `useD3Graph` hook. the hook does all the work.

```
GraphView.tsx:
  const svgRef = useRef<SVGSVGElement>(null)
  const people = useStore(s => s.data.people)
  const scopedClaims = useStore(s => s.getScopedClaims())
  const relConfigs = useStore(s => s.data.relationshipTypeConfigs)
  const genderConfigs = useStore(s => s.data.genderTypeConfigs)

  useD3Graph(svgRef, people, scopedClaims, relConfigs, genderConfigs)

  return <svg ref={svgRef} className="w-full h-full" />
```

that's basically the whole component. read state, pass to hook, render SVG.

**pitfall:** use zustand selectors that return stable references. `getScopedClaims()` returns a new array on every call — this means the hook's dependency array changes every render. you need to memoize or use a comparison function. options:
- `useMemo` with the scope + claims as deps
- zustand's `useShallow` selector
- compare by value in the hook before diffing

---

## useD3Graph hook

this is the big one. it encapsulates all d3 imperative logic.

### simulation lifecycle

the force simulation is created ONCE and stored in a `useRef`. it persists across renders. this is critical — if you recreate the simulation on every render, nodes jump back to random positions.

```
const simulationRef = useRef<d3.Simulation>(null)

on first mount:
  create simulation with forces
  store in ref

on data change:
  DON'T destroy and recreate
  DO mutate the existing simulation's nodes/links arrays
  reheat gently: simulation.alpha(0.3).restart()

on unmount:
  simulation.stop()
```

### forces to configure

- **forceLink** — pulls connected nodes together. set link distance (try 100-150). use claim IDs as link identifiers.
- **forceManyBody** — repulsion between all nodes. negative strength (try -300). prevents node overlap.
- **forceCenter** — pulls everything toward the SVG center. very weak (strength 0.05ish). prevents drift.
- **forceCollide** — collision radius per node. prevents labels from overlapping. radius = node size + padding.

### the tick function

every simulation tick (up to 300 per restart, decaying over time), d3 recalculates node positions. your tick handler reads the new x/y positions and updates the SVG elements:

```
simulation.on("tick", () => {
  // update node positions
  nodeSelection.attr("transform", d => `translate(${d.x}, ${d.y})`)

  // update edge positions
  linkSelection
    .attr("x1", d => d.source.x).attr("y1", d => d.source.y)
    .attr("x2", d => d.target.x).attr("y2", d => d.target.y)
})
```

**pitfall:** d3 force simulation mutates the node objects directly (adds x, y, vx, vy). your Person objects in zustand will have their positions set by d3 during simulation. save these periodically to zustand for layout persistence (debounce — don't save on every tick).

---

## incremental updates (critical for UX)

**the problem:** when data changes (add/remove person or claim), you need to update the simulation without resetting everything. if you naively replace all nodes, every node jumps to a random position and settles again. horrible UX.

**the solution:** diff and mutate in place.

when new data arrives from zustand:

1. **diff nodes:** compare current simulation.nodes() against new people list
   - new person? push a new node object into the simulation's nodes array. set initial x/y near center (or near a connected node if possible).
   - removed person? splice them out of the array.
   - existing person? leave them alone (keep their current x/y).

2. **diff links:** same pattern for simulation.force("link").links()
   - new claim? push new link.
   - removed claim? splice out.
   - existing claim? leave it (or update if type changed).

3. **reheat gently:** `simulation.alpha(0.3).restart()`. alpha of 0.3 is warm but not hot — nodes adjust slightly without flying everywhere. compare to alpha of 1.0 which is a full restart.

**pitfall:** d3's forceLink identifies nodes by reference. when you create a new link, `source` and `target` must be references to objects in the simulation's nodes array, OR use `.id()` accessor. the `.id()` approach is cleaner:

```
forceLink(links).id(d => d.id)
```

then links can use `{ source: "uuid-123", target: "uuid-456" }` and d3 resolves the references automatically.

---

## SVG structure

the SVG should contain:

```xml
<svg>
  <defs>
    <!-- one arrowhead marker per relationship type color -->
  </defs>
  <g class="zoom-container">   <!-- d3-zoom transforms this group -->
    <g class="edges">           <!-- all edges render here -->
    </g>
    <g class="nodes">           <!-- all nodes render here, AFTER edges so they're on top -->
    </g>
  </g>
</svg>
```

**edges before nodes in DOM order** = nodes render on top of edges. SVG has no z-index; paint order is DOM order.

### node rendering

each node is a `<g>` group containing a shape + text label:

- **shape** comes from GenderTypeConfig: circle, rectangle, diamond, hexagon. use SVG `<path>` with pre-computed path strings for each shape. fill color from the config.
- **text label** below or beside the shape. person's display name (first element of names[]).

### edge rendering

each edge is a `<g>` group containing:

- **invisible hit area:** a thick (20px) transparent line for click targeting. without this, clicking a 2px line is miserable.
- **visible line:** styled per RelationshipTypeConfig (color, width, dash pattern).
- **arrowhead:** SVG marker on the line end. define markers in `<defs>`, one per color. reference via `marker-end` attribute.

**multi-edge handling:** when two or more claims exist between the same pair of people, straight lines overlap. offset them as quadratic bezier curves. use `<path>` with a `d` attribute like `M x1 y1 Q cx cy x2 y2` where the control point is offset perpendicular to the line. the offset amount = edge index * some spacing value.

**ended relationships:** if a claim has endDate set, apply the `endedOpacity` from its type config and optionally switch to `endedLineStyle`. use the `opacity` attribute on the edge group.

---

## zoom and pan

use d3-zoom. apply the zoom transform to the `zoom-container` group.

```
d3.zoom()
  .scaleExtent([0.1, 4])  // min/max zoom
  .on("zoom", (event) => {
    zoomContainer.attr("transform", event.transform)
  })
```

attach to the SVG element. d3-zoom handles mouse wheel (zoom) and click-drag on empty space (pan) automatically.

**pitfall:** zoom and node drag can conflict. when you drag a node, you don't want the background to pan. d3-drag calls `event.stopPropagation()` by default, which prevents zoom from receiving the event. this should work out of the box, but test it — if dragging a node also pans, you have an event propagation issue.

### zoom controls

- "reset zoom" button: set transform to identity `d3.zoomIdentity`
- "center/fit" button: compute bounding box of all visible nodes, calculate transform that fits them in the viewport
- display current zoom level in status bar

---

## node dragging

use d3-drag on node groups.

**during drag:** set the node's x/y to the mouse position AND set `fx/fy` (fixed position) so the simulation doesn't fight you. also set `simulation.alphaTarget(0.3)` to keep the simulation warm while dragging (so other nodes react).

**on drag end:** clear `fx/fy` to unpin the node. set `simulation.alphaTarget(0)` to let the simulation cool down.

**pitfall:** if you forget to clear `fx/fy`, the node gets permanently pinned and the simulation can't move it. this might actually be desirable as a feature (pin nodes manually), but the default behavior should be unpin on release.

---

## force freeze/unfreeze

a toggle in the UI that pauses/resumes the simulation.

- **freeze:** `simulation.stop()`. nodes stay exactly where they are. dragging still works (you just set x/y directly without simulation involvement).
- **unfreeze:** `simulation.alpha(0.3).restart()`. simulation resumes from current positions.

store the frozen state in zustand (`isSimulationFrozen`). the hook reads this and calls stop/restart accordingly.

useful for: manually arranging a clean layout, taking screenshots, presenting.

---

## layout persistence

**saving:** after the simulation ticks, debounce-save node positions back to zustand. use `updateNodePosition(id, x, y, vx, vy)` for each node. debounce interval: ~1 second. stop saving once alpha drops below 0.01 (simulation has settled).

**loading:** when the hook initializes, check if people have saved x/y values. if yes, initialize simulation nodes at those positions and use low alpha (0.3). if no saved positions, random positions near center and high alpha (1.0) for full layout.

**wipe layout:** user clicks "wipe layout" → store nulls all positions → hook detects null positions → reinitializes random positions → restarts with alpha 1.0.

---

## legend

an overlay on the graph viewport (react component, NOT inside the d3 SVG).

- position: bottom-right or top-right corner, absolute/fixed within the graph container
- content: list of relationship types visible in the current view
  - each entry: colored line sample + type name + visibility checkbox
- dynamically generated from claims in the current scope (not all types ever created, just types present in the current view)
- clicking a checkbox toggles that type's visibility via `toggleRelationshipTypeVisibility`
- collapsible (toggle with `h` key)
- optionally: gender type legend (shape + color) in a separate section

the legend is a react component reading from zustand. it's NOT rendered by d3. it sits on top of the SVG via CSS positioning.

---

## verify

### checklist

- [ ] nodes appear for all people in the current scope
- [ ] edges connect the right nodes with correct colors/styles
- [ ] zoom in/out with scroll wheel
- [ ] pan by dragging empty space
- [ ] drag a node — other nodes react to the movement
- [ ] releasing a dragged node lets it float back to equilibrium
- [ ] adding a person while the graph is visible: new node appears smoothly, existing nodes don't jump
- [ ] deleting a person: node and its edges disappear, remaining nodes adjust gently
- [ ] freeze: nodes stop moving. unfreeze: they resume settling.
- [ ] reload the page: nodes appear in the same positions they were in before
- [ ] wipe layout: all nodes scatter and re-settle from scratch
- [ ] legend shows correct types with correct colors
- [ ] toggling a type in the legend hides/shows those edges
- [ ] multi-edge: two claims between same pair show as offset curves, not overlapping lines

### common mistakes

- recreating simulation on every render → nodes jump constantly
- forgetting `.id()` on forceLink → d3 can't resolve source/target UUIDs
- edges rendered after nodes in DOM → edges cover node labels
- not clearing fx/fy on drag end → nodes get permanently stuck
- saving positions on every tick → performance death (debounce!)
- arrowhead markers not matching edge colors → all arrows are the same color

---

**next:** [phase 3 — perspectives](./03-perspectives.md)
