# Phase 2 Verification Guide

The dev server is running at **http://localhost:5173/**

You should see a dark gray background (the SVG canvas). Open the browser console and run these commands to create test data and see the graph in action:

## Create Test Data

```javascript
// Access the store
const { getState } = window.store

// Create some people
const alice = getState().addPerson(['Alice'], 'woman')
const bob = getState().addPerson(['Bob'], 'man')
const charlie = getState().addPerson(['Charlie'], 'nonbinary')
const diana = getState().addPerson(['Diana'], 'woman')
const eve = getState().addPerson(['Eve'], 'woman')

console.log('Created 5 people')

// Create relationships
getState().addClaim(alice.id, alice.id, bob.id, 'romantic')
getState().addClaim(alice.id, bob.id, alice.id, 'romantic') // mutual
getState().addClaim(alice.id, alice.id, charlie.id, 'friends')
getState().addClaim(bob.id, bob.id, charlie.id, 'friends')
getState().addClaim(charlie.id, charlie.id, diana.id, 'dating')
getState().addClaim(diana.id, diana.id, eve.id, 'friends')
getState().addClaim(eve.id, eve.id, alice.id, 'acquaintance')

console.log('Created relationships - you should see a graph!')
```

## Expected Results

After running the above, you should see:

✅ **Nodes appearing on the graph:**
- 5 colored circles/shapes (one for each person)
- Each labeled with their name
- Different colors based on gender type configs

✅ **Edges connecting them:**
- Lines with arrowheads showing relationships
- Different colors for different relationship types ("romantic", "friends", "dating", "acquaintance")
- Arrows pointing from source to target

✅ **Force simulation running:**
- Nodes should be moving and settling into a stable layout
- Connected nodes pull together
- Unconnected nodes push apart
- Should settle after a few seconds

✅ **Legend in bottom-right:**
- Shows all relationship types in the current view
- Each type has a colored line sample
- Checkboxes to toggle visibility

## Test Interactions

### Zoom and Pan
```javascript
// Scroll to zoom in/out
// Click and drag background to pan
```

### Drag Nodes
```javascript
// Click and drag any node
// Other nodes should react to the movement
// Release - node settles back into equilibrium
```

### Toggle Legend
```javascript
// Click "Hide" in the legend to collapse it
// Click "Show Legend" to bring it back
```

### Filter by Type
```javascript
// Uncheck "romantic" in the legend
// Romantic edges should disappear
// Check it again to show them
```

### Freeze Simulation
```javascript
getState().setSimulationFrozen(true)
// Nodes should stop moving

getState().setSimulationFrozen(false)
// Nodes resume settling
```

### Change Perspective
```javascript
// View only Alice's perspective
getState().setScope({ mode: 'single', perspectiveIds: [alice.id] })
// Should show only relationships Alice reported (4 claims)

// Back to omniscient
getState().setScope({ mode: 'omniscient', perspectiveIds: null })
// Should show all 7 claims again
```

### Add More Data
```javascript
// Add another person
const frank = getState().addPerson(['Frank'], 'man')

// Create a relationship
getState().addClaim(alice.id, frank.id, diana.id, 'romantic')

// A new node should appear and connect to the graph smoothly
// Existing nodes should adjust slightly, not reset
```

### Test Layout Persistence
```javascript
// Drag nodes around to create a custom layout
// Wait a few seconds for positions to save
// Reload the page (F5)
// Nodes should appear in the same positions you left them
```

## Phase 2 Complete!

You now have a fully functional force-directed graph with:
- D3 force simulation
- Node shapes from gender type configs
- Edge styles from relationship type configs
- Zoom, pan, and drag
- Incremental updates (smooth transitions)
- Layout persistence
- Legend with type filtering

**Next:** Phase 3 will add perspective switching via clicking nodes, full UI for the top bar and sidebar, and context menus.
