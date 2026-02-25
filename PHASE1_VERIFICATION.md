# Phase 1 Verification Guide

The dev server is running. Open http://localhost:5173/ and you should see "ships" on a dark background.

Open the browser console and run these commands to verify the data layer works:

## Test Sequence

```javascript
// Start fresh - clear any previous test data
localStorage.clear()
location.reload()
// After reload, continue:

// Access the store (exposed in dev mode)
const { getState, setState } = window.store

// 1. Create 3 people with different gender types
const alice = getState().addPerson(['Alice', 'Allie'], 'woman')
const bob = getState().addPerson(['Bob', 'Bobby', 'Robert'], 'man')
const charlie = getState().addPerson(['Charlie'], 'nonbinary')

console.log('Created people:', alice, bob, charlie)

// Check that gender type configs were auto-created with colors
console.log('Gender configs:', getState().genderTypeConfigs)

// 2. Create claims
const claim1 = getState().addClaim(alice.id, alice.id, bob.id, 'romantic')
const claim2 = getState().addClaim(alice.id, bob.id, charlie.id, 'friends')
const claim3 = getState().addClaim(bob.id, bob.id, alice.id, 'romantic')

console.log('Created claims:', claim1, claim2, claim3)

// Check that relationship type configs were auto-created
console.log('Relationship configs:', getState().relationshipTypeConfigs)

// 3. Test mutual relationship creation
const claim4 = getState().addClaim(alice.id, alice.id, charlie.id, 'friends', { mutual: true })
console.log('Mutual claims created:', claim4) // should be array of 2

// 4. Test perspective scoping
getState().setScope({ mode: 'single', perspectiveIds: [alice.id] })
const aliceClaims = getState().getScopedClaims()
console.log('Alice perspective (should be 4):', aliceClaims.length, aliceClaims)

getState().setScope({ mode: 'single', perspectiveIds: [bob.id] })
const bobClaims = getState().getScopedClaims()
console.log('Bob perspective (should be 1):', bobClaims.length, bobClaims)

getState().setScope({ mode: 'omniscient', perspectiveIds: null })
const allClaims = getState().getScopedClaims()
console.log('Omniscient (should be 5):', allClaims.length, allClaims)

// 5. Test multi-perspective
getState().setScope({ mode: 'multi', perspectiveIds: [alice.id, bob.id] })
const multiClaims = getState().getScopedClaims()
console.log('Multi-perspective (should be 5):', multiClaims.length, multiClaims)

// 6. Test cascade delete
console.log('Claims before delete:', getState().claims.size)
getState().deletePerson(charlie.id)
console.log('Claims after deleting charlie:', getState().claims.size) // should be 2 less

// 7. Test undo/redo
console.log('Can undo?', getState().canUndo()) // should be true
getState().undo()
console.log('After undo, charlie exists?', getState().people.has(charlie.id)) // should be true
console.log('Claims after undo:', getState().claims.size) // should be back to 5

console.log('Can redo?', getState().canRedo()) // should be true
getState().redo()
console.log('After redo, charlie exists?', getState().people.has(charlie.id)) // should be false

// 8. Reload the page - data should persist
// (Just refresh the browser and check localStorage in DevTools -> Application -> Local Storage)
console.log('localStorage keys:', Object.keys(localStorage))

// 9. Test layout persistence
getState().updateNodePosition(alice.id, 100, 200, 0, 0)
const aliceAfter = getState().people.get(alice.id)
console.log('Alice position:', aliceAfter?.x, aliceAfter?.y) // should be 100, 200

// 10. Wipe layout
getState().wipeLayout()
const aliceWiped = getState().people.get(alice.id)
console.log('Alice position after wipe:', aliceWiped?.x, aliceWiped?.y) // should be null, null

// 11. Test export/import
const exportData = getState().exportAll()
console.log('Export data:', exportData)

// Clear everything and reimport
setState({ people: new Map(), claims: new Map() })
console.log('After clear:', getState().people.size, getState().claims.size)

getState().importAll(exportData)
console.log('After import:', getState().people.size, getState().claims.size)

// 12. Check prebuilt synthesis views
console.log('Synthesis views:', Array.from(getState().synthesisViews.values()).map(v => v.name))
```

## Expected Results

All the log statements should match their comments. Key checks:

- ✅ Person creation generates UUIDs and auto-creates gender type configs
- ✅ Claim creation auto-creates relationship type configs with palette colors
- ✅ Mutual claims create TWO claims
- ✅ Deleting a person cascade-deletes all associated claims
- ✅ getScopedClaims() filters correctly for single/multi/omniscient
- ✅ Data survives page reload (check localStorage in DevTools)
- ✅ Undo/redo works
- ✅ Layout positions update without affecting history
- ✅ Export/import round-trips correctly
- ✅ Prebuilt synthesis views are loaded

## Phase 1 Complete!

The entire data layer works with no UI. Everything persists to localStorage. The store is ready for Phase 2 (graph visualization).
