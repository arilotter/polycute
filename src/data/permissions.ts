/**
 * Permission Gate Module
 *
 * CRITICAL: This module is deliberately isolated with pure functions and no external dependencies.
 * It defines the privacy boundary for the application.
 * In v2 (multi-user hosted), this exact file moves to server middleware with minimal changes.
 *
 * The grep rule: if you find perspective filtering logic anywhere else, that's a privacy bug.
 * All perspective scoping MUST go through scopeClaims().
 */

import type { Claim, PermissionScope } from '../types'

/**
 * Filter claims by permission scope.
 * This is the core privacy function.
 */
export function scopeClaims(claims: Claim[], scope: PermissionScope): Claim[] {
  // Empty array = omniscient mode (show all claims)
  if (scope.length === 0) {
    return claims
  }

  // Filter to only claims from the specified perspectives
  const allowedIds = new Set(scope)
  return claims.filter((claim) => allowedIds.has(claim.perspectiveId))
}

/**
 * Check if a single claim is visible in the given scope.
 */
export function canViewClaim(claim: Claim, scope: PermissionScope): boolean {
  // Empty array = omniscient mode (show all claims)
  if (scope.length === 0) {
    return true
  }

  // Check if claim is from one of the specified perspectives
  return scope.includes(claim.perspectiveId)
}

/**
 * Check if synthesis queries are allowed for this scope.
 * v1: always true (client-side, no auth)
 * v2: check auth token
 */
export function canRunSynthesis(_scope: PermissionScope): boolean {
  // v1: no restrictions
  return true
}

/**
 * Validate and potentially downgrade a requested scope based on user permissions.
 * v1: pass-through (no auth)
 * v2: enforce what scopes a user can request
 */
export function validateScope(
  requestedScope: PermissionScope,
  _userId?: string
): PermissionScope {
  // v1: no validation, return as-is
  return requestedScope
}
