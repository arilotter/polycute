/**
 * Sample data generator for testing synthesis views
 *
 * Covers all synthesis view test cases:
 * - Omniscient: All claims from all perspectives
 * - Corroborated: Multiple people reporting same relationships
 * - Self-Reported: People reporting their own relationships
 * - Third-Party: Outside observers reporting relationships
 * - Consensus: Multiple types reported for same relationship
 * - Mutually Confirmed: Both people self-report same type
 */

import useStore from '../store/useStore'

export function generateSampleData(): void {
  const store = useStore.getState()

  // Clear existing data
  for (const id of store.people.keys()) {
    store.deletePerson(id)
  }

  // Create people
  const alice = store.addPerson(['Alice'], 'woman')
  const bob = store.addPerson(['Bob'], 'man')
  const charlie = store.addPerson(['Charlie'], 'nonbinary')
  const diana = store.addPerson(['Diana'], 'woman')
  const eve = store.addPerson(['Eve'], 'woman')
  const frank = store.addPerson(['Frank'], 'man')
  const grace = store.addPerson(['Grace'], 'woman')
  const henry = store.addPerson(['Henry'], 'man')
  // Create isolated node for testing (intentionally has no relationships)
  store.addPerson(['Isolated'], 'person')

  // === MUTUALLY CONFIRMED ===
  // Alice and Bob both self-report being "partners"
  store.addClaim(alice.id, alice.id, bob.id, 'partner')
  store.addClaim(bob.id, bob.id, alice.id, 'partner')

  // === CORROBORATED ===
  // Multiple people (Charlie, Diana, Eve) all say Alice and Bob are partners
  store.addClaim(charlie.id, alice.id, bob.id, 'partner')
  store.addClaim(diana.id, alice.id, bob.id, 'partner')
  store.addClaim(eve.id, alice.id, bob.id, 'partner')

  // === SELF-REPORTED (one-way) ===
  // Charlie self-reports knowing Diana
  store.addClaim(charlie.id, charlie.id, diana.id, 'friend')

  // === THIRD-PARTY ===
  // Frank (third party) reports that Diana and Eve are colleagues
  store.addClaim(frank.id, diana.id, eve.id, 'colleague')

  // === CONSENSUS ===
  // Multiple people report different types for the same relationship pair
  // Charlie-Diana relationship has multiple reported types
  store.addClaim(alice.id, charlie.id, diana.id, 'friend') // 2 votes
  store.addClaim(bob.id, charlie.id, diana.id, 'friend')   // 2 votes
  store.addClaim(eve.id, charlie.id, diana.id, 'colleague') // 1 vote
  store.addClaim(frank.id, charlie.id, diana.id, 'acquaintance') // 1 vote

  // === MORE MUTUALLY CONFIRMED ===
  // Grace and Henry mutually confirm being "siblings"
  store.addClaim(grace.id, grace.id, henry.id, 'sibling')
  store.addClaim(henry.id, henry.id, grace.id, 'sibling')

  // === MIXED SCENARIOS ===

  // Eve self-reports being friends with Frank, but Frank doesn't confirm
  store.addClaim(eve.id, eve.id, frank.id, 'friend')

  // Multiple people report Grace-Frank relationship (corroborated third-party)
  store.addClaim(alice.id, grace.id, frank.id, 'dating')
  store.addClaim(bob.id, grace.id, frank.id, 'dating')
  store.addClaim(charlie.id, grace.id, frank.id, 'dating')

  // Alice self-reports multiple relationships
  store.addClaim(alice.id, alice.id, charlie.id, 'friend')
  store.addClaim(alice.id, alice.id, diana.id, 'friend')
  store.addClaim(alice.id, alice.id, eve.id, 'colleague')

  // Complex web: multiple people reporting about Henry's connections
  store.addClaim(diana.id, henry.id, alice.id, 'friend')
  store.addClaim(eve.id, henry.id, alice.id, 'friend')
  store.addClaim(frank.id, henry.id, bob.id, 'colleague')
  store.addClaim(grace.id, henry.id, charlie.id, 'friend')

  // Self-report that's also corroborated
  store.addClaim(bob.id, bob.id, charlie.id, 'friend')
  store.addClaim(alice.id, bob.id, charlie.id, 'friend')
  store.addClaim(diana.id, bob.id, charlie.id, 'friend')

  // Temporal data: add some dated relationships
  const now = new Date()
  const oneYearAgo = new Date(now)
  oneYearAgo.setFullYear(now.getFullYear() - 1)
  const sixMonthsAgo = new Date(now)
  sixMonthsAgo.setMonth(now.getMonth() - 6)

  // Add ended relationship
  store.addClaim(diana.id, diana.id, frank.id, 'ex-partner', {
    startDate: oneYearAgo.toISOString().split('T')[0],
    endDate: sixMonthsAgo.toISOString().split('T')[0],
  })

  // Add ongoing relationship with start date
  store.addClaim(eve.id, eve.id, grace.id, 'roommate', {
    startDate: sixMonthsAgo.toISOString().split('T')[0],
  })

  console.log('Sample data generated:')
  console.log(`- ${store.people.size} people`)
  console.log(`- ${store.claims.size} claims`)
  console.log('Test coverage:')
  console.log('  ✓ Mutually confirmed (Alice-Bob, Grace-Henry)')
  console.log('  ✓ Corroborated (Alice-Bob confirmed by 3+ others)')
  console.log('  ✓ Self-reported (Charlie, Eve, others)')
  console.log('  ✓ Third-party (Frank reporting Diana-Eve)')
  console.log('  ✓ Consensus (Charlie-Diana with multiple types)')
  console.log('  ✓ Isolated node (Isolated has no relationships)')
  console.log('  ✓ Temporal data (dated relationships)')
}

// Expose to window for console access
if (typeof window !== 'undefined') {
  ;(window as any).generateSampleData = generateSampleData
}
