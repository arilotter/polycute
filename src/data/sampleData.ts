/**
 * Sample data generator for testing synthesis views
 * Generates a diverse network with automated relationship creation
 */

import useStore from '../store/useStore'

// Helper to pick random item from array
function pick<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)]!
}

// Helper to pick N random unique items from array
function pickN<T>(arr: T[], n: number): T[] {
  const shuffled = [...arr].sort(() => Math.random() - 0.5)
  return shuffled.slice(0, n)
}

export function generateSampleData(): void {
  const store = useStore.getState()

  // Clear existing data
  for (const id of store.people.keys()) {
    store.deletePerson(id)
  }

  // Name pools
  const names = [
    'Alice', 'Bob', 'Charlie', 'Diana', 'Eve', 'Frank', 'Grace', 'Henry',
    'Iris', 'Jack', 'Kate', 'Leo', 'Maya', 'Nina', 'Oscar', 'Priya',
    'Quinn', 'Rita', 'Sam', 'Tara', 'Uma', 'Vic', 'Wei', 'Xia',
    'Yuki', 'Zara', 'Ari', 'Blake', 'Casey', 'Drew'
  ]

  const genderTypes = ['woman', 'man', 'nonbinary', 'person', 'trans woman', 'trans man']
  const relationshipTypes = ['friend', 'colleague', 'partner', 'sibling', 'mentor', 'acquaintance', 'roommate']

  // Create 25 people + 1 isolated
  const people = names.map(name =>
    store.addPerson([name], pick(genderTypes))
  )
  // Create isolated node for testing (intentionally has no relationships)
  store.addPerson(['Isolated'], 'person')

  // === CORE RELATIONSHIPS (hand-crafted for specific test cases) ===

  // Mutually confirmed partners
  const [alice, bob] = people
  if (alice && bob) {
    store.addClaim(alice.id, alice.id, bob.id, 'partner')
    store.addClaim(bob.id, bob.id, alice.id, 'partner')

    // Corroborate this relationship with 5 witnesses
    for (const witness of pickN(people.slice(2), 5)) {
      store.addClaim(witness.id, alice.id, bob.id, 'partner')
    }
  }

  // Mutually confirmed siblings
  const [grace, henry] = people.slice(6, 8)
  if (grace && henry) {
    store.addClaim(grace.id, grace.id, henry.id, 'sibling')
    store.addClaim(henry.id, henry.id, grace.id, 'sibling')
  }

  // === AUTOMATED NETWORK GENERATION ===

  // Each person reports 3-6 relationships they're part of (self-reported)
  for (const person of people) {
    const numRelationships = 3 + Math.floor(Math.random() * 4) // 3-6
    const targets = pickN(people.filter(p => p.id !== person.id), numRelationships)

    for (const target of targets) {
      const relType = pick(relationshipTypes)
      store.addClaim(person.id, person.id, target.id, relType)

      // 40% chance the target confirms it back (creates mutual confirmation)
      if (Math.random() < 0.4) {
        store.addClaim(target.id, target.id, person.id, relType)
      }
    }
  }

  // Each person also observes 2-4 third-party relationships
  for (const observer of people) {
    const numObservations = 2 + Math.floor(Math.random() * 3) // 2-4

    for (let i = 0; i < numObservations; i++) {
      const [source, target] = pickN(people.filter(p => p.id !== observer.id), 2)
      if (source && target) {
        const relType = pick(relationshipTypes)
        store.addClaim(observer.id, source.id, target.id, relType)
      }
    }
  }

  // Create consensus scenarios: pick 5 random pairs and have 4+ people report different types
  for (let i = 0; i < 5; i++) {
    const [source, target] = pickN(people, 2)
    if (!source || !target) continue

    const types = pickN(relationshipTypes, 3) // 3 different relationship types
    const observers = pickN(people, 6) // 6 observers

    // Distribute observers across the types (weighted towards first type)
    observers.forEach((obs, idx) => {
      const typeIdx = idx < 3 ? 0 : idx < 5 ? 1 : 2 // 3, 2, 1 distribution
      const type = types[typeIdx]
      if (type) {
        store.addClaim(obs.id, source.id, target.id, type)
      }
    })
  }

  // Add temporal data to ~10 random relationships
  const allClaims = Array.from(store.claims.values())
  const now = new Date()

  for (const claim of pickN(allClaims, Math.min(10, allClaims.length))) {
    const monthsAgo = 1 + Math.floor(Math.random() * 24) // 1-24 months ago
    const startDate = new Date(now)
    startDate.setMonth(now.getMonth() - monthsAgo)

    // 30% chance relationship has ended
    if (Math.random() < 0.3) {
      const endMonthsAgo = Math.floor(Math.random() * monthsAgo)
      const endDate = new Date(now)
      endDate.setMonth(now.getMonth() - endMonthsAgo)

      store.updateClaim(claim.id, {
        startDate: startDate.toISOString().split('T')[0],
        endDate: endDate.toISOString().split('T')[0],
      })
    } else {
      store.updateClaim(claim.id, {
        startDate: startDate.toISOString().split('T')[0],
      })
    }
  }

  console.log('Sample data generated:')
  console.log(`- ${store.people.size} people`)
  console.log(`- ${store.claims.size} claims`)
  console.log('Test coverage:')
  console.log('  ✓ Mutually confirmed relationships')
  console.log('  ✓ Corroborated claims (multiple witnesses)')
  console.log('  ✓ Self-reported relationships (each person reports 3-6)')
  console.log('  ✓ Third-party observations (each person observes 2-4)')
  console.log('  ✓ Consensus scenarios (multiple types per relationship)')
  console.log('  ✓ Isolated node (1 person with no relationships)')
  console.log('  ✓ Temporal data (~10 relationships with dates)')
}

// Expose to window for console access
if (typeof window !== 'undefined') {
  ;(window as any).generateSampleData = generateSampleData
}
